# 0.5 NFS shares on the Synology

**Why:** Everything runs on the Mac mini's SSDs (ADR 004). The NAS holds the only copy outside the
Mac mini: the backups. Later, the same NFS setup is used once for Kubernetes volumes.
**Concepts:** NFS exports, NFS permissions by IP, UID/GID mapping, squash (root squash, all squash),
privileged vs. non-privileged ports
**Prerequisites:** 0.2, read [ADR 004](../../../docs/decisions/004-storage-layout.md) and
[ADR 005](../../../docs/decisions/005-nas-protocol.md)
**Time box:** 45–60 min

## Requirements
- [x] ADR 004 and ADR 005 decided
- [x] NFS is enabled on the Synology
- [x] A `backups` shared folder exists (the only NAS share ADR 004 needs)
- [x] NFS access is limited to the Mac mini's IP (`192.168.1.32`), not the whole network
- [x] A share mounts on the Mac mini and is writable
- [x] I can explain which user owns a file created over NFS, and why

## Done when
A file created over NFS from the Mac mini shows up in DSM File Station, and I wrote down which owner
DSM shows for it.

## Hints

<details><summary>Hint 1: direction</summary>

Two places on the Synology: turning on the NFS service, and the NFS permissions of each shared folder.
On the Mac you mount the share into an empty directory.
</details>

<details><summary>Hint 2: concept / where to read</summary>

NFS (with `sec=sys`) does not send a username, only a numeric UID. Compare `id -u` on the Mac with
what the NAS shows as owner. Read what each squash option does to that number. Synology's help for
"NFS permissions" explains every field.
</details>

<details><summary>Hint 3: specific</summary>

DSM: Control Panel → File Services → NFS; then Shared Folder → Edit → NFS Permissions.
macOS uses non-privileged ports by default, so either allow them on the share or mount with
`-o resvport`. Mount: `sudo mount -t nfs <nas-ip>:/volume1/<share> ~/nfs-test`. The exact export
path is shown at the bottom of the NFS permissions dialog.
</details>

---

## My prediction (before)

## What actually happened
- Share `fuzly-backups`, mounted on the mini (test only, gone after a reboot):
  `sudo mount -t nfs -o vers=3 192.168.1.209:/volume1/fuzly-backups ~/nfs-backups`
- A file created from the mini shows up in File Station with owner **admin**. `ls -ln` on the mini
  shows UID `1024` (admin on Synology) and group `_lpoperator`: the NAS sends GID 100 (`users` on
  Synology) and macOS prints its own name for GID 100. Numbers come from the NAS, names from the
  machine running `ls`.

## What broke and why
- `vers=4.1` → `RPC prog. not avail`: the macOS NFS client does not do 4.1. `vers=3` works.
- `Permission denied` with squash "No mapping": NFS sends only the UID (501), which is nobody on
  the NAS. Fixed with "Map all users to admin".
- Repeated `mount` commands stacked 4 mounts on the same folder (`mount | grep nfs`); `umount` once
  per mount.
