# Moving vavinde.ro from Hetzner to the Mac mini

> **Done on 2026-12-30.** Kept as a record and for the way back. Daily use: `README.md`.

On the Mac mini: `~/dev/vavinde` is the code (clone of `vavindero`, branch `homelab`), only for `git
pull` and builds; `~/services/vavinde` has this `compose.yaml` and `.env`.
Hetzner stays on for 1-2 weeks as the way back. Do not edit the site between steps 3 and 5.

## 0. Before anything: bring git up to date with the live site
The live site updated itself to WordPress 7.0.9; git still has 7.0. Building from git as it is would
bring back the old version, without its security fixes. On Hetzner, with `/tmp/live.txt` and
`/tmp/image.txt` (md5 lists of the live code and of the image):
```bash
# changes outside the WordPress core (plugins, themes, root files)
diff <(grep -vE ' \./wp-(admin|includes)/' /tmp/image.txt) <(grep -vE ' \./wp-(admin|includes)/' /tmp/live.txt)
# live core against the official 7.0.9 files
curl -s 'https://api.wordpress.org/core/checksums/1.0/?version=7.0.9&locale=en_US' > /tmp/core.json
python3 - <<'PY'
import json
ok = json.load(open('/tmp/core.json'))['checksums']
live = {p[2:]: h for h, p in (l.rstrip('\n').split('  ', 1) for l in open('/tmp/live.txt'))}
for p, h in sorted(live.items()):
    if p.startswith(('wp-admin/', 'wp-includes/')):
        if p not in ok: print('EXTRA   ', p)
        elif ok[p] != h: print('CHANGED ', p)
print('core check done')
PY
```
Then update the core in branch `homelab` to 7.0.9, plus any real change from the first list.

## 1. Tunnel (Mac mini)
Cloudflare → select vavinde.ro → Networking → Tunnels → create `homelab`, copy the token.
```bash
docker network create tunnel
cd <homelab repo>/homelab/services/cloudflared-homelab
cp .env.example .env      # put the token in it
docker compose up -d && docker compose logs --tail 20      # "Registered tunnel connection"
```

## 2. Start the empty site (Mac mini)
```bash
git clone -b homelab git@github.com:crisandaniel/vavindero.git ~/dev/vavinde
cd ~/services/vavinde      # compose.yaml + .env.example copied from this folder
cp .env.example .env && chmod 600 .env      # new passwords
docker compose up -d --build -V && docker compose ps
```

## 3. Export (Hetzner, changes nothing on the site)
```bash
S=vl3snqj1evewr3glclp32tqq; umask 077
D=$(docker ps --format '{{.Names}}' | grep ^db-$S); W=$(docker ps --format '{{.Names}}' | grep ^wordpress-$S)
docker exec $D sh -c 'mariadb-dump -uroot -p"$MYSQL_ROOT_PASSWORD" --single-transaction "$MYSQL_DATABASE"' | gzip > /root/vavinde.sql.gz
docker exec $W tar czf - -C /var/www/html/wp-content uploads > /root/uploads.tgz
gunzip -c /root/vavinde.sql.gz | tail -1; ls -lh /root/vavinde.sql.gz /root/uploads.tgz   # "Dump completed"
```
Copy from the laptop: `scp root@<hetzner>:/root/{vavinde.sql.gz,uploads.tgz} /tmp/`, then
`scp /tmp/{vavinde.sql.gz,uploads.tgz} fuzly:import/`.

## 4. Import and check (Mac mini, in ~/services/vavinde)
```bash
gunzip -c ~/import/vavinde.sql.gz | docker compose exec -T db sh -c 'mariadb -uroot -p"$MYSQL_ROOT_PASSWORD" "$MYSQL_DATABASE"'
docker compose exec -T wordpress sh -c 'tar xzf - -C /var/www/html/wp-content && chown -R www-data:www-data /var/www/html/wp-content/uploads' < ~/import/uploads.tgz
docker compose exec wordpress curl -sI -H 'Host: vavinde.ro' -H 'X-Forwarded-Proto: https' http://localhost/   # 200
docker compose exec wpcli wp site list
docker compose logs --tail 50 wordpress | grep -i 'fatal' || echo "no fatal errors"
```

## 5. Switch the route (Cloudflare)
1. Tunnel `homelab` → add routes `vavinde.ro` and `*.vavinde.ro` → `http://vavinde-wordpress:80`.
   If it complains that the DNS record exists, that is step 2.
2. DNS of vavinde.ro: **write down the current records** for `vavinde.ro`, `*` and any shop. Replace
   them with `CNAME` → `<tunnel-id>.cfargotunnel.com`, proxied. Leave MX and TXT alone.
3. Open the main site and a shop, log in, add a product to the cart, open the WhatsApp order.

**Way back:** put the old DNS records back. Orders made meanwhile stay on the Mac mini.

## 6. After
- Reboot the Mac mini: the site must come back alone.
- Backup job to the NAS + one restore. Until it works, there is no copy of new data.
- Delete the dumps (`~/import`, `/tmp`, `/root` on Hetzner); they hold customer data.
- After 1-2 weeks: close the VPS.
- WordPress keys out of git, WordPress + WooCommerce updates, email (Amazon SES).
