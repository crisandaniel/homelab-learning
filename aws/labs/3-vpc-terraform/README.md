# Lab 3: A network with a public and a private side

**The story:** I want to run a small app. Visitors must reach the web server, but nobody on the
internet should reach the server behind it. Then that private server needs updates, so it must get
*out* without letting anyone *in*.

**Concepts:** VPC, public and private subnet, Internet Gateway, route table, security group, NAT Gateway,
Instance Connect Endpoint, Terraform basics (init, plan, apply, destroy, state).
**Profile:** `sandbox-admin` (written in `versions.tf`, so Terraform cannot hit another account).
**Time:** two sessions, 1–1.5 hours each. **Cost:** a few cents an hour for the servers, plus about
5 cents an hour for the NAT Gateway once it is on. **End each session with step 6.**

## The plan: what we do and why

1. Install Terraform and read the files **in order to** know what will be built before it exists.
2. Build the network and two servers **in order to** have a public and a private side to compare.
3. Open the web page **in order to** see what makes a server reachable from the internet.
4. Enter the private server and try to go out **in order to** see that it is really cut off.
5. Turn on the NAT Gateway **in order to** give it a way out, but no way in.
6. Destroy everything with one command **in order to** stop paying.

```mermaid
flowchart LR
    NET["internet"] <--> IGW["Internet Gateway"]
    subgraph VPC["VPC 10.3.0.0/16"]
        subgraph PUB["public subnet 10.3.1.0/24<br/>0.0.0.0/0 → IGW"]
            WEB["web (nginx)"]
            NAT["NAT Gateway<br/>(step 5)"]
        end
        subgraph PRIV["private subnet 10.3.11.0/24<br/>no internet route until step 5"]
            EICE["Instance Connect Endpoint"]
            APP["app"]
        end
    end
    IGW <--> WEB
    APP -. out only .-> NAT -.-> IGW
    EICE -->|SSH| WEB
    EICE -->|SSH| APP
```

## Two rounds

| Round | What you do | Steps |
|---|---|---|
| 1. Console | build it by hand, one piece at a time, and delete it | 2–6, parts marked **Console** |
| 2. Terraform | build the same thing from the files, another day | 1–6, parts marked **Terraform** |

In round 1 skip the Terraform section and step 1. The five things to remember from this lab:

1. **VPC**: your private network.
2. **Subnet**: a piece of it.
3. **Internet Gateway**: the door to the internet.
4. **Route table**: the signs that say where traffic goes. A route to the gateway makes a subnet public.
5. **NAT Gateway**: the private side can go out, nobody can come in.

More on each piece: [`notes/networking.md`](../../notes/networking.md).

---

## Terraform in five minutes

**What it is:** a tool that builds infrastructure from text files. You describe the **result** you want
("a VPC with this range"), not the clicks to get there. Terraform compares the files with what exists and
makes only the difference. This is called *Infrastructure as Code*.

**Why not the console:** the files are in git, so you can review them, build the same thing again, and
delete all of it with one command.

### The steps

```
write .tf files → init → plan → apply → (change files → plan → apply) → destroy
```

| Command | What it does | Changes AWS? |
|---|---|---|
| `terraform init` | downloads the provider; once per folder | no |
| `terraform plan` | shows what would change | no |
| `terraform apply` | shows the plan, asks, then does it | **yes** |
| `terraform destroy` | deletes everything it built from this folder | **yes** |

**Always read the plan before `yes`:**

| Sign | Meaning |
|---|---|
| `+` | create |
| `~` | change in place |
| `-` | delete |
| `-/+` | **delete and create again**; on a database this means losing the data |

**Already built it by hand?** Terraform can take over existing resources (`import` blocks, and
`terraform plan -generate-config-out=generated.tf` writes a first version of the files). That is for things
you cannot delete, like a running production network. The generated files need cleaning, so to learn, delete
and build again from clean files.

### The files

Terraform reads **all** `.tf` files in the folder as if they were one. The names and the split are only for
people; everything could sit in one `main.tf`. Order does not matter either.

