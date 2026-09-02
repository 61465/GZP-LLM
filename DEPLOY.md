# Deploying GZP-LLM to GitHub Pages

Target: **https://61465.github.io/GZP-LLM/**

## Prerequisites

- Git installed
- GitHub CLI (`gh`) or repo write access
- Backend already running on your Docker host (see `../DOCKER_SETUP.md`)
- Cloudflare Tunnel active and pointing to your backend

## First-time deployment (5 minutes)

### 1. Clone or create the repo

```bash
# If repo doesn't exist yet
gh repo create 61465/GZP-LLM --public --description "Free bilingual Arabic AI chat"
gh repo clone 61465/GZP-LLM
cd GZP-LLM

# OR if already exists
git clone https://github.com/61465/GZP-LLM.git
cd GZP-LLM
```

### 2. Copy site files

```bash
# From your ARIA project root
cp -r D:/project/ai/github_pages_site/* .
cp D:/project/ai/github_pages_site/.nojekyll .
```

### 3. Configure the backend URL

Edit `app.js` (or `index.html` — search for `backendUrl`) and change the default backend to your Cloudflare Tunnel URL:

```javascript
// Default settings
const DEFAULT_BACKEND = "https://gzp.your-domain.com";
```

Users can override this via the Settings drawer later.

### 4. Commit + push

```bash
git add .
git commit -m "Launch GZP chat UI v1.0"
git push origin main
```

### 5. Enable GitHub Pages

1. Go to https://github.com/61465/GZP-LLM/settings/pages
2. **Source**: Deploy from a branch
3. **Branch**: `main` · Folder: `/ (root)`
4. Click **Save**

Wait ~1 minute → visit https://61465.github.io/GZP-LLM/

### 6. (Optional) Custom domain

If you own a domain like `chat.abdo.dev`:
1. Add a `CNAME` file at repo root containing: `chat.abdo.dev`
2. In your DNS provider: create `CNAME` record → `61465.github.io`
3. In GitHub Pages settings → set custom domain → check "Enforce HTTPS"

## CORS

Your backend must allow the GitHub Pages origin. Already handled (`allow_origins=["*"]` in `gz_server/main.py`).

If you tighten it later, add:
```python
allow_origins=[
    "https://61465.github.io",
    "https://your-custom-domain.com",
]
```

## Updating

```bash
# Edit files locally, test in browser (open index.html)
git add .
git commit -m "Improve X"
git push origin main
# GitHub Pages auto-rebuilds in ~30 seconds
```

## Troubleshooting

**Blank page / 404 assets:**
- Ensure `.nojekyll` file exists at repo root
- Check that all paths in `index.html` are relative (no leading `/`)

**Chat sends but no response:**
- Open browser DevTools → Network → check the `/api/public/chat/stream` request
- If CORS error → backend must set `Access-Control-Allow-Origin`
- If 404 → wrong backend URL in Settings
- If timeout → Cloudflare Tunnel not running, check `docker-compose logs tunnel` on server

**Rate limited immediately:**
- Backend RateLimiter kicks in after 15 msg/min per session — clear localStorage `gzp_sid` to reset

## Analytics (optional)

Uncomment the plausible.io snippet at the bottom of `index.html` for privacy-respecting analytics.

## Custom branding

Every color lives in CSS custom properties at the top of `style.css`. Change `--accent-emerald` and `--accent-gold` to rebrand.
