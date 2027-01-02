# VPC networking basics

Each concept: **what**, **when** (typical scenario), **other ways in AWS**.

## The big picture

```
Region
└─ VPC 10.0.0.0/16 ─────────────────────────── IGW ⇄ internet
   ├─ AZ a
   │   ├─ Public subnet 10.0.1.0/24   route: 0.0.0.0/0 → IGW
   │   │    ├─ ALB / bastion (public IP or EIP)
   │   │    └─ NAT GW (with an EIP)
   │   └─ Private subnet 10.0.11.0/24 route: 0.0.0.0/0 → NAT GW
   │        └─ EC2 app, RDS (private IPs only)
   └─ AZ b  (same layout, for high availability)
```

- Public vs private subnet = only the route table: public has a route to the IGW.

---

## VPC: Virtual Private Cloud

**What:**
- Your isolated private network in one region, with a CIDR you choose (`10.0.0.0/16`).

**When:**
- Web + DB, DB must not be reachable from the internet → VPC with public + private subnets.
- Dev and prod must not affect each other → one VPC each (better: one account each).

**Typical setup:**

```mermaid
flowchart LR
    subgraph PROD["VPC prod 10.0.0.0/16"]
        W1["web"] --> D1["db"]
    end
    subgraph DEV["VPC dev 10.1.0.0/16"]
        W2["web"] --> D2["db"]
    end
    PROD x--x|"no path between them<br/>unless you add peering / TGW"| DEV
```

**Other ways in AWS:**
- **Default VPC:** ready-made, public subnets only; for quick tests.
- **VPC sharing (RAM):** one account owns the VPC, others use its subnets.
- **Peering / Transit Gateway:** connect VPCs (few / many); CIDRs must not overlap.

## Subnet: sub-network

**What:**
- A slice of the VPC's CIDR that lives in exactly **one AZ**.

**When:**
- App must survive losing an AZ → one public + one private subnet in each of 2+ AZs.

**Typical setup:**

```mermaid
flowchart TB
    subgraph VPC["VPC 10.0.0.0/16"]
        subgraph A["AZ a"]
            PA["public 10.0.1.0/24<br/>ALB node"]
            RA["private 10.0.11.0/24<br/>app a"]
        end
        subgraph B["AZ b"]
            PB["public 10.0.2.0/24<br/>ALB node"]
            RB["private 10.0.12.0/24<br/>app b"]
        end
    end
    PA --> RA
    PB --> RB
```

**Other ways in AWS:**
- None: it is the unit for placing resources. To isolate inside a subnet, use security groups.

## IGW: Internet Gateway

**What:**
- The VPC's two-way door to the internet; one per VPC, free.
- No IP of its own: translates 1:1 each resource's private IP ⇄ its public IP.

**When:**
- Web server must be reachable from the internet → IGW + route `0.0.0.0/0 → IGW` + public IP/EIP (all three).

**Typical setup:**

```mermaid
flowchart LR
    NET["internet"] <--> IGW["IGW<br/>(no IP of its own)"]
    subgraph PUB["public subnet · RT: 0.0.0.0/0 → IGW"]
        EC2["EC2 web<br/>private 10.0.1.10<br/>public 3.75.10.20"]
    end
    IGW <-->|"3.75.10.20 ⇄ 10.0.1.10"| EC2
```

**Other ways in AWS:**
- **Egress-only IGW:** IPv6, outbound only.
- **VPC endpoints:** reach S3, DynamoDB etc. without the internet.
- **SSM Session Manager:** shell on instances with no public IP or open SSH.

## Route table

**What:**
- Rules "destination X → target Y"; one per subnet (else the main one); most specific match wins.
- Always has `local` for the VPC CIDR, so all subnets reach each other.

**When:**
- Public subnet → `0.0.0.0/0 → IGW`.
- Private subnet needs outbound internet → `0.0.0.0/0 → NAT GW`.
- Peered VPC → `10.1.0.0/16 → pcx-…`.

