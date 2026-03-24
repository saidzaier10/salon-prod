# L'Atelier — Plateforme de réservation pour salon de coiffure

> Application web full-stack de gestion de rendez-vous, développée par **[zsdevweb](https://zsdevweb.fr)**.

---

## Sommaire

1. [Présentation](#présentation)
2. [Fonctionnalités principales](#fonctionnalités-principales)
3. [Architecture technique](#architecture-technique)
4. [Prérequis](#prérequis)
5. [Installation locale](#installation-locale)
6. [Configuration](#configuration)
7. [Lancement de l'application](#lancement-de-lapplication)
8. [API — Référence des endpoints](#api--référence-des-endpoints)
9. [Sécurité](#sécurité)
10. [Notifications](#notifications)
11. [Tests](#tests)
12. [Déploiement en production](#déploiement-en-production)
13. [CI/CD](#cicd)
14. [Changer un PIN en production](#changer-un-pin-en-production)
15. [Monitoring & Logs](#monitoring--logs)
16. [Crédits](#crédits)

---

## Présentation

**NHbarber** est une application complète de prise de rendez-vous en ligne pour salon de coiffure. Elle permet aux clients de réserver un créneau en autonomie, et offre aux coiffeurs un tableau de bord pour gérer leurs disponibilités et leurs rendez-vous du jour.

L'application fonctionne en deux modes :

- **Mode démo** — entièrement en mémoire, sans backend, utilisable directement dans un navigateur.
- **Mode production** — connecté à une API REST Node.js + PostgreSQL avec authentification JWT, notifications SMS/email, et sécurité OWASP.

---

## Fonctionnalités principales

### Côté client

- **Sélection du coiffeur** — choix parmi les coiffeurs disponibles avec indicateur de disponibilité en temps réel.
- **Catalogue de prestations** — 6 services avec durée et tarif (Coupe, Barbe, Barbe + Coupe, Coloration, Lissage, Lissage + Coupe).
- **Calendrier des disponibilités** — visualisation des 14 prochains jours, créneaux libres mis en avant.
- **Réservation guidée en 5 étapes** — coiffeur → prestation → date → heure → confirmation avec nom et téléphone.
- **Référence unique** — chaque réservation génère une référence `ATL-XXXXXX` cryptographiquement sûre.
- **Annulation en ligne** — via la référence, avec vérification du délai minimum de 2h avant le rendez-vous.
- **Notifications automatiques** — SMS de confirmation + rappel la veille à 18h + email HTML récapitulatif.

### Côté coiffeur (espace admin)

- **Authentification PIN** — code à 4 chiffres hashé en bcrypt, lockout après 3 tentatives (persistant en base).
- **Tableau de bord journalier** — vue par date, compteurs de RDV confirmés et créneaux ouverts.
- **Gestion des disponibilités** — activation/désactivation des créneaux par date, sauvegarde instantanée.
- **Liste des rendez-vous** — tri chronologique, statuts (confirmé / terminé / annulé), actions rapides.
- **Marquage et annulation** — mise à jour du statut depuis le dashboard avec notification client automatique.

### Général

- **Anti-double-booking** — verrou `SELECT FOR UPDATE` PostgreSQL, aucune course condition possible.
- **PWA-ready** — `manifest.json` inclus, installable sur mobile.
- **Responsive** — conçu mobile-first (390px), s'adapte aux grands écrans.
- **Mode démo intégré** — badge visible, état en mémoire, aucune configuration requise.

---

## Architecture technique

```
salon-prod/
├── .github/
│   ├── workflows/ci-cd.yml       # GitHub Actions — 5 jobs
│   └── SECRETS.md                # Guide des secrets à configurer
├── nginx/
│   └── nginx.conf                # Reverse proxy HTTPS, TLS 1.3, HSTS
├── docker-compose.yml            # Stack complète : db + api + frontend
├── .gitignore
├── README.md
├── backend/
│   ├── server.js                 # Point d'entrée Express + CRON rappels
│   ├── package.json
│   ├── Dockerfile                # Node 20 Alpine, user non-root
│   ├── .env.example              # Variables d'environnement à copier
│   ├── jest.config.js
│   ├── db/
│   │   ├── schema.sql            # Schéma PostgreSQL (UUID, triggers, index)
│   │   ├── seed.js               # Init coiffeurs avec PIN hashé bcrypt
│   │   └── index.js              # Pool pg singleton
│   ├── middleware/
│   │   ├── auth.js               # Vérification JWT (cookie HttpOnly)
│   │   └── validate.js           # Schémas express-validator centralisés
│   ├── routes/
│   │   ├── auth.js               # POST /api/auth/login + /logout
│   │   ├── availability.js       # GET/PUT /api/availability
│   │   └── bookings.js           # CRUD /api/bookings
│   ├── services/
│   │   ├── logger.js             # Pino — JSON prod / pretty dev
│   │   └── notifications.js      # SMS Twilio + Email SendGrid HTML
│   └── tests/
│       ├── helpers.js
│       ├── routes/auth.test.js
│       ├── routes/bookings.test.js
│       ├── routes/availability.test.js
│       └── services/validation.test.js
└── frontend/
    ├── Dockerfile                # Vite build → nginx Alpine
    ├── nginx.conf                # SPA fallback, gzip, headers sécurité
    ├── package.json
    ├── vite.config.js            # Proxy /api → localhost:3001 en dev
    ├── index.html                # PWA meta, preconnect fonts
    ├── public/manifest.json      # PWA installable
    └── src/
        ├── main.jsx              # React 18 StrictMode
        └── App.jsx               # Application complète
```

### Stack

| Couche | Technologie | Version |
|---|---|---|
| Frontend | React + Vite | 18 / 5 |
| Backend | Node.js + Express | 20 / 4 |
| Base de données | PostgreSQL | 16 |
| Authentification | JWT + bcrypt | HS256, rounds=12 |
| Validation | express-validator | 7 |
| Logging | Pino | 9 |
| SMS | Twilio | — |
| Email | SendGrid | — |
| Tests | Jest + Supertest | 29 |
| Conteneurs | Docker + Compose | — |
| Reverse proxy | nginx | TLS 1.3 |
| CI/CD | GitHub Actions | — |

---

## Prérequis

| Outil | Version minimale | Vérification |
|---|---|---|
| Node.js | 18.0.0 | `node --version` |
| npm | 9.0.0 | `npm --version` |
| Docker Desktop | 24+ | `docker --version` |
| Git | — | `git --version` |

Comptes tiers **optionnels** (pour les notifications) :
- [Twilio](https://twilio.com) — SMS
- [SendGrid](https://sendgrid.com) — Email

---

## Installation locale

### 1. Cloner le dépôt

```bash
git clone https://github.com/zsdevweb/latelier.git
cd latelier
```

### 2. Installer les dépendances backend

```bash
cd backend
npm install
```

### 3. Configurer les variables d'environnement

```bash
cp .env.example .env
# Ouvrir .env et remplir les valeurs (voir section Configuration)
```

### 4. Démarrer la base de données

```bash
# Depuis la racine du projet
docker compose up db -d

# Vérifier que le conteneur tourne
docker compose ps
```

### 5. Initialiser la base de données

```bash
cd backend

# Appliquer le schéma SQL (tables, index, triggers)
npm run migrate

# Appliquer les migrations versionnées (db/migrations/*.sql)
npm run db:migrate

# Créer les coiffeurs avec les PIN hashés en bcrypt
npm run seed
```

### 6. Installer les dépendances frontend

```bash
cd ../frontend
npm install
```

### 7. Configurer le frontend

```bash
echo "VITE_API_URL=http://localhost:3001/api" > .env.local
```

---

## Configuration

### Fichier `backend/.env`

Copier `.env.example` en `.env` et renseigner chaque variable :

```env
# ── Serveur ──────────────────────────────────────────────────────
NODE_ENV=development          # development | production
PORT=3001                     # Port de l'API
FRONTEND_URL=http://localhost:5173  # URL du frontend (CORS)

# ── Base de données ──────────────────────────────────────────────
DATABASE_URL=postgresql://latelier:password@localhost:5432/latelier

# ── JWT ──────────────────────────────────────────────────────────
# Générer une clé forte :
#   node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
JWT_SECRET=votre_cle_secrete_64_octets_minimum
JWT_EXPIRES_IN=8h

# ── PINs coiffeurs (utilisés uniquement au seed) ──────────────────
# Après le seed, les hashes bcrypt sont en base.
# Pour changer : modifier ici puis relancer `npm run seed`
PIN_Y=1111
PIN_Z=2222

# ── Sécurité ─────────────────────────────────────────────────────
MAX_PIN_ATTEMPTS=3            # Tentatives avant lockout
CANCEL_DEADLINE_HOURS=2       # Délai min d'annulation (heures)
LOCKOUT_SECONDS=30            # Durée du blocage PIN

# ── Twilio (SMS) — optionnel ──────────────────────────────────────
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=votre_auth_token
TWILIO_FROM=+33600000000      # Numéro Twilio vérifié

# ── SendGrid (Email) — optionnel ─────────────────────────────────
SENDGRID_API_KEY=SG.xxxxxxxxxxxxxxxxxxxxxxxxxxxx
MAIL_FROM=noreply@votre-domaine.com
```

> **Note** : Si `TWILIO_ACCOUNT_SID` et `SENDGRID_API_KEY` sont absents, les notifications sont silencieusement désactivées. L'application fonctionne normalement.

### Fichier `frontend/.env.local`

```env
# URL de l'API — laisser vide pour le mode démo (sans backend)
VITE_API_URL=http://localhost:3001/api
```

Si `VITE_API_URL` est absent ou vide, l'app passe automatiquement en **mode démo** (état en mémoire, badge visible).

---

## Lancement de l'application

### Développement (avec rechargement à chaud)

Ouvrir **deux terminaux** :

```bash
# Terminal 1 — API backend
cd backend
npm run dev
# → API disponible sur http://localhost:3001
# → Logs colorés en mode pretty (pino-pretty)
```

```bash
# Terminal 2 — Frontend React
cd frontend
npm run dev
# → App disponible sur http://localhost:5173
# → Hot Module Replacement actif
```

### Stack complète via Docker Compose

```bash
# Depuis la racine — démarre db + api + frontend en un seul commande
docker compose up -d --build

# Seed initial (première fois uniquement)
docker compose exec api node db/seed.js

# Suivre les logs
docker compose logs -f api

# Arrêter
docker compose down
```

### Vérifier que tout fonctionne

```bash
# Health check API
curl http://localhost:3001/health
# → {"status":"ok","db":"connected","ts":"..."}

# Tester la connexion admin (PIN démo : Y=1111, Z=2222)
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"hairdresserId":"y","pin":"1111"}'
# → {"hairdresser":{"id":"y","name":"Y"}}
# Le cookie auth_token est posé automatiquement
```

---

## API — Référence des endpoints

### Authentification

```
POST   /api/auth/login
  Body : { hairdresserId: "y", pin: "1111" }
  Réponse : { hairdresser: { id, name } }
  Cookie : auth_token (HttpOnly, Secure, SameSite=Strict)

POST   /api/auth/logout
  Réponse : { ok: true }
  → Efface le cookie auth_token
```

### Disponibilités

```
GET    /api/availability/:hId
  → { availability: { "2026-03-15": ["09:00","10:30",...] } }

GET    /api/availability/:hId/:date
  → { freeSlots: ["09:00","10:30",...] }

PUT    /api/availability/:hId/:date   🔒 Auth requise
  Body : { slots: ["09:00","10:30",...] }
  → { ok: true, slots: [...] }
```

### Réservations

```
POST   /api/bookings
  Body : { hairdresserId, serviceId, date, slot, clientName, clientPhone?, clientEmail? }
  → { ref: "ATL-XY4Z92", status: "confirmed", date, slot, clientName }

GET    /api/bookings/:ref
  → { ref, hairdresser_id, service_id, date, slot, status, created_at }
  ⚠ Ne retourne jamais les données personnelles du client

DELETE /api/bookings/:ref
  Limite : 5 tentatives/heure/IP
  → { ok: true, ref }
  Erreurs : 403 si < 2h avant le RDV | 409 si déjà annulé | 404 si ref inconnue

GET    /api/bookings?date=2026-03-15   🔒 Auth requise
  → [ { ref, service_id, date, slot, client_name, client_phone, status, created_at } ]

PATCH  /api/bookings/:ref/status       🔒 Auth requise
  Body : { status: "done" | "cancelled" }
  → { ok: true, ref, status }
```

### Santé

```
GET    /health
  → { status: "ok", db: "connected", ts: "ISO8601" }
```

**Codes HTTP utilisés**

| Code | Signification |
|---|---|
| 201 | Réservation créée |
| 400 | Validation échouée |
| 401 | Non authentifié / token invalide |
| 403 | Action interdite (délai annulation) |
| 404 | Ressource introuvable |
| 409 | Conflit (créneau pris / déjà annulé) |
| 422 | Données invalides (express-validator) |
| 429 | Trop de requêtes (rate limit) |
| 503 | Base de données indisponible |

---

## Sécurité

| Mécanisme | Implémentation |
|---|---|
| Hash PIN | bcrypt rounds=12 — côté serveur uniquement |
| JWT | Cookie `HttpOnly + Secure + SameSite=Strict` — inaccessible depuis JS |
| Lockout PIN | 3 tentatives → 30s — persisté en PostgreSQL (survit aux redémarrages) |
| Références | `crypto.randomBytes()` — imprévisibles, non devinables |
| Anti double-booking | `SELECT FOR UPDATE` — verrou row-level PostgreSQL |
| Rate limiting global | 200 req / 15 min / IP |
| Rate limiting auth | 20 req / 15 min / IP |
| Rate limiting annulation | 5 tentatives / heure / IP |
| Headers HTTP | Helmet.js — CSP, HSTS, X-Frame-Options, nosniff... |
| CORS | Origine unique définie via `FRONTEND_URL` |
| Body limit | 50 KB max |
| Validation | express-validator sur toutes les routes — 422 si invalide |
| Données publiques | `GET /:ref` ne retourne jamais nom/téléphone/email client |
| Logs | Pino avec redaction automatique de `pin`, `authorization`, `pin_hash` |
| Annulation délai | Vérifiée côté serveur (non contournable côté client) |

---

## Notifications

### SMS (Twilio)

- **À la réservation** : confirmation avec référence, date, heure et nom du coiffeur.
- **À l'annulation** : confirmation d'annulation avec référence.
- **Rappel automatique** : CRON tous les soirs à **18h00 (Europe/Paris)** pour les RDV du lendemain.

### Email (SendGrid)

- **Confirmation** : template HTML avec récapitulatif complet (prestation, durée, tarif, référence).
- **Annulation** : email de confirmation d'annulation.

> Les notifications sont **non-bloquantes** — un échec d'envoi n'annule pas la réservation. Les erreurs sont loggées sans impacter l'expérience utilisateur.

---

## Tests

```bash
cd backend

# Lancer tous les tests
npm test

# Mode watch (relance à chaque modification)
npm run test:watch

# Avec rapport de couverture
npm run test:cov
```

### Suite de tests incluse (30 cas)

| Fichier | Tests |
|---|---|
| `routes/auth.test.js` | 6 cas — login, PIN incorrect, lockout, token |
| `routes/bookings.test.js` | 9 cas — création, double-booking, annulation, admin |
| `routes/availability.test.js` | 7 cas — lecture, mise à jour, créneaux libres |
| `services/validation.test.js` | 8 cas unitaires — schémas, formats, edge cases |

Les tests utilisent des **mocks complets** du pool PostgreSQL et des services de notification — aucune base de données réelle requise.

---

## Déploiement en production

### Option A — Docker Compose sur VPS (recommandé)

```bash
# 1. Cloner sur le serveur
git clone https://github.com/zsdevweb/latelier.git
cd latelier

# 2. Créer le .env de production
cat > .env << EOF
NODE_ENV=production
DB_PASSWORD=$(openssl rand -hex 32)
JWT_SECRET=$(node -e "console.log(require('crypto').randomBytes(64).toString('hex'))")
FRONTEND_URL=https://votre-domaine.com
TWILIO_ACCOUNT_SID=ACxxx
TWILIO_AUTH_TOKEN=xxx
TWILIO_FROM=+33600000000
SENDGRID_API_KEY=SG.xxx
MAIL_FROM=noreply@votre-domaine.com
EOF

# 3. Build et démarrage
docker compose up -d --build

# 4. Seed initial (une seule fois)
docker compose exec api node db/seed.js

# 5. Vérifier
curl https://votre-domaine.com/health
```

Le fichier `nginx/nginx.conf` inclus gère automatiquement :
- Reverse proxy vers l'API et le frontend
- HTTPS avec TLS 1.3
- HSTS (1 an)
- Rate limiting nginx
- Compression gzip
- Headers de sécurité

### Option B — Render.com (gratuit, zéro infrastructure)

1. **PostgreSQL** → New → PostgreSQL → Free plan → noter la `DATABASE_URL`
2. **API** → New → Web Service → connecter le repo → répertoire `backend`
   - Build : `npm install`
   - Start : `node server.js`
   - Variables : coller celles du `.env`
3. **Frontend** → New → Static Site → répertoire `frontend`
   - Build : `npm run build`
   - Publish : `dist`
   - Variable : `VITE_API_URL=https://votre-api.onrender.com/api`

> Le plan gratuit Render met l'API en veille après 15 min d'inactivité. Le premier appel prend ~30s.

### Option C — Railway + Neon + Vercel (meilleure perf gratuite)

```bash
# Backend sur Railway
npm install -g @railway/cli
railway login && railway init
railway variables set JWT_SECRET=$(openssl rand -hex 64)
railway up

# Base de données sur Neon.tech (PostgreSQL serverless, gratuit permanent)
# → Créer un projet sur https://neon.tech, copier la DATABASE_URL

# Frontend sur Vercel
npm install -g vercel
cd frontend
vercel --prod
# → Définir VITE_API_URL dans le dashboard Vercel
```

---

## CI/CD

Le fichier `.github/workflows/ci-cd.yml` configure **5 jobs** enchaînés sur chaque push sur `main` :

| Job | Action |
|---|---|
| `test-backend` | `npm run test:cov` + upload Codecov |
| `build-frontend` | `vite build` + artifact upload |
| `lint` | ESLint backend |
| `docker` | Build + push vers `ghcr.io` (cache Buildx) |
| `deploy` | SSH sur VPS, `docker compose pull && up --force-recreate`, health check, `docker image prune` |

### Secrets GitHub à configurer

```
DEPLOY_HOST        → IP ou domaine du VPS
DEPLOY_USER        → Utilisateur SSH
DEPLOY_SSH_KEY     → Clé privée SSH (contenu de ~/.ssh/id_ed25519)
VITE_API_URL       → URL de l'API en production
```

---

## Changer un PIN en production

```bash
# 1. Modifier le PIN dans le .env du serveur
# PIN_Y=nouveau_pin_y
# PIN_Z=nouveau_pin_z

# 2. Relancer le seed (ne touche pas aux RDV existants)
docker compose exec api node db/seed.js

# 3. Vérifier
docker compose logs api | grep "Seed terminé"
```

---

## Monitoring & Logs

### Logs en temps réel

```bash
# Tous les services
docker compose logs -f

# API uniquement
docker compose logs -f api

# Filtrer les erreurs
docker compose logs api | grep '"level":50'
```

Les logs sont en **JSON structuré** en production (pino) avec :
- Redaction automatique des champs sensibles (`pin`, `authorization`, `pin_hash`)
- Niveaux : `info` (RDV créés/annulés, connexions), `warn` (lockout), `error` (exceptions)

### Health check

```bash
curl https://votre-domaine.com/health
# → {"status":"ok","db":"connected","ts":"2026-03-13T..."}
```

### Nettoyage des lockouts expirés

```sql
-- À appeler manuellement ou via CRON PostgreSQL
SELECT cleanup_login_attempts();
```

---

## Crédits

Développé par **[zsdevweb](https://zsdevweb.fr)**

- **Stack** : React 18, Vite 5, Node.js 20, Express 4, PostgreSQL 16
- **Sécurité** : bcrypt, JWT HttpOnly cookie, express-validator, Helmet, OWASP
- **Infrastructure** : Docker, nginx, GitHub Actions

---

*README généré pour la version 1.0.0 — Mars 2026*
