# Vaultwarden on the NAS (compose)

**Why:** Your passwords move from a paid service to your own hardware. A password manager that loses
data, or that you cannot reach when the NAS breaks, is worse than none: here, backups and recovery
are part of the job, not an extra.
**Concepts:** HTTPS and secure contexts, secrets in env vars (hashed admin token), SQLite backups
done safely, restore testing, single point of failure, migration without a gap
**Prerequisites:** ADR 010 Accepted (decide how devices reach it first)
**Time box:** 3 steps of 30–60 min each, one per session

## Step 1: running, reachable over HTTPS

### Requirements
- [x] A `compose.yaml` in this folder, written by you, with Vaultwarden from its official image
- [x] ~~The image tag is a **specific version**~~ kept `latest` on purpose; update = monthly rebuild (ADR 010)
- [x] All data lives in a folder on the NAS disks and survives deleting the container
- [x] Nobody can create an account except you: public sign-ups are off once your user exists
- [x] The admin page is either off, or protected by a token stored **hashed** (never the plain value
      in the compose file or in git)
- [x] Reachable over HTTPS the way ADR 010 decided, with a valid certificate (no browser warning)
- [x] No secret values in git (none needed yet: admin page off): use `.env` on the NAS + `.env.example` here
- [x] If public (Cloudflare Tunnel): 2FA on your account, `/admin` not reachable from the internet
      without an extra login, and a rate limit on login attempts
      (Vaultwarden's built-in login limit, per real IP via `IP_HEADER`; a Cloudflare rule is optional)

### Done when
1. The web vault opens over HTTPS from your phone (outside the home Wi-Fi) and you log in.
2. Opening the sign-up page with a different email fails.

## Step 2: backup and a tested restore

### Requirements
- [ ] The data folder is backed up automatically to a target that is **not** this NAS
- [ ] The SQLite database is backed up in a consistent way (not a copy taken mid-write)
- [x] An encrypted export of the vault is stored offline (NAS + USB, 2026-12-27)
- [ ] The emergency sheet from ADR 010 exists, on paper

### Done when
1. You restore the backup into a **second, throwaway** Vaultwarden container (different port and
   folder), log in, and see your items. Then delete that container.

## Step 3: migrate from 1Password

### Requirements
- [x] All items imported, including TOTP codes, attachments and passkeys you rely on
- [x] Bitwarden apps set up on every device; browser autofill works
- [x] References to 1Password in this repo updated (root `AGENTS.md`, HA README, ADR 008 → Superseded)
- [ ] The 1Password subscription stays active until you have used only Bitwarden for 2 weeks

### Done when
1. Item count in Bitwarden matches 1Password (minus what you chose to drop), and you log in to
   three real sites from the phone using only Bitwarden.

## Hints
<!-- Open one at a time, only after 20 minutes stuck. -->

<details><summary>Hint 1: direction</summary>

The Vaultwarden wiki on GitHub is the reference: look for the pages on Docker, HTTPS, the admin
page, disabling registration and backups. Compare with your HA compose file: what is the same, what
is different? (Does Vaultwarden need host networking?)

</details>

<details><summary>Hint 2: concept / where to read</summary>

- Why HTTPS: browsers expose the Web Crypto API only in a *secure context*; without it, the vault
  cannot encrypt or decrypt in the browser.
- Tailscale HTTPS: the Tailscale docs on "HTTPS certificates" and `tailscale serve`; check that it
  works with the Synology package.
- Admin token: the wiki page "Enabling admin page" explains the Argon2 hash.
- SQLite backup: why copying the `.sqlite3` file while the app writes can produce a broken copy;
  look for SQLite's online backup and what the wiki suggests.
- Import: the Bitwarden help pages on importing from 1Password (`.1pux` export).

</details>

<details><summary>Hint 3: specific</summary>

- Image: `vaultwarden/server:<version>`; data is in `/data` inside the container; the app listens on
  port 80 inside.
- Env vars to look up: `DOMAIN`, `SIGNUPS_ALLOWED`, `ADMIN_TOKEN`.
- Hash a token: `docker run --rm -it vaultwarden/server:<version> /vaultwarden hash`.
  In a compose file, every `$` in the hash must be written as `$$`. Why?
- Backup what is in `/data`: the database, `attachments/`, `sends/`, `rsa_key*`, `config.json`.
- Synology: Hyper Backup task for `docker/vaultwarden`, plus a scheduled task that makes a
  consistent DB copy before it runs.

</details>

---

## What broke
- **Bind mount failed: `vw-data` does not exist.** Synology Container Manager does not create
  missing host folders (plain Docker does). Create `docker/vaultwarden/vw-data` in File Station first.
- **502 Bad Gateway on Create account.** The tunnel route pointed at `http://192.168.1.209:8222`,
  but the port is published on `127.0.0.1` only. `cloudflared` runs with `network_mode: host`, so
  its `localhost` is the NAS: the route must be `http://localhost:8222`.
- **Chrome:** the 1Password extension is force-installed by company policy and cannot be disabled;
  turned off its autofill menu instead. Cmd+\ could not be assigned to Bitwarden; another shortcut is used.
- **Import:** 1Password vaults land in one flat "My vault"; organise with folders (personal) and an
  organization collection (shared with my wife).
