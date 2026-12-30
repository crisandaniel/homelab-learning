# vavinde.ro

WordPress multisite with WooCommerce, live on the Mac mini (`fuzly`) since 2026-12-30.
Shops are subdomains: `<shop>.vavinde.ro`. Orders are WhatsApp messages.

```
visitor → Cloudflare (HTTPS) → tunnel "homelab" → vavinde-wordpress:80 → db
```

| What | Where on fuzly |
|---|---|
| This `compose.yaml` + `.env` | `~/services/vavinde` |
| Site code (repo `vavindero`) | `~/dev/vavinde`, only `git pull`, never edit there |
| Database | Docker volume `vavinde_db_data` |
| Uploaded images | Docker volume `vavinde_wp_uploads` |
| Tunnel | `~/services/cloudflared-homelab` |
| Passwords | `.env` (not in git) |

## Daily use
```bash
cd ~/services/vavinde
docker compose ps                              # all Up, db healthy
docker compose logs --tail 50 wordpress
docker compose restart wordpress
docker compose exec wpcli wp site list
docker compose exec wpcli wp plugin list --url=<shop>.vavinde.ro
```

## Deploy new code
```bash
cd ~/dev/vavinde && git pull
cd ~/services/vavinde && docker compose up -d --build -V
```
`-V` matters: without it Compose can keep the old code. It does not touch the database or the images.

Plugins and updates installed from the WordPress admin live only in the container and are lost at the
next deploy. Put them in the repo.

## Change the Compose file
Edit it here in git, copy it to fuzly, then `docker compose up -d`:
`scp compose.yaml fuzly:services/vavinde/`

## If the site is down
1. `docker compose ps` here: is everything Up?
2. `docker compose ps` in `~/services/cloudflared-homelab`; is the tunnel **Healthy** in Cloudflare?
3. `docker compose logs --tail 100 wordpress`

After a power cut everything starts alone: Mac mini → auto-login → OrbStack → containers.

## Never
- `docker compose down -v`: `-v` **deletes the database and the images**. Without `-v` it is safe.
- New passwords in `.env` after the first start: the database keeps the old ones.

## To do
- [ ] Backup to the NAS and one restore test (**nothing is backed up yet**)
- [ ] Reboot test
- [ ] New WordPress keys, read from `.env`; new admin passwords
- [ ] Merge `homelab` into `main` in the site repo, automatic deploy
- [ ] WordPress and WooCommerce updates; email
- [ ] Close the Hetzner server (way back: `MIGRATION.md`)
