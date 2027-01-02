# vavinde.ro

WordPress multisite with WooCommerce, live on the Mac mini since 2026-12-30.

Everything about it is in the site repo (`crisandaniel/vavindero`): Compose file, `.env` example,
deploy, troubleshooting, to-do list and how it was moved from Hetzner. Start with its `README.md`.

On fuzly: `~/services/vavinde` is production (Compose file, backup script, `.env`) and runs ready-made images;
`~/dev/vavinde` is only for development.
Public access goes through the shared tunnel: [cloudflared-homelab](../cloudflared-homelab/README.md).
