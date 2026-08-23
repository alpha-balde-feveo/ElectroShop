# 🚀 GayeTech Store — Guide de déploiement

Ce document décrit l'infrastructure **réellement utilisée en production**
aujourd'hui : Vercel + Render + MongoDB Atlas + Cloudinary. Une alternative
auto-hébergée (Docker sur VPS) reste disponible plus bas — les fichiers
`Dockerfile`/`docker-compose.yml` sont toujours dans le repo.

---

## 1. Architecture

Quatre services séparés, chacun sur sa propre plateforme gratuite (au démarrage) :

```
                          Internet
                             │
              ┌──────────────┼──────────────┐
              ▼                              ▼
       ┌─────────────┐               ┌──────────────┐
       │   VERCEL    │  HTTPS        │    RENDER    │
       │  client/    │──────────────▶│   server/    │
       │ React (Vite)│  appels /api  │ Node/Express │
       └─────────────┘               └──────┬───────┘
                                             │
                        ┌────────────────────┼────────────────────┐
                        ▼                                          ▼
                ┌───────────────┐                        ┌──────────────────┐
                │ MONGODB ATLAS │                        │    CLOUDINARY     │
                │  base "electroshop" │                  │ photos produits    │
                └───────────────┘                        └──────────────────┘
```

Contrairement au montage Docker (une seule origine), ici le client et l'API
sont sur des **domaines différents** → obligatoire de configurer CORS des deux
côtés (voir §5). Les photos produits ne sont **jamais** stockées sur le disque
du serveur (éphémère sur Render) : tout passe par Cloudinary.

| Service | Rôle | Plan utilisé |
|---|---|---|
| **Vercel** | Sert le client React buildé (`client/dist`) | Free |
| **Render** | Fait tourner l'API Express (Web Service) | Free |
| **MongoDB Atlas** | Base de données | M0 (Free, 512 Mo) |
| **Cloudinary** | Stockage des photos produits uploadées via `/admin` | Free (25 Go) |

---

## 2. MongoDB Atlas

