# 🚀 Deployment Guide - PWA

## Production Deployment Checklist

### 1. Frontend Build
```bash
cd frontend
npm run build
# Outputs to: dist/
```

### 2. Server Configuration (IMPORTANT for PWA)

#### Nginx Example
```nginx
server {
  listen 443 ssl http2;
  server_name latelier.salon;

  # SSL certificates
  ssl_certificate /path/to/cert.pem;
  ssl_certificate_key /path/to/key.pem;

  # SPA fallback
  root /var/www/dist;
  index index.html;

  # Service Worker - NO CACHE
  location = /sw.js {
    add_header Cache-Control "max-age=0, no-cache, no-store, must-revalidate";
    add_header Pragma "no-cache";
    add_header Expires "0";
  }

  # Manifest - short cache
  location = /manifest.webmanifest {
    add_header Cache-Control "max-age=3600";
    add_header Content-Type "application/manifest+json";
  }

  # Assets - long cache
  location /assets/ {
    add_header Cache-Control "max-age=31536000, immutable";
  }

  # HTML - no cache
  location ~ \.html$ {
    add_header Cache-Control "no-cache, no-store, must-revalidate";
  }

  # SPA fallback for all routes
  location / {
    try_files $uri $uri/ /index.html;
  }

  # Gzip compression
  gzip on;
  gzip_types text/plain text/css application/json application/javascript text/xml application/xml application/xml+rss text/javascript;
}
```

#### Node.js/Express Example
```javascript
const express = require('express');
const path = require('path');
const app = express();

// Serve dist folder
app.use(express.static(path.join(__dirname, 'dist'), {
  maxAge: '365d', // Default cache
}));

// Service Worker - no cache
app.get('/sw.js', (req, res) => {
  res.set('Cache-Control', 'max-age=0, no-cache, no-store, must-revalidate');
  res.sendFile(path.join(__dirname, 'dist/sw.js'));
});

// Manifest - 1 hour cache
app.get('/manifest.webmanifest', (req, res) => {
  res.set('Cache-Control', 'max-age=3600');
  res.sendFile(path.join(__dirname, 'dist/manifest.webmanifest'));
});

// SPA routing
app.get('*', (req, res) => {
  if (!req.path.includes('.')) {
    res.set('Cache-Control', 'no-cache');
    res.sendFile(path.join(__dirname, 'dist/index.html'));
  }
});

app.listen(3000);
```

### 3. Environment Setup

Create `frontend/.env.production`:
```
VITE_API_URL=https://api.latelier.salon/api
```

### 4. API Configuration

Update API calls for production:
- API_URL should point to production backend
- CORS headers should allow frontend domain
- Rate limiting configured appropriately

Recommended backend environment variables (production):
```
NODE_ENV=production
FRONTEND_URL=https://your-frontend-domain.tld
TRUST_PROXY=true
JWT_SECRET=<long-random-secret>
JWT_EXPIRES_IN=8h
REDIS_URL=redis://redis:6379

# Enable reminder CRON on only one API instance (leader)
ENABLE_REMINDER_CRON=true

# On all other API instances
# ENABLE_REMINDER_CRON=false

# Admin bookings pagination defaults
BOOKINGS_PAGE_SIZE_DEFAULT=50
BOOKINGS_PAGE_SIZE_MAX=200

# Lockout policy
MAX_PIN_ATTEMPTS=3
LOCKOUT_SECONDS=30
```

Local development (if you need direct DB/API ports):
```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d --build
```

Distributed rate limiting:
- Configure REDIS_URL on every API instance.
- Without REDIS_URL, rate limiting falls back to in-memory (single instance only).

Admin bookings endpoint now supports pagination:
- GET /api/bookings?date=YYYY-MM-DD&limit=50&offset=0
- Response headers: X-Page-Limit and X-Page-Offset

### 5. DNS & SSL

```bash
# DNS - point to your server
latelier.salon A 1.2.3.4

# SSL Certificate (Let's Encrypt)
certbot certonly --webroot -w /var/www -d latelier.salon
```

### 6. Deployment Steps

```bash
# 1. Build locally
npm run build

# 2. Upload dist/ to server
rsync -avz dist/ user@server:/var/www/dist/

# 3. Verify
curl https://latelier.salon/
curl -I https://latelier.salon/sw.js
curl https://latelier.salon/manifest.webmanifest | jq
```

### 7. Docker Production Mode (Hardened)

Use the production override so only the edge reverse proxy is exposed publicly:

```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
```

Production behavior with override:
- DB port is not published
- API port is not published
- Frontend container port is not published
- Only edge nginx publishes 80/443

Before launching, ensure these environment variables are set:
- FRONTEND_URL=https://your-frontend-domain.tld
- JWT_SECRET=<long-random-secret>
- REDIS_URL=redis://redis:6379

## Verification Checklist

- [ ] HTTPS working (https:// not http://)
- [ ] App installable (Chrome menu shows "Install app")
- [ ] Service Worker registered (DevTools → Application)
- [ ] Manifest valid (DevTools → Application → Manifest)
- [ ] Icons display (DevTools → Network → pwa-*.png)
- [ ] Offline mode works (DevTools → Network → Offline)
- [ ] Lighthouse score 90+ (Run audit)
- [ ] API calls working
- [ ] Database connection verified

## Testing Post-Deployment

```bash
# Lighthouse audit
# Visit https://latelier.salon
# Open DevTools → Lighthouse
# Run audit

# Service Worker status
# DevTools → Application → Service Workers
# Should show "running"

# Cache contents
# DevTools → Application → Cache Storage
# Should see "api-cache", "google-fonts-cache"
```

## Rollback Plan

If issues occur:
1. Keep previous build backup
2. `rsync` previous dist/ back
3. Clear browser caches: `DevTools → Application → Clear all`
4. Test offline functionality
5. Monitor error logs

## Monitoring

### Log Service Worker Errors
```javascript
// In src/main.jsx
navigator.serviceWorker.addEventListener('error', (e) => {
  console.error('SW Error:', e.error);
  // Send to monitoring service (Sentry, etc.)
});
```

### Monitor Cache Performance
```javascript
// Check cache hit rate
caches.keys().then(names => {
  names.forEach(name => {
    caches.open(name).then(cache => cache.keys()).then(requests => {
      console.log(`Cache ${name}: ${requests.length} items`);
    });
  });
});
```

## Performance Metrics

After deployment, monitor:
- Time to First Paint
- Service Worker activation time
- Cache hit ratio
- API response times
- Update success rate

All accessible via:
- Chrome DevTools Performance tab
- Lighthouse audit
- Custom monitoring (Sentry, New Relic, etc.)
