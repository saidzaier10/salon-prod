# GitHub Actions — Secrets à configurer
# Settings → Secrets and variables → Actions → New repository secret

# ════════════════════════════════════════════════════════════════
#  SECRETS REQUIS
# ════════════════════════════════════════════════════════════════

# ── Déploiement SSH ──────────────────────────────────────────────
DEPLOY_HOST       # IP ou domaine du VPS (ex: 185.x.x.x)
DEPLOY_USER       # Utilisateur SSH (ex: ubuntu)
DEPLOY_SSH_KEY    # Clé privée SSH (contenu du fichier ~/.ssh/id_rsa)

# ── Frontend build ───────────────────────────────────────────────
VITE_API_URL      # URL complète de l'API (ex: https://api.votre-domaine.com/api)

# ════════════════════════════════════════════════════════════════
#  GÉNÉRER UNE CLÉ SSH POUR LE DÉPLOIEMENT
# ════════════════════════════════════════════════════════════════

# 1. Sur votre machine locale :
ssh-keygen -t ed25519 -C "github-actions-deploy" -f ~/.ssh/latelier_deploy

# 2. Copier la clé publique sur le VPS :
ssh-copy-id -i ~/.ssh/latelier_deploy.pub ubuntu@VOTRE_VPS_IP

# 3. Copier le contenu de ~/.ssh/latelier_deploy (clé privée)
#    dans le secret GitHub DEPLOY_SSH_KEY

# ════════════════════════════════════════════════════════════════
#  ENVIRONNEMENT DE DÉPLOIEMENT (optionnel mais recommandé)
# ════════════════════════════════════════════════════════════════
# Dans GitHub : Settings → Environments → New environment "production"
# Ajouter une protection : "Required reviewers" pour les déploiements manuels