| File | Who writes it | In git? |
|---|---|---|
| `*.tf` | you | yes |
| `.terraform.lock.hcl` | `init`: the exact provider version | yes |
| `.terraform/` | `init`: the downloaded provider | no |
| `terraform.tfstate` | `apply`: the list of what it built | **no**, it can hold secrets |

The **state** is how Terraform knows that `aws_vpc.main` in the files is `vpc-0abc...` in AWS. Lose it and
`destroy` no longer knows what to delete. Teams keep it in a shared place such as S3; here it stays
on the laptop.

### What a file looks like

Everything is a block: a type, one or two names, and settings inside `{ }`.

```hcl
resource "aws_subnet" "public" {
  vpc_id     = aws_vpc.main.id
  cidr_block = "10.3.1.0/24"
  tags       = { Name = "arch-lab03-subnet-public-a" }
}
```

- `resource`: something to create
- `"aws_subnet"`: the type, fixed by the provider
- `"public"`: your name for it, used only inside these files; in AWS you see the `Name` tag
- `aws_vpc.main.id`: the ID of another resource. From this link Terraform knows to create the VPC first

| Block | What it is for | Example here |
|---|---|---|
| `terraform`, `provider` | versions; which cloud, account and Region | `versions.tf` |
| `resource` | create and manage something | almost everything |
| `data` | read something that already exists | the newest Amazon Linux image |
| `variable` | a value you can change from outside | `enable_nat` |
| `locals` | a value reused inside the files | the two servers in `security.tf` |
| `output` | a value shown at the end | `web_url` |

**Skip for now:** `for_each`, `count`, `one()`. They only avoid repeating code.

---

