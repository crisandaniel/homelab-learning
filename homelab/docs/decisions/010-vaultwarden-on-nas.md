# 010 Self-hosted password manager: Vaultwarden on the NAS

**Status:** Accepted
**Date:** 2026-12-27
**Decided in task:** side quest (`services/vaultwarden`)
**Supersedes:** 008

## Context
I want to leave 1Password and self-host my passwords. Vaultwarden is a lightweight server that is
compatible with the Bitwarden API. It works with the official Bitwarden apps (browser, desktop,
phone, CLI) and keeps everything in SQLite plus a few files in one data folder.

This is not a lab experiment: it holds **every** password. Constraints:
- **HTTPS is mandatory.** The web vault and the apps refuse plain HTTP (except `localhost`).
- **Bootstrap problem** (already noted in 008): the vault will hold the credentials needed to fix
  the machine it runs on (DSM admin, router, Tailscale, FileVault key). If the NAS dies, I must
  still be able to get in.
- **Backups are mine.** No backup means one disk or RAID failure loses everything.
- 004: SQLite must not sit on NFS/SMB. A container on the NAS with a folder on the NAS's own disks
  is fine (same pattern as Home Assistant, 009).
- 006: private things go through Tailscale, public things through Cloudflare Tunnel.

## Options

### Where it runs

| Option | Pros | Cons |
|---|---|---|
| **A. Container on the NAS** (Container Manager project) | Always on; same pattern as HA; NAS is amd64, the image is multi-arch | NAS is a single point of failure → backups + offline copies |
| B. Container on the Mac mini | Main compute | Rejected in 008: it holds the Mac mini's own recovery keys; depends on macOS reboots |

### How devices reach it (the real decision)

| Option | Pros | Cons |
|---|---|---|
| **1. Tailscale only** (HTTPS cert from Tailscale for the `*.ts.net` name) | Not on the internet at all; no extra login layer needed | Every device needs the Tailscale client; a new phone without Tailscale can only use the cached vault |
| 2. Cloudflare Tunnel (public `vault.learn2.dev`) | Works from any device, no client | The vault login page is public: brute force, 0-days; Cloudflare terminates TLS (sees the traffic, which stays end-to-end encrypted by Bitwarden) |
| 3. Cloudflare Tunnel + Cloudflare Access in front | Public but gated by a second login | The Bitwarden apps cannot pass the Access login page (works for the web vault only); more moving parts |
| 4. DSM reverse proxy + Let's Encrypt, LAN only | No third party | Works only at home; certificate needs a DNS challenge for a private IP |

If public (option 2), the minimum hardening:
- Strong master password + 2FA on the account (security rests on these; data is end-to-end encrypted).
- Sign-ups off; `/admin` off, or gated by Cloudflare Access on that path only (Access on the whole
  domain breaks the Bitwarden apps).
- Cloudflare rate limiting on the login endpoint; optional country rule.
- Keep the image updated: an outdated public service is the main real risk.

### Backups

| Option | Pros | Cons |
|---|---|---|
| **Hyper Backup of the data folder to an off-site target** + a periodic **encrypted export** kept offline (USB) | Covers NAS loss and lets me read passwords with no server running | Two things to keep up |
| Snapshots on the NAS only | Easy | Does not survive losing the NAS |

**Leaning:** A + 1 + Hyper Backup with an encrypted export. A password vault does not need to be on
the internet: the Bitwarden apps keep an encrypted offline copy, so the phone still works away from
home even if Tailscale is off. The cases this makes harder (a borrowed computer) are rare.

Break-glass plan, whatever the choice: a printed **emergency sheet** (stored offline) with the
Bitwarden master password hint, the DSM admin login, the Tailscale account login and where the
offline export lives.

Open questions before deciding:
- Do you use the 1Password SSH agent (Touch ID for `ssh`)? The Bitwarden desktop app has its own
  SSH agent, which needs migrating too.
- Do you share vaults with family? Vaultwarden supports Organizations; that changes who needs
  access (Tailscale for them too?).
- Off-site backup target: another location, Synology C2, or a cloud bucket?

## Decision
- Vaultwarden in a container on the NAS (option A), as a Container Manager project.
- Public through the existing Cloudflare Tunnel at `vault.learn2.dev` (option 2): no VPN client
  needed on any device, same as Home Assistant.
- Image tag `latest` on purpose: no version bookkeeping; update = rebuild.

## Consequences
- No more 1Password subscription; my wife joins through an organization invite.
- The login page is on the internet: security rests on the master password + 2FA, sign-ups off,
  admin page off, built-in login rate limit per real IP (`IP_HEADER`). Cloudflare rule optional.
- `latest` does not update by itself: rebuild monthly, and I cannot easily pin back to an older version.
- Backups are mine. Until step 2 (automatic off-NAS backup + tested restore) is done, the encrypted
  export on NAS + USB is the only copy besides 1Password; cancel 1Password only after step 2.
- SSH keys still use the 1Password SSH agent: move them (Bitwarden agent or back on disk).
