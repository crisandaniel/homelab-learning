# 0.3 SSH with keys and Screen Sharing on the LAN

**Why:** SSH is how I will manage the Mac mini, every VM and every Kubernetes node. Key-only login is
the baseline for anything reachable over a network.
**Concepts:** public/private key pairs, `authorized_keys`, `~/.ssh/config`, sshd configuration,
password vs. key authentication
**Prerequisites:** 0.2
**Time box:** 45–60 min

## Requirements
- [x] Remote Login (SSH) and Screen Sharing are enabled on the Mac mini, only for my user
- [x] My laptop logs in with a key, using a short alias (`ssh fuzly`)
- [ ] **Password** login over SSH is disabled (decided: keep it, see below)
- [x] I did not lock myself out (keep one working session open while changing the SSH config)
- [x] Screen Sharing works from the laptop on the LAN

## Done when
`ssh mini` logs in without a password, and
`ssh -o PubkeyAuthentication=no mini` is refused with `Permission denied`.

## Hints

<details><summary>Hint 1: direction</summary>

Three separate steps: create a key pair on the laptop, put the **public** half on the Mac mini,
tell the SSH server to stop accepting passwords. Do them in that order and test after each.
</details>

<details><summary>Hint 2: concept / where to read</summary>

`man ssh-keygen`, `man ssh_config`, `man sshd_config`. Prefer an `ed25519` key. Look at how
`/etc/ssh/sshd_config` includes extra files from a `.d` directory: adding a small file there is
cleaner than editing the main config.
</details>

<details><summary>Hint 3: specific</summary>

`ssh-keygen -t ed25519`, then `ssh-copy-id`. In `~/.ssh/config` a `Host mini` block with
`HostName`, `User` and `IdentityFile`. On the server: `PasswordAuthentication no` and
`KbdInteractiveAuthentication no`. Toggling Remote Login off and on in System Settings restarts sshd.
</details>

---

## My prediction (before)

## What actually happened
- Key pair on the laptop: `ssh-keygen -t ed25519 -f ~/.ssh/id_homelab -C "laptop->homelab"` (no
  passphrase). Public half copied with `ssh-copy-id -i ~/.ssh/id_homelab.pub fuzly@fuzly.local`, which
  appends it to `~/.ssh/authorized_keys` on the mini.
- `~/.ssh/config` on the laptop:
  ```
  Host fuzly
      HostName fuzly.local
      User fuzly
      IdentityFile ~/.ssh/id_homelab
      IdentitiesOnly yes
  ```
- Screen Sharing works over the LAN (`vnc://fuzly.local`) and Tailscale.
- **Decision: password login over SSH stays on.** Access is only from the LAN and the tailnet, and a
  password is a fallback from a device without my key. To turn it off later:
  `PasswordAuthentication no` + `KbdInteractiveAuthentication no` in
  `/etc/ssh/sshd_config.d/010-no-password.conf` (before macOS's `100-macos.conf`: sshd keeps the first
  value), then restart Remote Login.

## What broke and why
- Ran `ssh -i ~/.ssh/id_homelab fuzly@fuzly.local` on the mini itself: `fuzly.local` resolved to `::1`
  (itself) and the key was not there. Key commands run on the laptop.
- `ssh fuzly@fuzly.local` still asked for a password: without `-i` or an `IdentityFile`, ssh only tries
  the default key names. Fixed with the `Host fuzly` block.
