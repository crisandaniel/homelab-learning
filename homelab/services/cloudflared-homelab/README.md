# Cloudflare tunnel "homelab"

Brings the public services of the Mac mini online without open router ports. The NAS has its own
tunnel (Home Assistant, Vaultwarden), so each machine works without the other.

On fuzly: `~/services/cloudflared-homelab`, token in `.env` (not in git).

```bash
docker network create tunnel      # once
docker compose up -d
docker compose logs --tail 20     # "Registered tunnel connection"
```

## Add a public service
1. In its `compose.yaml`: join the external network `tunnel` with a clear alias. No `ports:`.
   Databases stay off this network.
2. Cloudflare → Networking → Tunnels → `homelab` → Routes → Add: hostname → `http://<alias>:<port>`.
   An old DNS record with the same name has to be removed first.

| Hostname | Service |
|---|---|
| `vavinde.ro`, `*.vavinde.ro` | `http://vavinde-wordpress:80` |
