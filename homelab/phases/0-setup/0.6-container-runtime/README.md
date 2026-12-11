# 0.6 Container runtime on macOS

**Why:** Phases 1–3 and the permanent home lab services run here. Knowing that Docker on a Mac is
really "Docker inside a Linux VM" explains a lot of later surprises (file sharing speed, networking,
architecture).
**Concepts:** Docker client vs. daemon, Docker contexts, the hidden Linux VM, arm64 vs. amd64
**Prerequisites:** 0.1, read [ADR 001](../../../docs/decisions/001-container-runtime-macos.md)
**Time box:** 30–45 min

## Requirements
- [x] ADR 001 decided
- [x] The runtime is installed and starts by itself when the Mac mini starts
- [x] `docker run hello-world` works
- [x] I can say which OS and CPU architecture the Docker daemon runs on, and why it is not macOS

## Done when
`docker info --format '{{.OSType}}/{{.Architecture}}'` prints a Linux OS with an arm64 architecture,
and I can explain in one sentence why it says Linux on a Mac.

## Hints

<details><summary>Hint 1: direction</summary>

Before running it, predict what `docker info` will say about the OS. Then read the full output of
`docker info` and `docker context ls`: who is the client, who is the server, where does the server live?
</details>

<details><summary>Hint 2: concept / where to read</summary>

Read the hello-world output carefully: it describes the client → daemon → image → container flow
step by step. Note the architecture name used by Linux for Apple Silicon (`aarch64` / `arm64`).
</details>

<details><summary>Hint 3: specific</summary>

Start-at-login is in the runtime's settings. Try
`docker run --rm alpine uname -a` and compare with `uname -a` on the Mac itself.
</details>

---

## My prediction (before)
The M4 is ARM, so Docker runs on "unix arm".

## What actually happened
- `docker info --format '{{.OSType}}/{{.Architecture}}'` → `linux/aarch64`. Linux, not macOS:
  containers need Linux kernel features (namespaces, cgroups), so OrbStack runs a small Linux VM
  and the daemon lives there. The `docker` command on the Mac is only the client.
  `aarch64` is Linux's name for arm64.
- `docker run --rm hello-world` pulled the `arm64v8` variant of the image.

## What broke and why
- `docker: command not found` right after `brew install`: the CLI is added to the PATH only after
  OrbStack is opened once, and in a new shell.