**Typical setup:**

```mermaid
flowchart LR
    subgraph PUB["public subnet"]
        E1["EC2 10.0.1.10"]
    end
    subgraph PRIV["private subnet"]
        E2["EC2 10.0.11.5"]
    end
    E1 --> RTP["RT public<br/>10.0.0.0/16 → local<br/>0.0.0.0/0 → IGW"]
    E2 --> RTV["RT private<br/>10.0.0.0/16 → local<br/>0.0.0.0/0 → NAT GW"]
    RTP -->|"to 8.8.8.8"| IGW["IGW"]
    RTP -->|"to 10.0.11.5 (more specific wins)"| E2
    RTV -->|"to 8.8.8.8"| NAT["NAT GW"]
```

**Other ways in AWS:**
- **Transit Gateway route tables:** central routing for many VPCs + on-prem.
- **Gateway route table:** sends incoming IGW traffic through a firewall first.

## NAT GW: Network Address Translation Gateway

**What:**
- Lets private subnets go **out** to the internet; nothing can come **in**.
- Sits in a public subnet with an EIP; all private IPs leave as that EIP. Paid (hour + GB).

**When:**
- Private app must call an external API or `apt update` → NAT GW + private route `0.0.0.0/0 → NAT`.
- High availability → one NAT GW per AZ (it lives in one AZ).

**Typical setup:**

```mermaid
flowchart LR
    subgraph PRIV["private subnet · RT: 0.0.0.0/0 → NAT"]
        APP["EC2 app<br/>10.0.11.5"]
    end
    subgraph PUB["public subnet · RT: 0.0.0.0/0 → IGW"]
        NAT["NAT GW<br/>EIP 18.10.0.7"]
    end
    APP -->|"src 10.0.11.5"| NAT -->|"src 18.10.0.7"| IGW["IGW"] --> NET["api.partner.com"]
    NET x-.-x|"cannot start a connection in"| APP
```

**Other ways in AWS:**
- **NAT instance:** EC2 you manage; cheaper, more work.
- **VPC endpoints:** for AWS services only; S3/DynamoDB gateway endpoint is free.
- **Egress-only IGW:** for IPv6.

## ENI: Elastic Network Interface

**What:**
- A virtual network card; secondary ENIs can move between instances in the same AZ.

**When:**
- License tied to IP/MAC + failover → move the secondary ENI to the standby instance.
- Instance in two subnets (app + management) → two ENIs.

**Typical setup:**

```mermaid
flowchart LR
    ENI["secondary ENI<br/>10.0.1.50 · MAC 0a:1b:..<br/>(license is tied to it)"]
    MAIN["EC2 main (failed)"]
    STBY["EC2 standby<br/>same AZ"]
    ENI -. "1. detach" .-> MAIN
    ENI == "2. attach: same IP + MAC" ==> STBY
```

**Other ways in AWS:**
- Move an **EIP** or a **secondary private IP** instead.
- Better: **load balancer** or **Route 53 failover**, so nothing depends on one IP.

## Elastic IP (EIP)

**What:**
- A static public IPv4 owned by your account; survives stop/start. Paid per hour.

**When:**
- Partner allowlists your IP → EIP on the instance or on the NAT GW (fixed outbound IP).

**Typical setup:**

```mermaid
flowchart LR
    P["partner firewall<br/>allows only 52.1.2.3"] -->|"52.1.2.3"| EIP["EIP 52.1.2.3"]
    EIP --> EC2["EC2<br/>stop / start / replace:<br/>the EIP stays"]
```

**Other ways in AWS:**
- **Load balancer + DNS name:** the usual way; clients use a name, not an IP.
- **NLB with EIPs:** fixed IPs in front of many instances.
- **Global Accelerator:** 2 static anycast IPs, global.

## NACL: Network Access Control List

