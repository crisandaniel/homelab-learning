# Journal

Both tracks, newest entry on top. Short is fine: date, track, task, what happened, where I got stuck.

<!--
## YYYY-MM-DD · [dev|homelab] <task id>
- Did:
- Stuck on:
- Next:
-->

## 2026-12-27 · [homelab] vaultwarden
- Did: Vaultwarden on the NAS behind Cloudflare Tunnel (`vault.learn2.dev`), 1Password imported,
  apps on phone + Chrome, 2FA, sign-ups off, encrypted export on NAS + USB. ADR 010 accepted.
- Broke: missing `vw-data` folder; 502 because the route used the LAN IP while the port was bound
  to 127.0.0.1.
- Next: step 2 (automatic backup + restore test), wife's account, SSH keys off the 1Password agent,
  then cancel 1Password.

## 2026-12-11 · [homelab] 0.3 SSH keys
- Did: key login from the laptop (`ssh fuzly`), Screen Sharing on LAN + Tailscale.
- Decided: keep SSH password login on (LAN/tailnet only; fallback without the key).

## 2026-12-11 · [homelab] 0.9 phase 0 done
- Did: ADRs 001, 002, 004, 005, 006 accepted; 003 and 007 stay Proposed until Phase 4.
- Left from Phase 0: NFS automount + backup job.

## 2026-12-11 · [homelab] 0.8 reboot test
- Did: reboot; Tailscale, SSH, OrbStack (after a one-time Gatekeeper prompt), Multipass VM and
  `HomeLabSSD` came back.
- Learned: a hand `mount` of NFS is gone after reboot, and the folder silently becomes local.
- Open: NFS automount (autofs) together with the backup job; check the OrbStack prompt next reboot.

## 2026-12-11 · [homelab] 0.7 first VM
- Did: Multipass VM with cloud-init (user, `id_vms` key from the mini, nfs-common); delete +
  recreate works. ADR 002 accepted. Multipass + OrbStack added to dotfiles (tag `server`).
- Moved: NFS mount from a VM → 4.10.
- Next: 0.8 reboot test.

## 2026-12-11 · [homelab] 0.5 NFS backups share
- Did: storage decision (ADR 004): everything on the mini's SSDs, NAS only for backups. NFS share
  `fuzly-backups` mounted on the mini; ADR 005 accepted.
- Stuck on: `vers=4.1` not supported by macOS; `Permission denied` until squash = map all to admin.
- Next: permanent mount + backup job (later), 0.7 first VM, 0.8 reboot test.

## 2026-12-11 · [homelab] 0.2 fixed addresses
- Did: DHCP reservations in the router: mini `192.168.1.32`, NAS `192.168.1.209`; `homelab/infra/network.md`.

## 2026-12-11 · [homelab] 0.6 container runtime
- Did: OrbStack on the Mac mini (Docker only, starts at login), `hello-world` works, ADR 001 accepted.
- Learned: Docker on a Mac = Linux VM (`linux/aarch64`); the Mac only runs the client.

## 2026-12-11 · [homelab] 0.4 remote access
- Did: Tailscale on the Mac mini, SSH + Screen Sharing over the tailnet; ADR 006 consequences.
- Key expiry disabled for the mini. Open: DSM from outside not checked.
- 0.3 half done: key login works, password login still on.

## 2026-12-11 · [homelab] 0.1 headless server
- Did: Mac mini set up as a server: no sleep, autorestart, hostname `fuzly`, FileVault off +
  auto-login, automatic updates, Tailscale, Screen Sharing; on Ethernet, Wi-Fi off.
- Stuck on: slow Screen Sharing, caused by Wi-Fi.
- Next: 0.2 fixed addresses (DHCP reservation). External 2 TB SSD `HomeLabSSD` attached.

## 2026-11-19 · [dev] 1.3 objects
- need to change approach and fasten the process
- TBD: 
  - use AI more for interaction rather than writing tests and then verifying by AI
  - consider done a topic if I understand the concept and answered AI's questions

## 2026-11-09 · [dev] 1.2 functions
- done with functions
- things moved a bit faster with the new approach

## 2026-11-08 · [dev] 1.1.3 falsy-truthy

- things are going slow and not appealing; feels like no progress
- changed approach using NotebookLM to generate summary or a chapter from js.info
- summary includes corner cases, interview questions
- also AI generates anki cards from now on based on the summary
- spec 1.1.4 done

## 2026-11-03 · [dev] 1.1.2 type conversions

- Completed 1.1.1 during a couple of days 
- Still didn't have a daily routine (the task seemed boring)
- Switched to neovim and tmux for less noise. 
 

## 2026-10-27 · [dev] 1.1 types

- Completed 1.1.1 types after some iterations
- Lessons learned:
  - take the smallest item and mark it complete instead of an entire story
  - consistency is key
- Next: type conversions

## 2026-10-08 · [dev] track added

- Did: added the dev track (JS → TS → React → Node → Next), moved the homelab files into `homelab/`,
  split the agent prompt into a shared root file and one per track.
- Stuck on: nothing yet.
- Next: dev 0.1 (Docker minimum for dev).

## 2026-10-06 · [homelab] project start

- Did: planned the phases, created the repo, wrote the agent prompt and the setup ADRs.
- Stuck on: nothing yet. The Mac mini is ordered.
- Next: 0.1 when the Mac mini arrives.
