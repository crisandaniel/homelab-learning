# 0.1 Mac mini as a headless server

**Why:** A server that sleeps, or stays off after a power cut, is not a server. Everything later
(remote access, VMs, services) assumes the machine is up.
**Concepts:** power management (`pmset`), FileVault vs. auto-login (security vs. availability),
things that start at boot vs. at login
**Prerequisites:** none
**Time box:** 30–45 min

## Requirements
- [x] The Mac mini never sleeps on its own (the display may sleep)
- [x] It starts by itself after a power failure
- [x] It has a short, clear hostname (e.g. `mini`)
- [x] I have decided on **FileVault** and **auto-login**, and written down the trade-off below
- [x] I have decided how macOS updates are handled (automatic install or manual)

## Done when
`pmset -g` shows that system sleep is disabled and that the machine restarts automatically after a
power failure, and `scutil --get LocalHostName` prints the chosen name.

## Hints

<details><summary>Hint 1: direction</summary>

Most of this is in System Settings → Energy. The terminal tool that shows (and changes) the same
settings is `pmset`. Read what `pmset -g` prints before changing anything.
</details>

<details><summary>Hint 2: the FileVault trade-off</summary>

With FileVault on, the disk stays locked after a reboot until someone types the password at the
boot screen. Until then nothing starts: no Tailscale, no SSH, no VMs. Auto-login is also disabled
while FileVault is on. Read about `fdesetup authrestart` (planned reboot that unlocks once) and
decide what matters more for this machine: data at rest encrypted, or coming back unattended.
</details>

<details><summary>Hint 3: specific</summary>

Look at the `sleep`, `disksleep`, `displaysleep` and `autorestart` keys in `man pmset`.
Hostname: System Settings → General → Sharing → Local hostname, or `scutil --set`.
</details>

---

## My prediction (before)
`autorestart` is off by default; `sleep` is on (to save power).

## What actually happened
- `pmset -g`: `autorestart 0`, `sleep 1` = sleep after 1 minute idle, not an on/off flag. It only
  stayed awake because of the open SSH session (`ttyskeepawake 1`, "sleep prevented by powerd").
- Fixed with `sudo pmset -a sleep 0 disksleep 0 autorestart 1` (`-a` = all power sources).
- Hostname: `ComputerName`, `LocalHostName` and `HostName` set to `fuzly` with `scutil --set`;
  reachable as `fuzly.local`.

## What broke and why
- Screen Sharing over Tailscale was very slow: the Mac mini was on Wi-Fi as well as Ethernet
  (73 ms ping on the LAN). After turning Wi-Fi off: fast, ~920/815 Mbps speed test.
- The Ethernet port is 10 GbE but links at 1 Gb (`ifconfig en0 | grep media`): the router port is
  1 Gb. Fine for now (internet is 1 Gbps); 10 Gb only matters for the NAS later.

## My FileVault / auto-login decision and why
- **FileVault off, auto-login on.** This machine must come back on its own after a power cut or a
  restart. With FileVault on, nothing starts (Tailscale, SSH, VMs) until someone types the password
  at the boot screen. The Tailscale app also needs a logged-in user, hence auto-login.
- Trade-off: the disk is not encrypted at rest. Acceptable for a server that stays at home.
- **macOS updates: fully automatic.** Low effort; if an update restarts the machine, autorestart +
  auto-login bring it back.