**What:**
- A stateless firewall at the **subnet** level: allow + deny, numbered rules, first match wins.
- Stateless = replies need their own rule (ephemeral ports `1024-65535`).

**When:**
- Block an IP range for a whole subnet → low-numbered `deny` rule (SGs cannot deny).
- Otherwise leave it at default (allow all) and filter with SGs.

**Typical setup:**

```mermaid
flowchart LR
    BAD["attacker 203.0.113.0/24"] -->|"rule 90: DENY"| NACL
    OK["everyone else"] -->|"rule 100: ALLOW 443"| NACL
    NACL["NACL on public subnet<br/>first match wins"] --> SUB["public subnet<br/>(ALB)"]
```

**Other ways in AWS:**
- **AWS WAF:** block IPs, countries, HTTP patterns on ALB/CloudFront/API Gateway.
- **Network Firewall:** managed stateful firewall for the whole VPC.

## SG: Security Group

**What:**
- A stateful firewall on each **ENI**: allow rules only; source can be another SG.

**When:**
- Each tier talks only to the next → chain SGs: `alb-sg` ← 443 from anywhere, `app-sg` ← 8080 from `alb-sg`, `db-sg` ← 5432 from `app-sg`.

**Typical setup:**

```mermaid
flowchart LR
    NET["internet"] -->|"443"| ALB["ALB<br/>alb-sg: in 443 from 0.0.0.0/0"]
    ALB -->|"8080"| APP["EC2 app<br/>app-sg: in 8080 from alb-sg"]
    APP -->|"5432"| DB["RDS<br/>db-sg: in 5432 from app-sg"]
    NET x-.-x|"blocked: source is not app-sg"| DB
```

**Other ways in AWS:**
- **NACL:** per subnet, can deny.
- **PrivateLink:** expose one service to another VPC without opening the network.

### NACL vs SG

|               | NACL                         | Security group           |
|---------------|------------------------------|--------------------------|
| Level         | subnet                       | ENI                      |
| State         | stateless                    | stateful                 |
| Rules         | allow + deny, first match    | allow only, all checked  |
| Source        | CIDR                         | CIDR or SG               |

## ELB: Elastic Load Balancing

**What:**
- Spreads traffic over healthy targets in several AZs; use its DNS name, never its IPs.
- Listener (port + cert) → rules → target group (+ health check); usually fed by an Auto Scaling group.

| Type     | Layer   | Use it for                                       |
|----------|---------|--------------------------------------------------|
| **ALB**  | 7 HTTP  | websites, APIs, routing by path/host             |
| **NLB**  | 4 TCP/UDP | non-HTTP, extreme throughput, fixed IPs        |
| **GWLB** | 3 IP    | traffic through third-party firewalls            |
| CLB      | legacy  | do not use                                       |

**Typical setup:**

```mermaid
flowchart LR
    USERS["users"] -->|"https://example.com"| L["ALB listener HTTPS:443<br/>(ACM certificate)"]
    L -->|"rule: /api/*"| TGA["target group api<br/>health: GET /health"]
    L -->|"default rule"| TGW["target group web"]
    TGA --> A1["api a (AZ a)"]
    TGA --> A2["api b (AZ b)"]
    TGW --> W1["web a (AZ a)"]
    TGW --> W2["web b (AZ b) ✗ unhealthy<br/>gets no traffic"]
```

**When:**
- Web app in 2 AZs, HTTPS, no downtime → internet-facing ALB in public subnets, instances in private.
- Clients allowlist IPs or traffic is TCP/UDP → NLB with an EIP per AZ.
- Frontend → backend inside the VPC → internal ALB.

**Other ways in AWS:**
- **Route 53 routing policies:** DNS-level balancing/failover; slower to react (DNS cache).
- **CloudFront:** CDN; usually in front of an ALB, not instead of it.
- **API Gateway:** APIs with Lambda, auth, throttling.
- **Global Accelerator:** static IPs, routes to the nearest healthy region.

