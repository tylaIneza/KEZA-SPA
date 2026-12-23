# Deploying KEZA SPA to kezaspa.com

Nothing here has been run on a server yet. Replace every `<...>` value.

## 1. Look before changing anything

```bash
node -v                       # needs Node 22 or newer
nginx -T | grep server_name   # other websites on this server: leave them alone
pm2 list                      # apps already running
ss -ltnp                      # choose a free port; this guide uses 3010
df -h && free -m              # the build needs about 2 GB of free memory
dig +short kezaspa.com        # must show this server's IP
```

## 2. Database (new and separate)

```sql
CREATE DATABASE kezaspa CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'kezaspa'@'127.0.0.1' IDENTIFIED BY '<strong password>';
GRANT ALL PRIVILEGES ON kezaspa.* TO 'kezaspa'@'127.0.0.1';
```

## 3. Code and settings

Copy the project to `/var/www/kezaspa` (without `node_modules`, `.next` or your local `.env`), then create `/var/www/kezaspa/.env` and run `chmod 600 .env`:

```ini
DATABASE_URL="mysql://kezaspa:<password>@127.0.0.1:3306/kezaspa"
SESSION_SECRET="<output of: openssl rand -base64 48>"
NEXT_PUBLIC_SITE_URL="https://kezaspa.com"
UPLOAD_DIR="/var/lib/kezaspa/uploads"
SMTP_HOST="smtp.gmail.com"
SMTP_PORT="465"
SMTP_USER="<sending Gmail address>"
SMTP_PASS="<Gmail App Password>"
ADMIN_EMAIL="<your email>"
ADMIN_NAME="<your name>"
ADMIN_PASSWORD="<12+ characters, different from the local one>"
```

`NEXT_PUBLIC_SITE_URL` is used during the build, so rebuild if it changes. Photos live in `UPLOAD_DIR`, outside the code, so updates never touch them. The user that runs the app must own that folder.

```bash
cd /var/www/kezaspa
npm ci
npm run db:migrate   # only applies new migrations; never resets data
npm run db:seed      # creates missing rows only; never overwrites
npm run build        # the database must be running
pm2 start npm --name kezaspa -- start -- -p 3010 -H 127.0.0.1
pm2 save
```

Run one process (not PM2 cluster mode): page caching and rate limits are kept in memory. After the first sign-in, remove `ADMIN_PASSWORD` from `.env`.

## 4. Nginx (a new file; do not edit other sites)

`/etc/nginx/sites-available/kezaspa.com`:

```nginx
server {
    listen 80;
    server_name kezaspa.com www.kezaspa.com;
    client_max_body_size 10m;

    location / {
        proxy_pass http://127.0.0.1:3010;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $remote_addr;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_buffering off;
    }
}
```

```bash
ln -s /etc/nginx/sites-available/kezaspa.com /etc/nginx/sites-enabled/
nginx -t && systemctl reload nginx
certbot --nginx -d kezaspa.com -d www.kezaspa.com
```

Then redirect `www` to `kezaspa.com`. HTTPS is required: admin sign-in does not work without it.

## 5. Check

- `https://kezaspa.com` opens in English, Kinyarwanda and French.
- Make a test booking, approve it in `/admin`, then cancel it.
- In Admin → Settings → Booking email alerts, enter the address and send a test email.
- Upload a photo. Change a setting and see it on the website.
- `/sitemap.xml` shows `https://kezaspa.com` addresses. Submit it in Google Search Console.

## 6. Daily backup

```bash
mysqldump --single-transaction kezaspa | gzip > /var/backups/kezaspa-$(date +%F).sql.gz
tar czf /var/backups/kezaspa-uploads-$(date +%F).tgz /var/lib/kezaspa/uploads
```

Copy backups off the server and test restoring one.

## 7. Updating and rolling back

Before each update, make a backup (step 6) and keep the old code: `cp -a /var/www/kezaspa /var/www/kezaspa-previous`.
Then copy the new code in and run `npm ci && npm run db:migrate && npm run build && pm2 restart kezaspa`.

To roll back the code: `pm2 delete kezaspa`, swap the two folders, then run the `pm2 start` command from step 3 in the restored folder.
Migrations only add to the database, so the previous code normally keeps working. Restore a database backup only as a last resort: bookings made after it would be lost.
