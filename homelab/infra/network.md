# Home network

IPs are fine in git; passwords and keys are not.

## LAN

| What | Value |
|---|---|
| Subnet | `192.168.1.0/24` |
| Gateway (router) | `192.168.1.1` |
| DNS | `192.168.1.1` (router) |
| Fixed IPs | DHCP reservations in the router, by MAC address |

## Devices

| Device | Hostname | LAN IP | Tailscale | Notes |
|---|---|---|---|---|
| Mac mini | `fuzly` (`fuzly.local`) | `192.168.1.32` | `fuzlys-mac-mini`, `100.86.219.125` | Ethernet only (Wi-Fi off); 10 GbE port, links at 1 Gb |
| Synology NAS | | `192.168.1.209` | | |

## Tailscale DNS

With Tailscale on, macOS also uses `100.100.100.100` and `fd7a:115c:a1e0::53`: Tailscale's MagicDNS
resolver, which answers for machine names in the tailnet.