## Step 1: Terraform and the files (round 2 only)
- **Goal:** Terraform works and you know which file does what.
- **Concept:** see [Terraform in five minutes](#terraform-in-five-minutes) above.
- **Done when:** `terraform init` ends with "successfully initialized".

```bash
brew tap hashicorp/tap && brew install hashicorp/tap/terraform
aws sso login --profile sandbox-admin        # browser signed in as sandbox-admin
cd aws/labs/3-vpc-terraform
terraform init                               # downloads the AWS provider
```

Read the files in this order:

| File | What is in it | Look for |
|---|---|---|
| `versions.tf` | account, Region, tags for everything | `default_tags`: without them the SCP from lab 2 refuses the VPC |
| `network.tf` | VPC, gateway, 2 subnets, 2 route tables | the only real difference between public and private: one route |
| `security.tf` | who may talk to whom | SSH allowed from a security group, not from an IP |
| `servers.tf` | 2 servers and the private way in | `depends_on`: the web server needs internet at first boot |
| `nat.tf` | the paid part, off for now | `enable_nat` |

## Step 2: Build it
- **Goal:** the network and both servers exist.
- **Concept:** `plan` only shows what would happen; `apply` shows it again and does it after `yes`.
- **Done when:** the Resource map shows a line from the public subnet to the gateway and none from the private
  one; with Terraform, also `Apply complete! Resources: 22 added`.

### Console

Sign in through the portal as `sandbox-admin`; check the account and **Frankfurt** at the top right.

After each piece, open the file from the 📄 line and find the same values you just typed. Only look; you
do not run anything from it in round 1. The code is also under **Show the Terraform**; the `.tf` file is the
one that counts.

**Tags:** the VPC and both servers are refused without `project` = `arch-course`, `lab` = `03-vpc`,
`owner` = `daniel`, `managed-by` = `console`. On everything else fill in only the name and tag it all at once
in **h**.

Servers: make the first one, then select it → *Actions → Images and templates → Launch more like this*. It copies
the tags too. Change the name, subnet, public IP and security group, and empty the User data.

📄 [`versions.tf`](versions.tf) → `default_tags`: written once, put on everything.

<details>
<summary>Show the Terraform: account, Region and tags</summary>

```hcl
provider "aws" {
  region  = "eu-central-1"
  profile = "sandbox-admin" # always the sandbox account, whatever AWS_PROFILE says

  # Put on every resource, so the SCP and the tag policy from lab 2 accept them.
  default_tags {
    tags = {
      project      = "arch-course"
      lab          = "03-vpc"
      owner        = "daniel"
      "managed-by" = "terraform"
    }
  }
}
```

</details>

**How to read the names:**

```
arch-lab03-subnet-public-a
│    │     │      │      └─ Availability Zone: eu-central-1a
│    │     │      └──────── detail: which one, or what it is for
│    │     └─────────────── what it is
│    └───────────────────── which lab made it
└────────────────────────── project: the Architecting course
```

| Part | Meaning |
|---|---|
| `vpc`, `subnet` | the network; a piece of it |
| `igw` | Internet Gateway |
| `rtb` | route table |
| `nat` | NAT Gateway |
| `sg` | security group |
| `ec2` | server |
| `eice` | EC2 Instance Connect Endpoint |
| `public`, `private` | which side it belongs to |
| `web`, `app`, `connect` | its job: web server, private server, the way in for the admin |
| `-a` at the end | the AZ, only on things that live in one AZ, like a subnet. The pair in the second AZ would be `-b` |

The VPC, the gateway and the route tables have no `-a`: they are not tied to one AZ. The servers and the NAT
Gateway do live in one, but here there is only one of each, so the letter is left out.

A name is only a label. What counts is what you choose: a subnet called `public-a` is public because of its
route, and in AZ a because you picked `eu-central-1a`.

#### a. VPC

*Your VPCs → Create VPC* → **VPC only**, name `arch-lab03-vpc`, IPv4 `10.3.0.0/16`, the tags.

📄 [`network.tf`](network.tf) → `aws_vpc.main`: *IPv4 CIDR* is `cidr_block`, the name is the `Name` tag.

<details>
<summary>Show the Terraform: the VPC</summary>

```hcl
resource "aws_vpc" "main" {
  cidr_block           = "10.3.0.0/16"
  enable_dns_hostnames = true
  tags                 = { Name = "arch-lab03-vpc" }
}
```

</details>

#### b. Two subnets

*Subnets → Create subnet*, both in `arch-lab03-vpc` and in the same AZ (`eu-central-1a`):

| Name | IPv4 CIDR |
|---|---|
| `arch-lab03-subnet-public-a` | `10.3.1.0/24` |
| `arch-lab03-subnet-private-a` | `10.3.11.0/24` |

Right now they are the same: the names mean nothing to AWS.

📄 [`network.tf`](network.tf) → `aws_subnet.public`, `aws_subnet.private`: the VPC you picked from the list is `vpc_id = aws_vpc.main.id`.

<details>
<summary>Show the Terraform: the subnets</summary>

```hcl
resource "aws_subnet" "public" {
  vpc_id                  = aws_vpc.main.id
  cidr_block              = "10.3.1.0/24"
  availability_zone       = data.aws_availability_zones.available.names[0]
  map_public_ip_on_launch = true
  tags                    = { Name = "arch-lab03-subnet-public-a" }
}

resource "aws_subnet" "private" {
  vpc_id            = aws_vpc.main.id
  cidr_block        = "10.3.11.0/24"
  availability_zone = data.aws_availability_zones.available.names[0]
  tags              = { Name = "arch-lab03-subnet-private-a" }
}
```

</details>

#### c. Internet Gateway

*Internet gateways → Create*, name `arch-lab03-igw` → **Actions → Attach to VPC**.
Still nothing is public: there is a door, but no sign pointing to it.

📄 [`network.tf`](network.tf) → `aws_internet_gateway.main`: *Attach to VPC* is just the `vpc_id` line.

<details>
<summary>Show the Terraform: the gateway</summary>

```hcl
# The door to the internet. A VPC has none until you attach one.
resource "aws_internet_gateway" "main" {
  vpc_id = aws_vpc.main.id
  tags   = { Name = "arch-lab03-igw" }
}
```

</details>

#### d. Two route tables

A **route** is one line ("this destination goes there"); a **route table** is the list
of them. A table does nothing until you **associate** it with a subnet: the route says where, the association
says for whom.

1. *Route tables → Create route table*, twice, in `arch-lab03-vpc`: `arch-lab03-rtb-public` and
   `arch-lab03-rtb-private`.
2. Open `arch-lab03-rtb-public` → tab **Routes → Edit routes** → add `0.0.0.0/0` → Internet Gateway → save.
   The private table gets nothing.
3. Associate each one: tab **Subnet associations** → *Explicit subnet associations* → **Edit subnet
   associations** → tick the subnet → **Save associations**.

   | Table | Subnet |
   |---|---|
   | `arch-lab03-rtb-public` | `arch-lab03-subnet-public-a` |
   | `arch-lab03-rtb-private` | `arch-lab03-subnet-private-a` |

There is a third table, without a name and with **Main: Yes**. AWS makes it with the VPC, and every subnet
without its own table uses it. **Leave it alone, with only the `local` route.** If it had the internet route, any
subnet you forget to associate would be public and nothing would warn you.

**This is the moment one subnet becomes public.** Look at *Your VPCs → `arch-lab03-vpc` → Resource map*.

📄 [`network.tf`](network.tf) → three kinds of blocks, one for each thing you clicked:

| Console | Terraform |
|---|---|
| Create route table | `aws_route_table.public`, `.private` |
| Edit routes → `0.0.0.0/0` | `aws_route.public_internet` |
| Subnet associations | `aws_route_table_association.public`, `.private` |

<details>
<summary>Show the Terraform: the route tables</summary>

```hcl
# This one route is what makes the subnet "public".
resource "aws_route_table" "public" {
  vpc_id = aws_vpc.main.id
  tags   = { Name = "arch-lab03-rtb-public" }
}

resource "aws_route" "public_internet" {
  route_table_id         = aws_route_table.public.id
  destination_cidr_block = "0.0.0.0/0"
  gateway_id             = aws_internet_gateway.main.id
}

resource "aws_route_table_association" "public" {
  subnet_id      = aws_subnet.public.id
  route_table_id = aws_route_table.public.id
}

# No internet route here. nat.tf adds one when enable_nat = true.
resource "aws_route_table" "private" {
  vpc_id = aws_vpc.main.id
  tags   = { Name = "arch-lab03-rtb-private" }
}

resource "aws_route_table_association" "private" {
  subnet_id      = aws_subnet.private.id
  route_table_id = aws_route_table.private.id
}
```

</details>

#### e. Three security groups

*VPC → Security groups → Create security group*. A security group is a firewall
around a server: what is not listed under inbound cannot come in. Replies always go back out.

Make them in this order, because the last two point to the first. For all three: **VPC** = `arch-lab03-vpc`
(the form may preselect another one), **Outbound rules** = leave as they are, **Tags** = skip, they come in **h**.

1. `arch-lab03-sg-connect`, the group of the private way in (**g**)
   - Description: `Lets the Instance Connect Endpoint reach the servers`
   - Inbound rules: none. **Why:** nobody connects to the endpoint over the network; you reach it through AWS,
     with your login. This group is a badge: the endpoint wears it, and the servers let in whoever has it.
   - Outbound rules: the default one, everything. **Why:** the endpoint must be able to reach the servers.
2. `arch-lab03-sg-web`, for the public server
   - Description: `Public web page, SSH only from the endpoint`
   - Inbound rules → *Add rule*, twice:

   | Type | Source type | Source | Why |
   |---|---|---|---|
   | HTTP | Anywhere-IPv4 | `0.0.0.0/0` (filled in by itself) | It is a public website: any visitor may open it |
   | SSH | Custom | type `arch-lab03`, pick `arch-lab03-sg-connect` | Only you administer it, through the endpoint. SSH open to the internet gets attacked all day |

   - Outbound rules: the default one. **Why:** the server downloads nginx at the first boot.

3. `arch-lab03-sg-app`, for the private server
   - Description: `Private server, reachable only from the endpoint`
   - Inbound rules → *Add rule*, once: the same SSH rule as above. **Why:** you still need a shell on it.
     There is no HTTP rule because no visitor should reach it, and nothing from the web server either.
   - Outbound rules: the default one. **Why:** it may go out, but it has no route yet. The NAT in step 5 gives it one.

The type fills in the protocol and the port (HTTP = 80, SSH = 22). The name and the description cannot be changed
later; the rules can.

**A group as source** means "whoever wears this group", whatever its IP is. So SSH is open only to the endpoint,
not to the internet. Groups are worn by servers and endpoints, never by a subnet: a server in the public subnet
does not get the badge just by being there.

📄 [`security.tf`](security.tf) → `aws_security_group.*` are the groups; each rule is its own block (`..._ingress_rule` = inbound,
`..._egress_rule` = outbound). A group as source is `referenced_security_group_id`.

<details>
<summary>Show the Terraform: the web group and its rules</summary>

```hcl
resource "aws_security_group" "web" {
  name        = "arch-lab03-sg-web"
  description = "Public web page for everyone, SSH only from the endpoint"
  vpc_id      = aws_vpc.main.id
  tags        = { Name = "arch-lab03-sg-web" }
}

resource "aws_vpc_security_group_ingress_rule" "web_http" {
  security_group_id = aws_security_group.web.id
  description       = "Visitors open the web page"
  cidr_ipv4         = "0.0.0.0/0"
  ip_protocol       = "tcp"
  from_port         = 80
  to_port           = 80
}

# The source is a security group, not an IP: only the endpoint, wherever it is.
resource "aws_vpc_security_group_ingress_rule" "ssh_from_connect" {
  for_each                     = local.servers
  security_group_id            = each.value
  description                  = "Admin shell through the endpoint, no SSH open to the internet"
  referenced_security_group_id = aws_security_group.connect.id
  ip_protocol                  = "tcp"
  from_port                    = 22
  to_port                      = 22
}
```

</details>

#### f. Two servers

*EC2 → Launch instance*:

| Option | `arch-lab03-ec2-web` | `arch-lab03-ec2-app` |
|---|---|---|
| Name and tags → *Add additional tags* | all the tags | all the tags |
| Image | Amazon Linux 2023, **64-bit (Arm)** | same |
| Type | `t4g.micro` | same |
| Key pair | Proceed without a key pair | same |
| Network settings → Edit: subnet | public | private |
| Auto-assign public IP | **Enable** | Disable |
| Security group (existing) | `arch-lab03-sg-web` | `arch-lab03-sg-app` |
| Advanced details → User data | the script below | empty |

```bash
#!/bin/bash
dnf install -y nginx
echo "<h1>Hello from the public subnet</h1>" > /usr/share/nginx/html/index.html
systemctl enable --now nginx
```

📄 [`servers.tf`](servers.tf) → `aws_instance.web`, `aws_instance.app`: *Image* is `ami`, *User data* is `user_data`. The difference
between the two servers is `subnet_id`.

<details>
<summary>Show the Terraform: the servers</summary>

```hcl
resource "aws_instance" "web" {
  ami                    = data.aws_ssm_parameter.al2023.insecure_value
  instance_type          = "t4g.micro"
  subnet_id              = aws_subnet.public.id
  vpc_security_group_ids = [aws_security_group.web.id]
  tags                   = { Name = "arch-lab03-ec2-web" }

  # Runs once, at the first boot.
  user_data = <<-EOF
    #!/bin/bash
    dnf install -y nginx
    echo "<h1>Hello from the public subnet</h1>" > /usr/share/nginx/html/index.html
    systemctl enable --now nginx
  EOF

  # The first boot downloads nginx, so the way out must exist before the server.
  depends_on = [
    aws_route.public_internet,
    aws_route_table_association.public,
    aws_vpc_security_group_egress_rule.servers_out,
  ]
}

resource "aws_instance" "app" {
  ami                    = data.aws_ssm_parameter.al2023.insecure_value
  instance_type          = "t4g.micro"
  subnet_id              = aws_subnet.private.id
  vpc_security_group_ids = [aws_security_group.app.id]
  tags                   = { Name = "arch-lab03-ec2-app" }
}
```

</details>

#### g. The private way in

**What it is:** a network card made by AWS, without a server behind it. It sits in **one subnet**, has a private
IP from it and wears a security group, like the network card of a server. AWS passes your SSH connection in through
it, so it reaches servers that have no public IP. One is enough for the whole VPC: the `local` route takes it to
the other subnets.

```
you (signed in to AWS) → AWS → endpoint (wears sg-connect) → SSH → server
```

*VPC → Endpoints → Create endpoint*:

| Option | Choose | Why |
|---|---|---|
| Name tag | `arch-lab03-eice` | |
| Type | **EC2 Instance Connect Endpoint** | the other types lead to AWS services such as S3, not to your servers |
| VPC | `arch-lab03-vpc` | |
| Additional settings → Preserve Client IP | unticked | the servers must see the endpoint as the source, or the `sg-connect` rule does not match |
| Security groups | only `arch-lab03-sg-connect`; remove `default` if it is there | this is the badge the servers let in |
| Subnet | `arch-lab03-subnet-private-a` | it needs no way to the internet, AWS brings you to it |

**Create endpoint**, then wait until *Status* is **Available** (a few minutes). You do not connect to anything yet:
the **Connect** button of the server is step 4, and its form needs this endpoint to exist.

📄 [`servers.tf`](servers.tf) → `aws_ec2_instance_connect_endpoint.main`.

<details>
<summary>Show the Terraform: the endpoint</summary>

```hcl
# A private way in: shell on servers without a public IP and without SSH keys. Free.
resource "aws_ec2_instance_connect_endpoint" "main" {
  subnet_id          = aws_subnet.private.id
  security_group_ids = [aws_security_group.connect.id]
  preserve_client_ip = false # the servers see the endpoint, so its security group works as source
  tags               = { Name = "arch-lab03-eice" }
}
```

</details>

#### h. Tag everything at once

*Resource Groups & Tag Editor → Tag Editor*:

1. Region Frankfurt, **All supported resource types** → **Search resources**.
2. Tick everything that starts with `arch-lab03-`. Leave the ones without a name: they can be the default
   ones AWS made.
3. **Manage tags of selected resources** → add the four tags once → save.

This is the part Terraform does for you: `default_tags` puts them on every resource.

### Terraform

```bash
terraform plan           # last line: Plan: 22 to add, 0 to change, 0 to destroy
terraform apply          # yes; the endpoint can take a few minutes
```

Then in the console (`sandbox-admin`, Frankfurt): **VPC → Your VPCs → `arch-lab03-vpc` → Resource map**.
Follow the lines: the public subnet ends at the gateway, the private one ends nowhere.

| Choice in the files | Why not the other |
|---|---|
| One AZ | two AZs are for surviving a failure; that comes with the load balancer lab |
| Own route table for each subnet | the main one is used by every subnet you forget to associate |
| `t4g.micro` | ARM, cheaper than the same size on Intel |
| Instance Connect Endpoint | no SSH open to the internet, no keys to keep, and no extra charge |

## Step 3: The public side
- **Goal:** the web page opens from your laptop.
- **Concept:** a server is reachable from the internet only with **all four**: a gateway on the VPC, a
  route to it, a public IP, and a security group that allows the port.
- **Done when:** you see "Hello from the public subnet".

**Console:** *EC2 → Instances → `arch-lab03-ec2-web`* → copy **Public IPv4 address** and open
`http://<address>` in the browser. Write `http://` yourself; `https` does not answer here.

**Terraform:**

```bash
curl $(terraform output -raw web_url)        # not there yet? nginx needs a minute after boot
```

## Step 4: The private side
- **Goal:** a shell on the private server, and proof that it cannot reach the internet.
- **Concept:** every route table has a `local` route, so everything inside the VPC can find each other.
  Anything else needs its own route, and the private table has none.
- **Done when:** the first `curl` answers and the second one times out.

Same in both rounds: **EC2 → Instances → `arch-lab03-ec2-app` → Connect → EC2 Instance Connect**:

| Option | Choose | Why not the other |
|---|---|---|
| Connection type | Connect using a Private IP | the server has no public IP |
| Endpoint | `arch-lab03-eice` | the only door into the private side |
| Username | `ec2-user` | the default user on Amazon Linux |

On the server (the address is **Private IPv4 address** of `arch-lab03-ec2-web`, or `terraform output web_private_ip`):

```bash
curl http://<web_private_ip>                     # works: local route
curl -m 5 https://checkip.amazonaws.com          # times out: no route out
```

Its security group allows everything out, and it still fails: **a security group gives permission, a
route gives the path. You need both.** Keep this shell open.

## Step 5: A way out, but no way in
- **Goal:** the private server reaches the internet through the NAT Gateway.
- **Concept:** the NAT Gateway sits in the **public** subnet and sends the traffic out with its own
  address. Replies come back; nobody outside can start a connection.
- **Done when:** the address the server shows is the Elastic IP of the NAT Gateway.

⏱️ From here the NAT Gateway costs money every hour.

### Console

1. *VPC → NAT gateways → Create*: name `arch-lab03-nat`, tag `lab` = `03-vpc` (it comes after step 2h), and:

   | Option | Choose | Why not the other |
   |---|---|---|
   | Availability mode (if shown) | Zonal | regional covers all AZs by itself; here you want to see the subnet and the route |
   | Subnet | **public** | in the private one it would have no way out itself |
   | Connectivity | Public | private is for reaching other private networks |
   | Elastic IP | Allocate Elastic IP | the fixed address it goes out with |

2. Wait until it is **Available**.
3. *Route tables → `arch-lab03-rtb-private` → Edit routes* → add `0.0.0.0/0` → NAT Gateway.

📄 [`nat.tf`](nat.tf) → `aws_eip.nat`, `aws_nat_gateway.main`, `aws_route.private_internet`: the same three things, in the same
order.

<details>
<summary>Show the Terraform: the NAT Gateway and its route</summary>

```hcl
# Costs money every hour, so it is off until step 5.
variable "enable_nat" {
  description = "Create the NAT Gateway and the private route to it"
  type        = bool
  default     = false
}

resource "aws_eip" "nat" {
  count      = var.enable_nat ? 1 : 0
  domain     = "vpc"
  tags       = { Name = "arch-lab03-eip-nat" }
  depends_on = [aws_internet_gateway.main]
}

# It sits in the PUBLIC subnet: it needs the internet itself.
resource "aws_nat_gateway" "main" {
  count         = var.enable_nat ? 1 : 0
  allocation_id = aws_eip.nat[0].id
  subnet_id     = aws_subnet.public.id
  tags          = { Name = "arch-lab03-nat" }
  depends_on    = [aws_route.public_internet, aws_route_table_association.public]
}

resource "aws_route" "private_internet" {
  count                  = var.enable_nat ? 1 : 0
  route_table_id         = aws_route_table.private.id
  destination_cidr_block = "0.0.0.0/0"
  nat_gateway_id         = aws_nat_gateway.main[0].id
}
```

</details>

### Terraform

```bash
terraform apply -var enable_nat=true         # Plan: 3 to add; takes a few minutes
terraform output nat_public_ip
```

### Check, in both rounds

On the private server again:

```bash
curl -m 5 https://checkip.amazonaws.com      # now answers, with the NAT's address
sudo dnf check-update                        # updates work too
```

Look at the **Resource map** again: the private subnet now has a line to the NAT Gateway.

| Choice | Why not the other |
|---|---|
| NAT Gateway in the public subnet | in the private one it would have no way out itself |
| NAT Gateway / public IP on the server | with a public IP and a route to the gateway, the server would no longer be private |
| One NAT Gateway | production uses one per AZ, so a failed AZ does not cut the others |

## Every path, layer by layer

In brackets: where each piece sits.

```
1. A visitor opens the page
   visitor → IGW (VPC) → public IP of ec2-web (public subnet) → sg-web (server): port 80 from anywhere → nginx

2. A visitor tries SSH
   visitor → IGW (VPC) → public IP of ec2-web (public subnet) → sg-web (server): port 22 only from sg-connect → ✗

3. You open a shell
   you → AWS login → endpoint (private subnet, wears sg-connect) → local route → sg-web or sg-app (server): port 22 from sg-connect → shell

4. The private server opens the page of the public one
   ec2-app (private subnet) → local route → sg-web (server): port 80 from anywhere → nginx

5. The public server tries the private one
   ec2-web (public subnet) → local route → sg-app (server): only port 22, only from sg-connect → ✗

6. The private server goes out, before the NAT
   ec2-app → sg-app (server): everything out → rtb-private (private subnet): no route → ✗

7. The private server goes out, after the NAT
   ec2-app → sg-app (server): everything out → rtb-private (private subnet): 0.0.0.0/0 to the NAT → NAT (public subnet)
     → rtb-public (public subnet): 0.0.0.0/0 to the IGW → IGW (VPC) → internet
```

| Piece | Where it sits | What it decides |
|---|---|---|
| Internet Gateway | VPC | is there a link to the internet at all |
| Route table | subnet | which way traffic goes |
| NAT Gateway | public subnet | a way out for servers without a public IP |
| Instance Connect Endpoint | one subnet, serves the whole VPC | a way in for you, with your AWS login |
| Public IP | server | can the internet find it |
| Security group | server or endpoint | who may come in, on which port |

**When something does not connect,** follow its path from left to right and ask at each piece: is it there, and does it
allow this?

## Step 6: Teardown
- **Goal:** nothing left, nothing costing money.
- **Done when:** no VPC, server, NAT Gateway or Elastic IP is left.

### Console

The order matters: AWS refuses to delete something that is still used.

1. *EC2 → Instances* → both servers → **Terminate**.
2. *VPC → NAT gateways* → delete → wait for **Deleted**.
3. *Elastic IPs* → **Release**. It is not deleted with the NAT Gateway, and it costs money while you keep it.
4. *Endpoints* → `arch-lab03-eice` → delete → wait until it is gone.
5. *Your VPCs → `arch-lab03-vpc` → Delete VPC*: takes the subnets, route tables, gateway and security
   groups with it.

📄 No file for this: `terraform destroy` works out the order by itself, from the links between resources.

### Terraform

```bash
terraform destroy                            # yes; 25 resources, takes a few minutes
```

### Check, in both rounds

```bash
aws ec2 describe-vpcs --filters Name=tag:lab,Values=03-vpc --query 'Vpcs[].VpcId' --profile sandbox-admin
aws ec2 describe-nat-gateways --filter Name=tag:lab,Values=03-vpc Name=state,Values=pending,available,deleting \
  --query 'NatGateways[].State' --profile sandbox-admin
aws ec2 describe-addresses --query 'Addresses[].PublicIp' --profile sandbox-admin
aws resourcegroupstaggingapi get-resources --tag-filters Key=lab,Values=03-vpc \
  --query 'ResourceTagMappingList[].ResourceARN' --profile sandbox-admin
```

All should return `[]`. The last one can still list deleted servers and the NAT Gateway for about an
hour; the first three tell you the truth right away.

**Left over from lab 2:** a day later, look in **Cost Allocation Tags** (`iam-daniel`) for `project` and
`lab` and activate them.

**If something is wrong**
- `explicit deny in a service control policy` → a tag is missing; check `default_tags`.
- `Token has expired` → `aws sso login --profile sandbox-admin`.
- `destroy` stopped halfway → run it again; it continues from where it stopped.
