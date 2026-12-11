# 0.7 First throwaway VM with cloud-init

**Why:** The Kubernetes nodes in Phase 4 are VMs created by a script. If a VM can be destroyed and
rebuilt identically in one command, breaking things becomes cheap, and that is how I learn fastest.
**Concepts:** cloud-init (users, SSH keys, packages), infrastructure as code, disposable machines,
VM networking (NAT vs. bridged)
**Prerequisites:** 0.3, 0.5, read [ADR 002](../../../docs/decisions/002-vm-tool-for-k8s-nodes.md)
**Time box:** 45–60 min

## Requirements
- [x] ADR 002 decided
- [x] A cloud-init file in `infra/` creates a user with my **public** SSH key and installs the NFS client
- [x] One command creates the VM from that file
- [x] I SSH into the VM with my key
- [ ] The NFS share from 0.5 mounts inside the VM (moved to 4.10, where the nodes need it)
- [x] I can say which IP the VM has and whether other devices on the LAN can reach it
- [x] The VM is deleted and recreated, and it comes back identical

## Done when
Delete + recreate takes one command each, and in the new VM `df -h` shows the NFS share
after running the same mount command as before.

## Hints

<details><summary>Hint 1: direction</summary>

Start without cloud-init: launch a plain VM, look around, delete it. Then add cloud-init one piece at a
time (user first, then key, then packages) and recreate after each change.
</details>

<details><summary>Hint 2: concept / where to read</summary>

cloud-init docs, "users and groups" and "package update upgrade install" modules. The first line of the
file must be `#cloud-config`. Inside the VM, `cloud-init status --long` and `/var/log/cloud-init-output.log`
tell you what went wrong. The VM's IP is on a private network on the Mac: think about which IP the NAS
sees when the VM connects.
</details>

<details><summary>Hint 3: specific</summary>

Multipass: `multipass launch --name test --cloud-init infra/multipass/cloud-init.yaml`,
`multipass list`, `multipass delete --purge test`. Ubuntu package for NFS: `nfs-common`.
Public keys are fine in git; private keys never.
</details>

---

## My prediction (before)
- The VM gets an IP on a private network made by the Mac, not on the home LAN.
- When the VM talks to the NAS, the NAS sees the mini's IP: the mini is its gateway (NAT).

## What actually happened
- `multipass launch --name test`: Ubuntu 26.04, IP `192.168.252.x`, a NAT network on the mini.
- `uname -a`: the mini is `Darwin`; the VM and an OrbStack container are both Linux `aarch64`, but with
  different kernels. The VM has its own; containers share OrbStack's.
- Key `~/.ssh/id_vms` made on the mini (VMs are only reachable from there), public key in
  [`infra/multipass/cloud-init.yaml`](../../../infra/multipass/cloud-init.yaml).
- Recreate:
  `multipass delete --purge test`, then
  `multipass launch --name test --cloud-init .../infra/multipass/cloud-init.yaml`, then
  `ssh -i ~/.ssh/id_vms fuzly@$(multipass info test | awk '/IPv4/{print $2}')` logs in with no password.

## What broke and why
- Ran `sudo mkdir /mnt/...` on the mini instead of the VM: macOS asks for a password and its system
  volume is read-only. Check `hostname` first.
- The IP lookup with `multipass info --format csv | cut -d, -f3` picked the zone column; `awk '/IPv4/'`
  on the plain output is safer.
