# Inkory - Deployment Guide

Guide to deploy Inkory to production.

## 🚀 Backend Deployment (NestJS)

### Option 1: Railway (Recommended)

#### 1. Prepare Repository

```bash
cd backend

# Ensure package.json has build script
# "build": "nest build"
# "start": "node dist/main"
```

#### 2. Create Railway Account

- Visit: https://railway.app
- Sign up with GitHub

#### 3. Deploy

- Click "New Project"
- Select "Deploy from GitHub"
- Choose your repository
- Railway auto-detects NestJS

#### 4. Set Environment Variables

In Railway dashboard, add:

```env
DATABASE_HOST=<railway-postgres-host>
DATABASE_PORT=5432
DATABASE_USER=<postgres-user>
DATABASE_PASSWORD=<postgres-password>
DATABASE_NAME=inkory_db

JWT_SECRET=<generate-strong-secret>
JWT_EXPIRES_IN=7d

CLOUDINARY_CLOUD_NAME=<your-cloud-name>
CLOUDINARY_API_KEY=<your-api-key>
CLOUDINARY_API_SECRET=<your-api-secret>

NODE_ENV=production
PORT=3000

# Behind a reverse proxy / PaaS router: number of proxy hops, so rate
# limiting sees the real client IP (otherwise all users share one limit)
TRUST_PROXY=1
FRONTEND_URL=https://your-frontend.example
# Optional tuning
# THROTTLE_LIMIT=300        # requests/min/IP (global)
# THROTTLE_AUTH_LIMIT=10    # requests/min/IP on login/register
```

> **Database schema:** outside development the backend runs the TypeORM
> migrations in `backend/src/migrations` on startup (`DB_MIGRATIONS_RUN=false`
> to run them yourself with `npm run migration:run`).
> - Fresh database: nothing to do.
> - Existing database created earlier by `synchronize`: it already matches
>   `InitialSchema`, so mark that one as applied once, then let the rest run:
>   ```sql
>   CREATE TABLE IF NOT EXISTS migrations (id SERIAL PRIMARY KEY, "timestamp" bigint NOT NULL, name varchar NOT NULL);
>   INSERT INTO migrations ("timestamp", name) VALUES (1796574960228, 'InitialSchema1796574960228');
>   ```
>   `UsernameUniqueTokenVersion` adds `UNIQUE (username)`: de-duplicate first
>   (`SELECT lower(username), count(*) FROM users GROUP BY 1 HAVING count(*) > 1`).

#### 5. Add PostgreSQL

- In Railway: Add PostgreSQL plugin
- It will auto-populate DATABASE\_\* variables

#### 6. Deploy

- Railway auto-deploys on git push
- Check logs in dashboard

### Option 2: Render

#### 1. Create Render Account

- Visit: https://render.com
- Sign up

#### 2. Create Web Service

- New → Web Service
- Connect GitHub repository
- Select backend folder

#### 3. Configure

- Runtime: Node
- Build Command: `npm install && npm run build`
- Start Command: `node dist/main`

#### 4. Add PostgreSQL

- New → PostgreSQL
- Copy connection string to Web Service env

#### 5. Set Environment Variables

Same as Railway setup

### Option 3: AWS EC2

#### 1. Launch EC2 Instance

```bash
# Ubuntu 22.04 LTS
# t3.micro (free tier eligible)
```

#### 2. Install Dependencies

```bash
sudo apt update
sudo apt install nodejs npm postgresql postgresql-contrib

# Start PostgreSQL
sudo systemctl start postgresql
```

#### 3. Setup Database

```bash
sudo -u postgres psql

CREATE DATABASE inkory_db;
CREATE USER app_user WITH PASSWORD 'strong_password';
GRANT ALL PRIVILEGES ON DATABASE inkory_db TO app_user;
\q
```

#### 4. Deploy Application

```bash
# Clone repository
git clone <your-repo>
cd backend

# Install dependencies
npm install

# Build
npm run build

# Create .env file
nano .env

# Start with PM2 (process manager)
npm install -g pm2
pm2 start dist/main.js --name "inkory-backend"
pm2 startup
pm2 save
```

#### 5. Setup Nginx Reverse Proxy

```bash
sudo apt install nginx

# Create config
sudo nano /etc/nginx/sites-available/default

# Add:
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}

# Test and restart
sudo nginx -t
sudo systemctl restart nginx
```

#### 6. SSL Certificate (Let's Encrypt)

```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com
```

---

## 🎨 Frontend Deployment (vinext)

The frontend is a server-rendered app (vinext = Next.js App Router API on
Vite). It is **not** a static site anymore: it needs a Node server (or
Cloudflare Workers) because pages are rendered per request and `/api/*` is a
proxy to NestJS.

### Option 1: Node standalone (recommended)

```bash
cd frontend
npm ci
npm run build                      # tsc + vite build -> dist/standalone
API_URL=https://api.internal:3000 PORT=3000 HOST=0.0.0.0 \
  node dist/standalone/server.js
```

Environment:

```env
API_URL=https://your-backend-domain.com   # server-only, never sent to browsers
PORT=3000
HOST=0.0.0.0                               # vinext uses HOST, not HOSTNAME
```

