# Architecting on AWS

Course map: every module with what each topic is and what it is used for, 1–2 lines each.
Deeper notes are linked where they exist. Labs: see [`../README.md`](../README.md).

## MODULE 1: Architecting Fundamentals

- **AWS services**: 200+ managed building blocks (compute, storage, databases, networking...).
  You rent them by the second/GB instead of buying hardware; the skill is picking and combining them.
- **AWS infrastructure**: **Regions** (e.g. `eu-central-1` Frankfurt) hold 3+ **Availability Zones**
  (separate data centers, a few km apart). Spread an app over 2+ AZs so one data center failing
  does not take it down. **Edge locations** sit close to users for CDN and DNS (module 12).
- **AWS Well-Architected Framework**: a checklist of 6 pillars: operational excellence, security,
  reliability, performance efficiency, cost optimization, sustainability. Used in design reviews:
  "what happens if this AZ dies?", "who can delete this?", "what does this cost idle?".

## MODULE 2: Account Security

→ notes: [`organizations-and-accounts.md`](organizations-and-accounts.md) · labs: `1-iam-basics`, `2-sandbox-and-tags`

- **Principals and identities**: who makes a request. **Root user** (the account email, only for
  rare account tasks), **IAM users** (long-term credentials, avoid), **roles** (temporary
  credentials, used by people via SSO and by services such as an EC2 instance reading S3).
- **Security policies**: JSON documents saying who may do which action on which resource.
  Identity-based (attached to a user/role), resource-based (on a bucket, queue...), SCPs (limits
  for whole accounts). Everything is denied by default; an explicit Deny always wins.
- **Managing multiple accounts**: **AWS Organizations** groups accounts into OUs with one bill;
  one account per environment (dev/prod/sandbox) is the strongest isolation. **IAM Identity
  Center** gives one login for all accounts; **Control Tower** sets up such a landing zone for you.

## MODULE 3: Networking 1

→ notes: [`networking.md`](networking.md)

- **IP addressing**: a VPC gets a private range in CIDR form (`10.0.0.0/16` = 65,536 addresses),
  split into smaller subnets (`10.0.1.0/24` = 256). AWS reserves 5 addresses in each subnet.
  Plan ranges so they do not overlap with other VPCs or your home network (peering/VPN later).
- **Amazon VPC fundamentals**: your private network in a Region. **Subnets** live in one AZ;
  public = route to an **Internet Gateway**, private = no direct route in from the internet.
  **NAT Gateway** lets private subnets go *out* (updates, APIs) but nobody comes *in*.
- **VPC traffic security**: **Security groups** = stateful firewall on each instance (allow rules
  only, e.g. "DB accepts 5432 only from the app's SG"). **NACLs** = stateless firewall on a subnet
  (allow + deny, rarely changed). **VPC Flow Logs** record who talked to whom, for debugging.

## MODULE 4: Compute

- **Compute services**: EC2 (virtual machines, full control), Lambda (functions, no servers),
  ECS/EKS/Fargate (containers), Elastic Beanstalk/App Runner (push code, AWS runs it). More
  control = more work.
- **Amazon EC2 instances**: VMs from an **AMI** (disk image) with an **instance type** (family +
  size: `t4g.small` = burstable, ARM, 2 GB). `user data` runs a script at first boot (install the
  app). An **IAM role** on the instance gives it permissions without keys.
- **EC2 instance storage**: **EBS** = network disk, survives stop/start, snapshots to back it up.
  **Instance store** = local disk, fast but erased on stop (caches, temp files only).