---

## High-availability web app: the full picture

```mermaid
flowchart TD
    USER["Users on the internet"] --> IGW
    IGW["IGW · VPC level<br/>1:1 public ⇄ private IP<br/>no IP of its own"]

    subgraph VPC["VPC 10.0.0.0/16"]
        direction TB
        subgraph PUB["Public subnets a + b"]
            PUBR["NACL pub-nacl<br/>RT public:<br/>10.0.0.0/16 → local<br/>0.0.0.0/0 → IGW"]:::rules
            ALB["ALB, one node per AZ<br/>SG alb-sg:<br/>in 443 from 0.0.0.0/0"]
            NATA["NAT GW a + EIP"]
            NATB["NAT GW b + EIP"]
        end
        subgraph APP["Private app subnets a + b"]
            APPR["NACL app-nacl<br/>RT app-a: 0.0.0.0/0 → NAT a<br/>RT app-b: 0.0.0.0/0 → NAT b"]:::rules
            EC2A["EC2 app a, ENI<br/>SG app-sg:<br/>in 8080 from alb-sg"]
            EC2B["EC2 app b, ENI<br/>SG app-sg"]
        end
        subgraph DB["Private DB subnets a + b"]
            DBR["NACL db-nacl<br/>RT db: local only<br/>no internet"]:::rules
            RDSA["RDS primary, AZ a<br/>SG db-sg:<br/>in 5432 from app-sg"]
            RDSB["RDS standby, AZ b"]
        end
    end

    IGW --> ALB
    ALB --> EC2A
    ALB --> EC2B
    EC2A --> RDSA
    EC2B --> RDSA
    RDSA -. sync copy .-> RDSB
    EC2A -. out only .-> NATA
    EC2B -. out only .-> NATB
    NATA -.-> IGW
    NATB -.-> IGW

    classDef rules fill:#F1EFE8,stroke:#888780,color:#2C2C2A,stroke-dasharray:4 3
```

- Grey dashed boxes = tier rules (NACL + route tables), applied per subnet.
- Two AZs per tier → AZ a dies, ALB uses app b, RDS promotes the standby.
- One NAT GW + one private RT per AZ → losing AZ a does not cut AZ b's outbound.
- One public RT is enough → the IGW is not tied to an AZ.
- DB RT has no `0.0.0.0/0` → the DB cannot reach the internet.

### What each layer does with the traffic

| Layer          | Applies at      | Incoming                                | Outgoing                              |
|----------------|-----------------|-----------------------------------------|---------------------------------------|
| IGW            | VPC             | public IP → private IP                  | private IP → public IP (none = drop)  |
| Route table    | subnet          | does not filter                         | picks the next hop                    |
| NACL           | subnet boundary | rules in order, allow/deny              | checked again; replies need a rule    |
| Security group | ENI             | only what rules allow                   | all; replies always pass              |
| NAT GW         | AZ              | only replies                            | private IPs → its EIP                 |
| EIP            | ENI / NAT GW    | fixed address clients reach             | fixed source IP                       |

### One request, step by step

**A user opens the site:**

```
user ─► IGW ─► pub-nacl IN 443 ─► alb-sg IN 443 ✓
ALB  ─► pub-nacl OUT ─► app-nacl IN 8080 ─► app-sg IN from alb-sg ✓
app  ─► app-nacl OUT ─► db-nacl IN 5432  ─► db-sg IN from app-sg ✓
replies: SGs pass them (stateful); NACLs must allow ports 1024-65535 (stateless)
```

**The app runs `apt update`:**

```
app ─► app-sg OUT ─► app-nacl OUT ─► RT app-a → NAT GW a (src → EIP)
    ─► RT public → IGW ─► internet sees the NAT's EIP
reply ─► IGW ─► NAT GW ─► app;  nobody outside can start a connection in
```