1. Créer un compte sur [mongodb.com/cloud/atlas/register](https://www.mongodb.com/cloud/atlas/register)
2. **Deploy a database** → tier **M0 Free** (⚠️ pas M10/M30/Flex, qui sont payants — le M0 est parfois caché derrière *"Go to Advanced Configuration"*)
3. **Database Access** → *Add New Database User* → username/password (rôle *Read and write to any database*)
4. **Network Access** → *Add IP Address* → **Allow Access from Anywhere** (`0.0.0.0/0`) — indispensable, Render n'a pas d'IP fixe sur le plan gratuit
5. **Database → Connect → Drivers** → copier la chaîne fournie

⚠️ **Piège vécu** : la chaîne fournie par Atlas ne précise pas toujours de nom de base avant les paramètres (`?retryWrites=...`). Sans ça, Mongoose se connecte par défaut à une base nommée `test`. Ajoutez `/electroshop` explicitement :

```
mongodb+srv://<user>:<password>@<cluster>.mongodb.net/electroshop?retryWrites=true&w=majority
```

Pas de backup automatique sur le plan M0 gratuit — à surveiller si le volume de commandes grossit (upgrade vers un plan payant avec *Continuous Backup* le cas échéant).

---

## 3. Cloudinary (photos produits)

1. Compte gratuit sur [cloudinary.com/users/register/free](https://cloudinary.com/users/register/free) (25 Go, aucune carte requise)
2. Dashboard → encadré **"API Environment Credentials"** → récupérer `Cloud Name`, `API Key`, `API Secret`

Le serveur envoie chaque image uploadée via `/admin` directement vers Cloudinary en mémoire (`multer.memoryStorage()` → `cloudinary.uploader.upload_stream`), sans jamais écrire sur le disque du serveur — voir [server/src/routes/upload.ts](server/src/routes/upload.ts).

---

## 4. Render (API)

**New → Web Service** → connecter le repo GitHub `ElectroShop`.

| Champ | Valeur |
|---|---|
| Root Directory | `server` ⚠️ (sinon Render essaie de builder depuis la racine) |
| Runtime | Node |
| Build Command | `npm install && npm run build` ⚠️ (Render n'installe pas automatiquement les dépendances avant un Build Command personnalisé — il faut l'inclure explicitement) |
| Start Command | `node dist/index.js` |
| Instance Type | Free |

**Environment Variables :**

```ini
MONGO_URI=mongodb+srv://...@.../electroshop?retryWrites=true&w=majority
JWT_SECRET=<openssl rand -hex 32>
CORS_ORIGIN=https://gayetech-store.vercel.app
ADMIN_EMAIL=admin@gayetechstore.sn
ADMIN_PASSWORD=<mot de passe fort>
CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...
```

`PORT` n'est pas nécessaire, Render l'injecte automatiquement et le code le lit via `process.env.PORT`.

⚠️ **Piège vécu** : `typescript` (et les `@types/*`) doivent être dans `dependencies`, pas `devDependencies`, dans [server/package.json](server/package.json) — Render force `NODE_ENV=production` pendant le build, ce qui fait sauter les `devDependencies` à l'installation et casse `npm run build` (`MODULE_NOT_FOUND` sur `tsc`).

⚠️ **Plan Free** : le service s'endort après 15 min d'inactivité, ~30-50 secondes de réveil à la requête suivante. Normal, pas un bug.

Vérifier les logs après déploiement : `✅ MongoDB connected`, `✅ Seed admin created: ...`, `API running on http://localhost:XXXX`.

---

## 5. Vercel (client)

**Add New → Project** → importer le repo `ElectroShop`.

| Champ | Valeur |
|---|---|
| Root Directory | `client` ⚠️ (clic sur "Edit" à côté du champ) |
| Framework Preset | Vite (auto-détecté une fois Root Directory réglé) |
| Build / Output | par défaut (`npm run build`, sortie `dist`) |

**Environment Variables** (⚠️ doivent être présentes **avant** le build — Vite les fige dans le bundle statique ; en ajouter une après coup ne sert à rien sans redéployer) :

```ini
VITE_API_URL=https://electroshop-api-e600.onrender.com
VITE_WAVE_LINK=            # optionnel — paiement Wave désactivé pour l'instant, voir WAVE_API.md
VITE_WHATSAPP_PHONE=221773672275
```

[client/vercel.json](client/vercel.json) est indispensable (déjà dans le repo) : sans lui, rafraîchir une route React (`/produits`, `/admin`, ...) renvoie une 404, car Vercel ne sait pas rediriger vers `index.html`.

---

## 6. Connecter les deux domaines (CORS)

Le point le plus délicat : `CORS_ORIGIN` (Render) et `VITE_API_URL` (Vercel) doivent se pointer **exactement** l'un l'autre.

1. Déployer d'abord Render → noter son URL (`https://electroshop-api-e600.onrender.com`)
2. Mettre cette URL dans `VITE_API_URL` sur Vercel → déployer le client → noter son URL (`https://gayetech-store.vercel.app`)
3. Revenir sur Render → mettre cette URL dans `CORS_ORIGIN` → sauvegarder (redéploiement auto)

Plusieurs origines peuvent être autorisées à la fois, séparées par une virgule (utile si vous ajoutez un domaine personnalisé plus tard) :
```
CORS_ORIGIN=https://gayetech-store.vercel.app,https://gayetechstore.sn
```

⚠️ **Piège vécu** : si vous renommez le projet Vercel après coup (Settings → General → Project Name), l'**ancienne** URL `*.vercel.app` reste souvent active en parallèle — si `CORS_ORIGIN` ne pointe plus que vers la nouvelle, l'ancienne se met à afficher des erreurs CORS. C'est le comportement voulu (l'ancienne URL est abandonnée), pas un bug à corriger.

---

## 7. Déploiement au quotidien

Vercel et Render sont tous les deux branchés sur GitHub avec Auto-Deploy activé :

```bash
git add .
git commit -m "..."
git push
```

→ les deux plateformes redéploient automatiquement en quelques minutes. Vérifier les logs de build sur chaque dashboard en cas de doute.

---

## 8. Checklist de mise en production

- [ ] `JWT_SECRET` aléatoire et fort sur Render
- [ ] `ADMIN_PASSWORD` fort (⚠️ pas de valeur de démo type `Admin123!` en vrai lancement public)
- [ ] `CORS_ORIGIN` = la vraie URL Vercel en https
- [ ] `VITE_API_URL` = la vraie URL Render en https
- [ ] MongoDB Atlas : Network Access `0.0.0.0/0`, base nommée `electroshop` (pas `test`)
- [ ] Cloudinary configuré, upload d'une photo produit testé en prod
- [ ] `VITE_WHATSAPP_PHONE` = vrai numéro de la boutique
- [ ] Paiement Wave : QR/lien niveau 1 en place, API Checkout (niveau 2) à finaliser — voir [WAVE_API.md](WAVE_API.md)
- [ ] Test complet : commande client (livraison + retrait boutique) → code de retrait → facture → `/admin`
- [ ] `npm audit` régulier côté `server/` (0 vulnérabilité au dernier contrôle)

---

## 9. Dépannage

| Symptôme | Diagnostic / remède |
|---|---|
| Vercel : `No Output Directory named "build"` | Root Directory pas réglé sur `client` — il essaie de builder depuis la racine |
| Vercel : erreur `n.filter is not a function` / page blanche | `VITE_API_URL` absent au moment du build → baseURL axios `undefined` → les appels retombent sur le domaine Vercel lui-même, intercepté par le rewrite SPA qui renvoie du HTML au lieu de JSON. Vérifier la variable puis **redéployer** |
| Render : `Cannot find module '.../typescript/bin/tsc'` | Build Command sans `npm install &&`, ou `typescript` encore en devDependencies |
| Erreur CORS dans la console navigateur | `CORS_ORIGIN` (Render) ne correspond pas exactement à l'URL Vercel active — vérifier espace/slash final/http vs https |
| `MongoServerError` / connexion refusée | Network Access Atlas pas réglé sur `0.0.0.0/0`, ou mot de passe DB avec caractères spéciaux non encodés dans l'URL (`@` → `%40`) |
| Photos produits cassées après un temps | Vérifier que Cloudinary est bien configuré — si le code est repassé par erreur en stockage disque local, les images ne survivent pas à un redéploiement Render |
| Site inaccessible après ~15 min d'inactivité | Normal sur le plan Free Render (cold start ~30-50s) — pas un bug |
| Connexion admin refuse | Vérifier `ADMIN_EMAIL` / `ADMIN_PASSWORD` sur Render. Le seed ne modifie **pas** un admin existant : pour changer le mot de passe, il faut supprimer le document dans la collection `adminusers` (Atlas → Browse Collections) puis redéployer |

---

## 10. Alternative — auto-hébergement via Docker sur VPS

Une configuration Docker Compose complète (nginx + API + MongoDB sur un seul VPS) existe toujours dans le repo (`docker-compose.yml`, `server/Dockerfile`, `client/Dockerfile`, `client/nginx.conf`) mais **n'est plus utilisée en production** — l'architecture actuelle est celle décrite ci-dessus. Elle reste une option si vous préférez un jour reprendre la main sur l'infrastructure plutôt que dépendre de services gratuits tiers (limites de spin-down, quotas...).

### Architecture Docker

Trois conteneurs, un seul port exposé (80, nginx), MongoDB et l'API uniquement joignables en interne :

```
Internet → nginx (sert le React buildé + proxy /api et /uploads) → API Node/Express → MongoDB
```

### Démarrage rapide

```bash
git clone https://github.com/alpha-balde-feveo/ElectroShop.git
cd ElectroShop
cp .env.example .env
nano .env   # JWT_SECRET (openssl rand -hex 32), ADMIN_PASSWORD, CORS_ORIGIN, etc.

docker compose up -d --build
docker compose ps            # les 3 services doivent être healthy/running
docker compose exec api node dist/seed/seedProducts.js   # produits de démo, optionnel
```

HTTPS : ajouter Caddy (reverse-proxy automatique Let's Encrypt) ou passer le domaine derrière Cloudflare — voir l'historique Git de ce fichier pour la configuration Caddy détaillée si besoin.

### Opérations courantes

```bash
git pull && docker compose up -d --build     # mise à jour
docker compose logs -f api                   # logs
docker compose restart api                   # redémarrage d'un service
docker compose exec mongo mongodump --archive --db electroshop > backup-$(date +%F).dump   # sauvegarde
```

⚠️ Dans cette configuration, les variables `VITE_*` sont figées au **build** de l'image `client` — tout changement (`WAVE_LINK`, `WHATSAPP_PHONE`) nécessite `docker compose up -d --build client`.