- **Amazon EC2 pricing options**: **On-Demand** (per second, no commitment), **Savings Plans /
  Reserved** (1–3 year commitment, up to ~70% off, for steady load), **Spot** (spare capacity,
  up to 90% off, can be taken back with 2 minutes' notice: batch jobs, CI runners).
- **AWS Lambda**: your function runs on an event (HTTP request, file uploaded, message in a queue,
  schedule), max 15 minutes, billed per ms. Example: resize an image when it lands in S3.

## MODULE 5: Storage

- **Storage services**: **block** (EBS, a disk for one instance), **file** (EFS/FSx, a shared
  folder for many instances), **object** (S3, files over HTTP with a key, unlimited).
- **Amazon S3**: buckets of objects, private by default. **Storage classes** trade price for
  access speed (Standard → Infrequent Access → Glacier Deep Archive ≈ $1/TB/month for backups).
  **Lifecycle rules** move/delete objects automatically; **versioning** protects against deletes.
  Also hosts static websites and is the usual target for logs and backups.
- **Shared file systems**: **EFS** = NFS share for Linux instances across AZs, grows by itself
  (e.g. WordPress uploads shared by several web servers). **FSx** = managed Windows (SMB),
  Lustre (HPC), NetApp ONTAP, OpenZFS.
- **Data migration tools**: **DataSync** (copy files from on-prem NFS/SMB to S3/EFS over the
  network), **Storage Gateway** (local appliance that stores to S3, e.g. backups from a NAS),
  **Snowball** (physical device shipped to you when the network is too slow for terabytes).

## MODULE 6: Database Services

- **Database services**: pick by data shape. Relational (RDS, Aurora), key-value (DynamoDB),
  in-memory (ElastiCache), document, graph, time-series... "Purpose-built" instead of one DB for all.
- **Amazon RDS**: managed MySQL/PostgreSQL/MariaDB/SQL Server/Oracle: AWS does backups, patching,
  failover. **Multi-AZ** = standby copy in another AZ for failover; **read replicas** = extra copies
  for reads. **Aurora** = AWS's MySQL/Postgres-compatible engine, faster and self-healing storage.
- **Amazon DynamoDB**: key-value/NoSQL, serverless, single-digit-ms at any scale, pay per request.
  You design the table around known access patterns (e.g. "get orders by customer"); no joins.
- **Database caching**: **ElastiCache** (Redis/Valkey, Memcached) keeps hot data in memory in front
  of the DB (sessions, product pages). **DAX** is a cache made for DynamoDB.
- **Database migration tools**: **DMS** copies a live database to AWS with ongoing replication
  (cut over with little downtime); **SCT** converts the schema between engines (Oracle → Postgres).

## MODULE 7: Monitoring and Scaling

- **Monitoring**: **CloudWatch** collects metrics (CPU, requests), logs and dashboards.
  **CloudTrail** records every API call (who deleted this bucket, and when).
- **Alarms and events**: a **CloudWatch alarm** fires when a metric crosses a threshold (CPU > 80%
  for 5 min → email via SNS, or scale out). **EventBridge** routes events ("instance stopped",
  a schedule) to targets like Lambda.
- **Load balancing**: **ALB** (HTTP/HTTPS, routes by path/host, e.g. `/api` → one service),
  **NLB** (TCP/UDP, very fast, static IP). Health checks send traffic only to healthy targets.
- **Auto scaling**: an **Auto Scaling group** keeps N instances running across AZs from a launch
  template: replaces broken ones and adds/removes instances by a policy (e.g. keep CPU at 50%).

## MODULE 8: Automation

- **AWS CloudFormation**: Infrastructure as Code in YAML/JSON. A **template** describes resources,
  a **stack** is one deployment of it; update the template and CloudFormation applies the diff,
  delete the stack and everything goes. **Terraform** is the multi-cloud alternative (used in labs).
- **Infrastructure management**: **Systems Manager** runs commands and patches on many instances,
  **Session Manager** gives a shell without SSH or open ports, **Parameter Store** keeps config
  values. **AWS CDK** writes CloudFormation in TypeScript/Python.
- **Amazon Q**: AI assistant in the console/IDE: explains errors, writes CLI commands and
  templates, answers "why can't this role read the bucket?".

## MODULE 9: Containers

- **Microservices**: split an app into small services that deploy independently and talk over
  APIs/queues (orders, payments, emails). More flexible, but more moving parts to operate.
- **Containers**: app + its dependencies in one image (Docker) that runs the same everywhere.
  Images are stored in **ECR** (Elastic Container Registry).
- **Container services**: **ECS** (AWS's own orchestrator, simpler), **EKS** (managed Kubernetes),
  running on **Fargate** (no servers to manage, pay per task) or on your EC2 instances (cheaper at
  scale, more work).

## MODULE 10: Networking 2

- **VPC endpoints**: reach AWS services privately, without NAT or internet. **Gateway endpoints**
  (S3, DynamoDB: free) and **interface endpoints / PrivateLink** (most other services: paid).
  Example: private instances read S3 without paying NAT data charges.
- **VPC peering**: direct link between two VPCs (also cross-account/Region), not transitive:
  A↔B and B↔C does not give A↔C. Fine for a few VPCs.
- **Hybrid networking**: connect an office/data center: **Site-to-Site VPN** (encrypted over the
  internet, set up in hours) or **Direct Connect** (private fiber link, stable bandwidth, weeks
  to set up). **Client VPN** for laptops.
- **AWS Transit Gateway**: a central router (hub) joining many VPCs and VPNs. Replaces a mesh of
  peerings once you have more than a handful of VPCs.

## MODULE 11: Serverless

- **What is serverless?**: no servers to manage, scales to zero, pay per use. Lambda, API Gateway,
  DynamoDB, S3, SQS, SNS, Step Functions are the usual pieces.
- **Amazon API Gateway**: the HTTP front door for Lambda/backends: routes, auth (Cognito, JWT),
  throttling, API keys. Example: `POST /orders` → Lambda.
- **Amazon SQS**: a queue that decouples producer and consumer; messages wait until a worker
  processes them (e.g. the web request queues "send email" and returns at once). **FIFO** queues
  keep order; a **dead-letter queue** collects messages that keep failing.
- **Amazon SNS**: pub/sub: one message pushed to many subscribers (email, SMS, Lambda, SQS queues).
  **Fan-out**: SNS → several SQS queues, each service gets its own copy.
- **Amazon Kinesis**: real-time data streams (clickstream, logs, IoT) read by several consumers in
  order; **Data Firehose** delivers streams to S3/Redshift without code.
- **AWS Step Functions**: workflows as a state machine: steps, retries, branches, waits, human
  approval. Example: order → charge card → reserve stock → if it fails, refund.

## MODULE 12: Edge Services

- **Edge fundamentals**: 600+ edge locations close to users serve cached content and DNS, so
  traffic travels less and attacks are absorbed before they reach your Region.
- **Amazon Route 53**: DNS: domains, hosted zones, records. **Routing policies**: latency,
  weighted (10% to the new version), failover (with health checks), geolocation.
- **Amazon CloudFront**: CDN: caches content at the edge in front of S3, an ALB or any origin;
  HTTPS with free ACM certificates. Example: static site in S3 served worldwide in milliseconds.
- **DDoS protection**: **Shield Standard** (free, automatic, network-level attacks), **Shield
  Advanced** (paid, response team, cost protection), **WAF** (rules for HTTP: SQL injection,
  rate limiting, block countries) on CloudFront/ALB/API Gateway.
- **AWS Outposts**: AWS hardware installed in your data center, managed by AWS, for data that
  must stay on site or needs very low latency to local systems.

## MODULE 13: Backup and Recovery

- **Disaster planning**: two numbers drive every choice: **RPO** (how much data you can lose,
  e.g. 1 hour) and **RTO** (how long you can be down, e.g. 4 hours). Lower = more expensive.
- **AWS Backup**: one place for backup plans across EBS, RDS, DynamoDB, EFS, S3...: schedule,
  retention, copy to another Region/account, **vault lock** so nobody (not even admins) can delete.
- **Recovery strategies**, cheapest/slowest to most expensive/fastest:
  **backup & restore** (hours) → **pilot light** (DB replicated, servers off) →
  **warm standby** (small copy always running) → **multi-site active/active** (near zero downtime).