**Run it behind a reverse proxy / CDN** (nginx, Caddy, Cloudflare, a PaaS
router) that sets `X-Forwarded-For` / `X-Real-IP` / `CF-Connecting-IP`.
vinext only learns the visitor IP from these headers; the frontend forwards
it to NestJS so per-IP rate limiting works. Without it, all visitors share
the frontend server's IP and the login limit (10/min) applies to everyone
together.

### Option 2: Cloudflare Workers

```bash
cd frontend
npx vinext init --platform=cloudflare   # adds cloudflare.config.ts
npx @vinext/cloudflare deploy --preview
```

Set `API_URL` in the Worker environment to the public URL of the backend.

### Option 3: Other hosts via Nitro

```bash
npm install nitro
# vite.config.ts: plugins: [vinext(), nitro()]  (import { nitro } from 'nitro/vite')
NITRO_PRESET=vercel npx vite build      # or netlify, node, ...
```

## 🔗 Connect Frontend to Backend

1. Frontend: `API_URL=<backend URL>` (server-side only).
2. Backend: `FRONTEND_URL=<frontend origin>` (comma-separated list allowed)
   — used for CORS and to reject state-changing requests from foreign
   origins. The `/api` proxy forwards the browser's `Origin` header.
3. Backend behind the frontend proxy: set `TRUST_PROXY` to the frontend
   server's IP/subnet (or hop count) so `X-Forwarded-For` from the proxy is
   trusted — and only from there.
4. Cookies: the auth cookie is set through `/api`, so it belongs to the
   frontend domain (first-party). Keep HTTPS in production (`Secure`).

---

## 🔐 Production Checklist

### Backend

- [ ] JWT_SECRET is strong and unique
- [ ] Database credentials are secure
- [ ] Cloudinary credentials are set
- [ ] CORS is configured for frontend domain
- [ ] NODE_ENV=production
- [ ] Error logging is enabled
- [ ] Database backups are configured
- [ ] SSL certificate is valid

### Frontend

- [ ] API URL points to production backend
- [ ] Build is optimized
- [ ] Environment variables are set
- [ ] SSL certificate is valid
- [ ] Analytics/monitoring is enabled
- [ ] Error tracking is configured

### Database

- [ ] Backups are scheduled
- [ ] Monitoring is enabled
- [ ] Connection pooling is configured
- [ ] Indexes are created
- [ ] Regular maintenance is scheduled

---

## 📊 Monitoring & Maintenance

### Backend Monitoring

```bash
# Check logs
pm2 logs

# Monitor performance
pm2 monit

# Restart if needed
pm2 restart all
```

### Database Monitoring

```bash
# Check connections
SELECT count(*) FROM pg_stat_activity;

# Check disk usage
SELECT pg_size_pretty(pg_database_size('inkory_db'));
```

### Frontend Monitoring

- Vercel Analytics
- Netlify Analytics
- Google Analytics

---

## 🚨 Troubleshooting

### Backend won't start

```bash
# Check logs
pm2 logs

# Check port
lsof -i :3000

# Check environment variables
echo $DATABASE_HOST
```

### Database connection failed

```bash
# Test connection
psql -h $DATABASE_HOST -U $DATABASE_USER -d $DATABASE_NAME

# Check credentials in .env
```

### Frontend can't reach backend

```bash
# Check API URL (frontend server env)
echo $API_URL
curl https://your-frontend-domain.com/api/articles?limit=1

# Test API
curl https://your-backend-url.com/api
```

### SSL certificate issues

```bash
# Renew certificate
sudo certbot renew

# Check expiration
sudo certbot certificates
```

---

## 💰 Cost Estimation

### Railway

- Database: $7/month
- Backend: $5/month
- **Total**: ~$12/month

### Render

- Database: Free tier available
- Backend: $7/month
- **Total**: ~$7/month

### Vercel

- Frontend: Free tier available
- **Total**: Free or $20+/month

### AWS (EC2 + RDS)

- EC2: $10-20/month
- RDS: $15-30/month
- **Total**: $25-50/month

---

## 🔄 CI/CD Pipeline

### GitHub Actions Example

```yaml
name: Deploy

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2

      - name: Setup Node
        uses: actions/setup-node@v2
        with:
          node-version: "18"

      - name: Install dependencies
        run: npm install

      - name: Build
        run: npm run build

      - name: Test
        run: npm test

      - name: Deploy
        run: npm run deploy
```

---

## 📈 Scaling Strategies

### Horizontal Scaling

- Multiple backend instances
- Load balancer (Nginx, HAProxy)
- Database read replicas

### Vertical Scaling

- Upgrade server resources
- Increase database memory
- Optimize queries

### Caching

- Redis for session storage
- CDN for static assets
- Database query caching

---

## 🎉 Deployment Complete!

Your Inkory platform is now live in production.

### Next Steps

1. Monitor application performance
2. Setup automated backups
3. Configure error tracking
4. Enable analytics
5. Plan scaling strategy

### Resources

- Railway Docs: https://docs.railway.app
- Render Docs: https://render.com/docs
- Vercel Docs: https://vercel.com/docs

Happy deploying! 🚀
