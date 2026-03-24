# 📱 PWA - Guide Complet

## ✅ Transformation PWA Complétée

Ce projet est maintenant une **Progressive Web App (PWA)** professionnelle avec:

### 🎯 Fonctionnalités Implémentées

#### 1. **Service Worker & Offline Support**
- ✅ Service worker généré automatiquement via `vite-plugin-pwa`
- ✅ Caching des assets statiques (JS, CSS, HTML, images)
- ✅ Caching des appels API avec fallback
- ✅ Page offline personnalisée (`offline.html`)
- ✅ Auto-update du service worker en arrière-plan

#### 2. **Manifeste PWA**
- ✅ Manifest JSON complète avec icônes
- ✅ Mode `standalone` (fullscreen comme app native)
- ✅ Icônes pour appareils variés:
  - 192x192px (écrans standards)
  - 512x512px (grands écrans)
  - Variantes maskable pour icônes adaptatives
  - Apple touch icon (180x180px pour iOS)
  - Favicon standard

#### 3. **Installation sur Accueil**
- ✅ Meta tags iOS (`apple-mobile-web-app-capable`)
- ✅ Meta tags Android (manifest + webmanifest)
- ✅ Thème de couleur pour barre de statut
- ✅ Titre et description optimisés

#### 4. **Optimisations de Performance**
- ✅ Code splitting (React bundle séparé)
- ✅ Asset caching intelligent
- ✅ NetworkFirst strategy pour API
- ✅ CacheFirst pour fonts Google
- ✅ Sourcemaps désactivées en prod

#### 5. **Meta Tags et SEO**
- ✅ OpenGraph (partage réseaux sociaux)
- ✅ Twitter Card
- ✅ Viewport optimisé (incluant notch iPhone)
- ✅ Description et title SEO-friendly
- ✅ Preconnect pour fonts externes

---

## 🚀 Comment Déployer

### Build Production
```bash
npm run build
```

Génère:
- `dist/sw.js` - Service worker
- `dist/manifest.webmanifest` - Manifest PWA
- `dist/registerSW.js` - Registration script
- Tous les assets cachés optimisés

### Servir en Local (Test)
```bash
npm run preview
```

Ouvre http://localhost:4173 - Vous pouvez installer l'app!

---

## 📲 Installation Guide

### Android
1. Ouvrir dans Chrome/Edge
2. Menu ⋮ → "Installer l'appli"
3. L'app s'ajoute à l'écran d'accueil

### iOS (PWA Web App)
1. Ouvrir dans Safari
2. Partage (↑) → "Sur l'écran d'accueil"
3. Ajouter
4. L'app se lance en mode fullscreen

---

## 🔧 Configuration PWA

### vite.config.js
```javascript
VitePWA({
  registerType: "autoUpdate",
  manifest: { /* nom, icônes, thème */ },
  workbox: {
    // Stratégies de cache
    runtimeCaching: [
      { urlPattern: /fonts/, handler: "CacheFirst" },
      { urlPattern: /api/, handler: "NetworkFirst" }
    ]
  }
})
```

### Stratégies de Cache Active

| Pattern | Stratégie | Raison |
|---------|-----------|--------|
| Google Fonts | CacheFirst | Rarement modifiées, 1 an TTL |
| API (`/api/*`) | NetworkFirst | Données fraîches prioritaires, 5 min fallback |
| Assets statiques | CacheFirst | Contenus versionnés, jamais modifiés |
| Document HTML | NetworkFirst | Index.html toujours à jour |

---

## 🔄 Mise à Jour Automatique

Le service worker vérifie les mises à jour chaque minute. Quand une nouvelle version est disponible:

1. Elle est téléchargée en arrière-plan
2. L'utilisateur peut cliquer "Mettre à jour" (si implémenté)
3. Ou page se recharge automatiquement

**Code dans `src/main.jsx`:**
```javascript
navigator.serviceWorker.addEventListener("controllerchange", () => {
  window.location.reload();
});
```

---

## 📊 Lighthouse Audit

Cibles à atteindre (visitez https://lighthouse-ci.com):

- **Performance:** 90+
- **Accessibility:** 90+
- **Best Practices:** 90+
- **SEO:** 100
- **PWA:** ✅ Installable

Pour tester localement:
```bash
npm run preview
# Ouvrir dans Chrome → DevTools → Lighthouse
```

---

## 🌐 Fichiers PWA Clés

```
frontend/
├── public/
│   ├── manifest.json              # Configuration PWA (fallback)
│   ├── offline.html               # Page offline
│   ├── pwa-192x192.png            # Icône standard
│   ├── pwa-512x512.png            # Grand écran
│   ├── pwa-maskable-*.png         # Icônes adaptatives
│   ├── apple-touch-icon.png       # iOS
│   └── icon.svg                   # Source SVG
├── index.html                     # Meta tags PWA
├── src/
│   └── main.jsx                   # SW registration
├── vite.config.js                 # Config PWA plugin
└── generate-icons.js              # Script génération icônes
```

---

## 🔐 Sécurité & HTTPS

⚠️ **Les Service Workers ne fonctionnent QUE en HTTPS**
- En local: `http://localhost` OK
- En production: HTTPS obligatoire
- Certains navigateurs acceptent `http` en dev

---

## 📱 Taille & Performance

**Bundle Size:**
- Main bundle: ~40 KB (gzipped: 11 KB)
- React bundle: ~140 KB (gzipped: 45 KB)
- Service Worker: ~50 KB
- **Total:** ~230 KB (bien en-dessous des limites)

**Caching:**
- 19 assets précachés
- ~191 KB de contenu statique
- Fonts Google mises en cache 1 an
- API responses mises en cache 5 mins

---

## 🐛 Debugging Service Worker

```javascript
// Dans DevTools Console
// Voir tous les SWs
navigator.serviceWorker.getRegistrations().then(regs => console.log(regs));

// Cleaner le cache
caches.keys().then(names => {
  names.forEach(name => caches.delete(name));
});

// Désactiver le SW (dev)
// Application Tab → Unregister Service Worker
```

---

## 🎨 Personnalisation

### Changer Couleurs/Icons
1. Éditez `icon.svg`
2. Modifiez les couleurs hex
3. Re-run: `npm run generate:icons`
4. Rebuild: `npm run build`

### Ajouter Screenshots
Dans `vite.config.js`, section `manifest.screenshots`:
```javascript
{
  src: "screenshot-1.png",
  sizes: "540x720",
  type: "image/png"
}
```

---

## 📚 Resources

- [Web.dev - Installable](https://web.dev/articles/install-criteria)
- [MDN - Service Workers](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API)
- [vite-plugin-pwa Docs](https://vite-pwa-org.netlify.app)
- [Workbox Strategies](https://developers.google.com/web/tools/workbox/modules/workbox-strategies)

---

**Status: ✅ PWA Production-Ready**
