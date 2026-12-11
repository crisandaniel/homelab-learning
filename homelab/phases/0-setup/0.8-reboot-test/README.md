# 0.8 Reboot test

**Why:** Unattended reboots happen: power cuts, macOS updates. A lab that needs someone at the desk
after each one stops being used.
**Concepts:** boot order, services at boot vs. at login, "it worked once" vs. "it works after restart"
**Prerequisites:** 0.1–0.7
**Time box:** 30–45 min

## Requirements
- [x] Before rebooting: a written list of what must come back (VPN, SSH, container runtime, VM tool,
      the test VM if it should autostart) and my **prediction** for each
- [ ] The reboot is triggered remotely, from outside the home, over the VPN (done from home)
- [x] Each item on the list is checked after the reboot, and differences from the prediction are explained
- [ ] Anything that did not come back is fixed and the test repeated (OrbStack prompt: recheck next reboot)

## Done when
From outside the home: `sudo reboot` on the Mac mini, and within five minutes `ssh mini` works,
`docker ps` works and the NFS share mounts, without touching the machine.

## Hints

<details><summary>Hint 1: direction</summary>

Sort the list into two groups: what starts when the machine boots, and what starts when a user logs in.
Your FileVault and auto-login decisions from 0.1 decide whether the second group ever starts.
</details>

<details><summary>Hint 2: concept / where to read</summary>

On macOS, things that start at boot are LaunchDaemons (`/Library/LaunchDaemons`), things that start at
login are LaunchAgents and Login Items. `launchctl list` shows what is loaded for the current user.
</details>

<details><summary>Hint 3: specific</summary>

If FileVault is on, a planned remote reboot needs `sudo fdesetup authrestart`.
Check the VM tool's documentation on whether instances restart after the host reboots.
</details>

---

## My prediction (before)

## What actually happened

| Item | After the reboot |
|---|---|
| Tailscale | Connected (admin console). It looked disconnected at first, but was fine. |
| SSH | Works. |
| OrbStack | Started, but macOS asked "downloaded from the internet, open?" (Gatekeeper). After Open, `docker run --rm hello-world` works. |
| Multipass | VM `test` is Running again by itself. |
| `HomeLabSSD` | Mounted at `/Volumes/HomeLabSSD`: macOS mounts attached disks by itself. |
| NFS share | **Not mounted**: a `mount` by hand does not survive a reboot. |

## What broke and why
- NFS: after the reboot `~/nfs-backups` was a plain local folder, so `test.txt` was written to the
  mini's disk, not the NAS. A backup job would do the same and look fine. Fix later, together with
  the backup job: autofs (`/etc/auto_master` + `/etc/auto_nfs`), and the job checks the share is
  mounted before writing.
- OrbStack Gatekeeper prompt: should appear only once after Open. If it comes back on the next
  reboot: `xattr -dr com.apple.quarantine /Applications/OrbStack.app`.
