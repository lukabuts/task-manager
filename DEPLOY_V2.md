# Organizer v2 — Deployment & Operations Guide

## Architecture
- **Frontend (SSR + SEO + Bilingual EN/KA)**: Next.js 15 App Router in `/var/www/task-manager/web` (port `3010`)
- **Backend API**: Laravel 11 + Sanctum REST API (`/api/v1/*`) in `/var/www/task-manager` (served by PHP-FPM / Nginx on port `8001`)
- **Database**: Existing MySQL `task_manager` database (all migrations are 100% additive; existing users and tasks are preserved and backfilled)

## 1. Refresh Laravel Route & Config Cache (required once for PHP-FPM)
Because `bootstrap/cache/` is owned by `www-data`, run:
```bash
cd /var/www/task-manager
sudo -u www-data php artisan optimize:clear
sudo -u www-data php artisan config:cache
sudo -u www-data php artisan route:cache
```

## 2. Start Next.js SSR Server via PM2 (Node 24)
```bash
export PATH="$HOME/.nvm/versions/node/v24.14.0/bin:$PATH"
cd /var/www/task-manager/web
npm run build
pm2 start ecosystem.config.cjs
pm2 save
```

## 3. Update Nginx (`/etc/nginx/sites-available/task-manager`)
Keep `/api/`, `/storage/`, and `/up` routed to PHP-FPM (`index.php`), and proxy all web routes (`/`, `/en/...`, `/ka/...`, `/_next/...`, `/sitemap.xml`, `/robots.txt`) to Next.js at `http://127.0.0.1:3010`:

```nginx
    # Laravel REST API
    location ^~ /api/v1/ {
        limit_req zone=taskmanager_limit burst=30 nodelay;
        try_files $uri $uri/ /index.php?$query_string;
    }

    # Next.js SSR App (including /api/auth/* and /api/proxy/* BFF routes)
    location / {
        proxy_pass http://127.0.0.1:3010;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto https;
        proxy_cache_bypass $http_upgrade;
    }
```

Then reload Nginx:
```bash
sudo nginx -t && sudo systemctl reload nginx
```
