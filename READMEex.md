# L'Atelier — Guide de déploiement production

## Stack technique

| Couche      | Technologie                       |
|-------------|-----------------------------------|
| Frontend    | React 18 + Vite                   |
| Backend     | Node.js 20 + Express              |
| Base de données | PostgreSQL 16                 |
| Auth        | JWT (jsonwebtoken) + bcrypt       |
| SMS         | Twilio                            |
| Email       | SendGrid                          |
| Conteneurs  | Docker + Docker Compose           |

---

## Structure du projet

```
salon-prod/
├── backend/
│   ├── db/
│   │   ├── index.js        # Pool PostgreSQL
│   │   ├── schema.sql      # Schéma complet
│   │   └── seed.js         # Init coiffeurs + hash PIN bcrypt
│   ├── middleware/
│   │   └── auth.js         # Vérification JWT
│   ├── routes/
│   │   ├── auth.js         # POST /api/auth/login
│   │   ├── availability.js # GET/PUT /api/availability
│   │   └── bookings.js     # CRUD /api/bookings
│   ├── services/
│   │   └── notifications.js # SMS Twilio + Email SendGrid
│   ├── .env.example
│   ├── Dockerfile
│   ├── package.json
│   └── server.js           # Point d'entrée + CRON rappels
├── frontend/
│   └── salon-app.jsx       # App React (API réelle + fallback démo)
└── docker-compose.yml
```

---

## Démarrage rapide (local)

### 1. Prérequis
- Node.js ≥ 18
- Docker Desktop
- Comptes Twilio + SendGrid (optionnel pour les tests)

### 2. Backend

```bash
cd backend
cp .env.example .env
# → Remplissez les valeurs dans .env

npm install

# Démarrer PostgreSQL via Docker
docker compose up db -d

# Appliquer le schéma
npm run migrate

# Créer les coiffeurs avec PIN hashé bcrypt
npm run seed

# Démarrer l'API
npm run dev
```

### 3. Frontend

```bash
cd frontend
# Dans un projet Vite React existant, copier salon-app.jsx
# Ajouter dans .env.local :
echo "VITE_API_URL=http://localhost:3001/api" > .env.local
npm run dev
```

---

## Déploiement production complet

### Option A — Docker Compose (VPS)

```bash
# 1. Cloner sur le serveur
git clone <votre-repo> && cd salon-prod

# 2. Créer le fichier .env à la racine
cat > .env << EOF
DB_PASSWORD=un_mot_de_passe_fort
JWT_SECRET=$(node -e "console.log(require('crypto').randomBytes(64).toString('hex'))")
FRONTEND_URL=https://votre-domaine.com
TWILIO_ACCOUNT_SID=ACxxx
TWILIO_AUTH_TOKEN=xxx
TWILIO_FROM=+33600000000
SENDGRID_API_KEY=SG.xxx
MAIL_FROM=noreply@votre-domaine.com
EOF

# 3. Build + démarrage
docker compose up -d --build

# 4. Seed initial (une seule fois)
docker compose exec api node db/seed.js
```

### Option B — Render.com (hébergement managé gratuit)

1. **Base de données** : Créer un PostgreSQL sur Render (plan free)
2. **Backend** : Nouveau "Web Service" → connecter le repo → Build command: `npm install` → Start: `node server.js` → Variables d'env via l'interface
3. **Frontend** : Nouveau "Static Site" → Build: `vite build` → Publish: `dist` → Variable: `VITE_API_URL=https://votre-api.onrender.com/api`

### Option C — Railway.app

```bash
# Installer Railway CLI
npm install -g @railway/cli
railway login

# Créer projet + déployer
railway init
railway add postgresql
railway up

# Variables
railway variables set JWT_SECRET=$(openssl rand -hex 64)
railway variables set TWILIO_ACCOUNT_SID=...
# etc.
```

---

## Endpoints API

### Auth
```
POST /api/auth/login
  Body: { hairdresserId: "y", pin: "1111" }
  → { token: "eyJ...", hairdresser: { id, name } }
```

### Disponibilités
```
GET  /api/availability/:hId          → { availability: { "2026-03-15": ["09:00",...] } }
GET  /api/availability/:hId/:date    → { freeSlots: ["09:00","10:30",...] }
PUT  /api/availability/:hId/:date    🔒 JWT → { ok: true, slots: [...] }
  Body: { slots: ["09:00","10:30",...] }
```

### Réservations
```
POST   /api/bookings              → { ref, status, ... }
  Body: { hairdresserId, serviceId, date, slot, clientName, clientPhone?, clientEmail? }

GET    /api/bookings/:ref         → détail RDV
DELETE /api/bookings/:ref         → annulation client (délai min vérifié)

GET    /api/bookings?date=...     🔒 JWT → liste RDV du coiffeur
PATCH  /api/bookings/:ref/status  🔒 JWT → { status: "done"|"cancelled" }
  Body: { status: "done" }
```

---

## Sécurité mise en place

| Mécanisme | Implémentation |
|-----------|---------------|
| Hash PIN | bcrypt rounds=12 (côté serveur uniquement) |
| Auth session | JWT HS256, expiry 8h, stocké sessionStorage |
| Lockout PIN | 3 tentatives → blocage 30s (client + serveur) |
| Rate limiting global | 100 req/15min par IP |
| Rate limiting auth | 20 req/15min par IP |
| Anti double-booking | SELECT FOR UPDATE (verrou row PostgreSQL) |
| Headers sécurité | helmet.js (CSP, HSTS, X-Frame-Options…) |
| CORS | Origine unique configurée via ENV |
| Payload limit | 50kb max |
| Annulation délai | Vérifiée côté serveur (non contournable) |

---

## Changer un PIN en production

```bash
# Modifier dans .env
PIN_Y=nouveau_pin

# Re-seeder (met à jour uniquement le hash, ne touche pas aux RDV)
docker compose exec api node db/seed.js
```

---

## Notifications

### SMS (Twilio)
- Confirmation immédiate à la réservation
- Confirmation d'annulation
- Rappel automatique la veille à 18h (CRON)

### Email (SendGrid)
- Confirmation HTML avec récapitulatif et référence
- Email d'annulation

Les notifications sont **non-bloquantes** : si l'envoi échoue, le booking est quand même créé.

---

## Monitoring

```bash
# Logs en temps réel
docker compose logs -f api

# Health check
curl https://votre-api.com/health
# → { status: "ok", db: "connected", ts: "2026-03-12T..." }
```
