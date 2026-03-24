# 🎉 Salon-Prod - Progressive Web App (PWA)

Système de réservation de salon de coiffure transformé en **Progressive Web App** professionnelle.

## 📱 Installation

### Sur Android
1. Ouvrir l'app dans **Chrome** ou **Edge**
2. Menu (⋮) → **"Installer l'appli"**
3. L'app s'ajoute à votre écran d'accueil

### Sur iOS
1. Ouvrir l'app dans **Safari**
2. Appuyer sur le bouton **Partage** (↑)
3. Sélectionner **"Sur l'écran d'accueil"**
4. L'app se lance en mode fullscreen

## 🚀 Démarrage Rapide

```bash
# Installation des dépendances
cd frontend
npm install

# Développement (http://localhost:5173)
npm run dev

# Build production
npm run build

# Aperçu du build (http://localhost:4173)
npm run preview
```

## 📚 Documentation

- **[PWA-GUIDE.md](./PWA-GUIDE.md)** - Guide complet des fonctionnalités PWA
- **[DEPLOYMENT.md](./DEPLOYMENT.md)** - Guide de déploiement en production
- **[PWA-CHECKLIST.md](./PWA-CHECKLIST.md)** - Checklist de validation avant lancement
- **[PWA-SUMMARY.md](./PWA-SUMMARY.md)** - Résumé détaillé de la transformation

## ✨ Fonctionnalités PWA

### Installable
- ✅ Installation sur écran d'accueil (Android & iOS)
- ✅ Interface fullscreen (sans barre d'adresse)
- ✅ Icônes adaptées par appareil
- ✅ Splash screen personnalisé

### Offline Support
- ✅ Fonctionne hors ligne
- ✅ Caching intelligent des données
- ✅ Synchronisation automatique
- ✅ Page offline personnalisée

### Performance
- ✅ Chargement rapide
- ✅ Caching des assets statiques
- ✅ Caching des appels API
- ✅ Fonts Google en cache

### Mise à Jour
- ✅ Détection de nouvelles versions
- ✅ Auto-update en arrière-plan
- ✅ Rafraîchissement automatique

## 🛠️ Architecture Technique

### Frontend
- React 18.3.1
- Vite 5.4.1
- vite-plugin-pwa 1.2.0
- Workbox (pour le caching)

### Caching Strategy
| Pattern | Stratégie | TTL |
|---------|-----------|-----|
| Google Fonts | CacheFirst | 1 an |
| API Calls | NetworkFirst | 5 min |
| Assets Statiques | CacheFirst | Infini |

### Service Worker
- Généré automatiquement par Vite
- Precache: 19 assets (191 KB)
- Runtime caching configurable

## 🔐 Sécurité

⚠️ **Service Workers = HTTPS obligatoire**
- Localhost HTTP: ✅ OK pour développement
- Production: ⚠️ Certificat SSL requis

Recommandations:
- Let's Encrypt pour SSL (gratuit)
- Cache headers correctement configurés
- CORS headers pour API

## 📊 Performance

### Build Size
```
index.html          2.9 KB  (gzip: 1.2 KB)
assets/index-*.js   40.8 KB (gzip: 11.5 KB)
assets/react-*.js   140.7 KB (gzip: 45.2 KB)
Service Worker      ~50 KB
Workbox             ~30 KB
─────────────────────────────────
Total               ~260 KB
```

### Caching
- 19 assets précachés
- ~191 KB de contenu optimisé
- API responses cachées 5 minutes
- Fonts Google cachées 1 an

## 🧪 Testing

### Test Local
```bash
npm run preview
# Visit http://localhost:4173
# Chrome: Menu → Install app (ou F12 → Application tab)
```

### Test Offline
1. DevTools → Network tab
2. Cocher "Offline"
3. App continue à fonctionner

### Lighthouse Audit
1. DevTools → Lighthouse
2. Run audit
3. Target: 90+ sur tous les critères

## 📱 Compatibilité Navigateur

| Navigateur | Plateforme | Support |
|-----------|-----------|---------|
| Chrome | Android | ✅ Complet |
| Edge | Android | ✅ Complet |
| Firefox | Android | ✅ Complet |
| Safari | iOS | ✅ Partiel* |

*iOS: Web App mode (sans App Store)

## 🚀 Déploiement

### Prérequis
1. Certificat SSL (obligatoire)
2. Serveur web (Nginx/Express)
3. Bonne configuration de caching

### Étapes
```bash
# 1. Build
npm run build

# 2. Upload dist/ au serveur
rsync -avz dist/ user@server:/var/www/dist/

# 3. Configurer le serveur (voir DEPLOYMENT.md)

# 4. Tester en production
curl https://votredomaine.com/
```

### Server Config (Nginx)
```nginx
# Service Worker - no cache
location = /sw.js {
  add_header Cache-Control "max-age=0, no-cache";
}

# Assets - long cache
location /assets/ {
  add_header Cache-Control "max-age=31536000";
}

# SPA fallback
location / {
  try_files $uri $uri/ /index.html;
}
```

## 🧑‍💻 Développement

### Structure
```
frontend/
├── public/           # Assets statiques + icons PWA
├── src/
│   ├── App.jsx      # App principal
│   └── main.jsx     # SW registration
├── vite.config.js   # Config Vite + PWA
├── index.html       # HTML + meta tags PWA
└── package.json     # Dependencies + scripts
```

### Scripts
```bash
npm run dev          # Démarrer le serveur dev
npm run build        # Build pour production
npm run preview      # Prévisualiser le build
npm run lint         # Vérifier la qualité du code
npm run generate:icons # Régénérer les icônes
```

### Ajouter des Features
1. Modifier le code dans `src/`
2. Rebuild: `npm run build`
3. Service Worker se met à jour automatiquement
4. Browser se rafraîchit automatiquement

## 🐛 Debugging

### DevTools Links
- **Application tab**: Voir le Service Worker
- **Cache Storage**: Contenu en cache
- **Manifest**: Manifeste PWA
- **Network tab**: Actif offline mode

### Commandes Console
```javascript
// Voir tous les SWs
navigator.serviceWorker.getRegistrations()

// Vider tous les caches
caches.keys().then(names => {
  names.forEach(name => caches.delete(name))
})

// Vérifier le statut
navigator.serviceWorker.ready
```

## 📞 Support

Pour des questions:
1. Consulter la documentation (PWA-GUIDE.md)
2. Vérifier DevTools → Application tab
3. Lancer un Lighthouse audit
4. Vérifier les logs du Service Worker

## 📚 Ressources

- [Web.dev PWA](https://web.dev/progressive-web-apps/)
- [MDN Service Workers](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API)
- [vite-plugin-pwa](https://vite-pwa-org.netlify.app/)
- [Workbox Docs](https://developers.google.com/web/tools/workbox)

## 📄 License

Propriétaire - L'Atelier Salon de Coiffure

---

**Status**: ✅ Production-Ready (avec HTTPS + server config)

**Transformé le**: 2026-03-23
