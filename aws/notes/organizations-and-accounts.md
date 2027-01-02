# AWS Organizations hierarchy

**Organization + Root** groups accounts. An **OU** is an abstract folder of accounts (it can also hold other OUs). The **AWS account** is the real container: root user + IAM users + resources. Only the root user and IAM users can sign in.

```mermaid
flowchart TD
    ORG["Organization + Root (r-exampleroot)<br/>aggregator, one bill, shared rules (SCPs)"]

    ORG --> MGMT["Account main-account (111122223333)<br/>management account"]
    ORG --> PROD["OU Prod<br/>(folder of accounts)"]
    ORG --> DEV["OU Dev<br/>(folder of accounts)"]

    MGMT --> M_ROOT["Root user<br/>xxx@example.com"]:::login
    MGMT --> M_IAM["IAM users / groups<br/>iam-user-1, iam-user-2"]:::login
    MGMT --> M_RES["Resources<br/>EC2, S3, RDS..."]

    PROD --> P_ACC["Account prod (example)"]
    P_ACC --> P_ROOT["Root user<br/>its own email"]:::login
    P_ACC --> P_IAM["IAM users / groups<br/>its own, separate"]:::login
    P_ACC --> P_RES["Resources<br/>isolated from other accounts"]

    DEV --> D_ACC["Account dev-sandbox (example)"]
    D_ACC --> D_ROOT["Root user<br/>its own email"]:::login
    D_ACC --> D_IAM["IAM users / groups<br/>its own, separate"]:::login
    D_ACC --> D_RES["Resources<br/>isolated from other accounts"]

    classDef login fill:#FAC775,stroke:#854F0B,color:#412402
```

Yellow = can sign in (email/user + password + MFA).

## Plain-text version

```
Organization + Root (r-exampleroot)              ← aggregator: one bill, shared rules (SCPs)
 ├─ Account main-account (111122223333)   ← management account, sits directly under Root
 │   ├─ Root user (myrootaccount@example.com)   [can sign in]
 │   ├─ IAM users / groups (iam-user-1, iam-user-2)   [can sign in]
 │   └─ Resources (EC2, S3, RDS...)
 ├─ OU Prod (folder of accounts)
 │   └─ Account prod (example)
 │       ├─ Root user (its own email)        [can sign in]
 │       ├─ IAM users / groups               [can sign in]
 │       └─ Resources (isolated)
 └─ OU Dev (folder of accounts)
     └─ Account dev-sandbox (example)
         ├─ Root user (its own email)        [can sign in]
         ├─ IAM users / groups               [can sign in]
         └─ Resources (isolated)
```

## Key points

- The management account pays the bill and manages the organization. It sits under Root at the same level as the OUs, not above them.
- An OU has no users, root user or resources of its own. It only holds accounts (or other OUs), and SCPs attached to it apply to every account inside.
- Each account is isolated: its own root user, IAM users and resources.
- Vocabulary: **Root** (top of the organization, a container) ≠ **root user** (an account's email). Say "under Root", not "under the root account".
- The prod and dev-sandbox accounts are examples. Right now only the main-account account sits under Root.

## OUs and accounts

- An OU can hold any number of accounts, including zero.
- An account lives in exactly one place: in one OU, or directly under Root.
- An account can be moved between OUs at any time. Moving it changes which SCPs apply to it.
- OUs can be nested (up to 5 levels under Root), e.g. `Dev → Team-A → account`.

## SCP (Service Control Policy)

**What it is:** a policy that sets the *maximum* permissions allowed in the accounts it applies to. Think of it as a fence the company puts around accounts; IAM decides what each person can do *inside* the fence.

**Where it attaches:**
- **Root**: applies to every account in the organization
- **OU**: applies to every account in that OU, including accounts in nested OUs (inherited downward)
- **A single account**

**Rules to remember:**
- An SCP **never grants** permissions, it only **limits** them. A user with `AdministratorAccess` in IAM still cannot do what an SCP denies.
- It also restricts the **root user** of member accounts.
- It does **not** apply to the **management account**, which is why workloads shouldn't run there.
- SCPs must be enabled first: Organizations → Policies → Service control policies → Enable. AWS then attaches `FullAWSAccess` everywhere; keep it, and add Deny policies on top.

**Common uses:**
- Allow only certain regions (e.g. EU only, for GDPR)
- Prevent disabling security tooling (CloudTrail, GuardDuty, Config)
- Block expensive or unused services (e.g. large GPU instances in Dev)
- Stop an account from leaving the organization (`organizations:LeaveOrganization`)
- Block the root user in member accounts, so work goes through IAM / SSO
- Require tags or encryption (e.g. no unencrypted S3)

## Practical example: block expensive services in OU Dev

Goal: in Dev accounts, allow only small, cheap EC2 and RDS sizes, and block services that can run up a big bill.

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "AllowOnlySmallEC2",
      "Effect": "Deny",
      "Action": "ec2:RunInstances",
      "Resource": "arn:aws:ec2:*:*:instance/*",
      "Condition": {
        "StringNotLike": {
          "ec2:InstanceType": ["t3.*", "t3a.*", "t4g.*"]
        }
      }
    },
    {
      "Sid": "AllowOnlySmallRDS",
      "Effect": "Deny",
      "Action": "rds:CreateDBInstance",
      "Resource": "*",
      "Condition": {
        "StringNotLike": {
          "rds:DatabaseClass": ["db.t3.*", "db.t4g.*"]
        }
      }
    },
    {
      "Sid": "DenyExpensiveServices",
      "Effect": "Deny",
      "Action": [
        "sagemaker:CreateEndpoint",
        "sagemaker:CreateTrainingJob",
        "sagemaker:CreateNotebookInstance",
        "redshift:CreateCluster"
      ],
      "Resource": "*"
    }
  ]
}
```

What it does:
- **EC2**: any instance type other than `t3`, `t3a` or `t4g` is refused.
- **RDS**: any database class other than `db.t3` or `db.t4g` is refused.
- **SageMaker / Redshift**: creating endpoints, training jobs, notebooks or clusters is refused.

Steps in the console (from the management account):
1. Organizations → **Policies** → **Service control policies** → **Enable** (once).
2. **Create policy** → name it `dev-cost-guardrails` → paste the JSON → **Create policy**.
3. Open the policy → **Targets** → **Attach** → select `OU Dev` → **Attach policy**.
4. Test from an account in OU Dev: launching a `t3.micro` works; launching an `m5.4xlarge` fails with an "explicit deny in a service control policy" error.

Tips:
- Test on a sandbox OU first; a broad Deny on Root can lock out every account.
- The management account is never affected, so testing there proves nothing.
- For spending limits in money (not service types), use **AWS Budgets** alongside SCPs: SCPs block *what* can be created, Budgets alert on *how much* is spent.

## HowTo: CLI credentials for an IAM user (classic way)

1. Console → **IAM → Users → `<user>` → Security credentials → Create access key** → "Command Line Interface (CLI)".
   Copy the Access key ID and Secret access key (the secret is shown only once).
2. Create a named profile and check it:
   ```bash
   aws configure --profile <profile>   # keys + default Region (e.g. eu-central-1) + output json
   export AWS_PROFILE=<profile>        # or pass --profile on each command
   aws sts get-caller-identity         # Arn should end in :user/<user>
   ```
3. Stored in `~/.aws/credentials` (keys) and `~/.aws/config` (Region, output). Never commit keys to Git; enable MFA on the user.

**Alternative (recommended): IAM Identity Center (SSO).** One sign-in for every account in the organization, no long-term keys on disk: you get temporary credentials through a role (STS under the hood).
Run `aws configure sso` once, then `aws sso login --profile <profile>` whenever the session expires.

## Getting help

Nobody memorises CLI commands. Remember the **pattern** and look up the rest.

```
aws <service> <verb>-<thing>
```
- Read-only verbs: `list-…`, `describe-…`, `get-…` (safe to run).
- Verbs that change things: `create-`, `delete-`, `put-`, `update-`, `run-`, `terminate-` (read twice before Enter).

**Ways to find a command**
| Method | How |
|---|---|
| Filter a service's help | `aws iam help \| grep -i user` · or open `aws iam help`, type `/user`, Enter (`n` next, `q` quit) |
| Auto-prompt (fastest) | `aws --cli-auto-prompt`, type `iam list` → live list of matching commands with descriptions, then their parameters. Always on: `export AWS_CLI_AUTO_PROMPT=on-partial` |
| Help for one command | `aws iam list-attached-user-policies help` → required parameters + **EXAMPLES** at the end |
| Online docs | Search "aws cli iam list users" → *AWS CLI Command Reference* page with examples |
| Start from the console | What you see in the console usually has a CLI twin: IAM → Users → `list-users`; a user's attached policies → `list-attached-user-policies` |
| Shell completion | `complete -C aws_completer aws` (Tab completes services/commands) |

Useful flags: `--output table` (readable), `--query '…'` (pick fields, JMESPath), `--region <r>` (most resources are per Region), `--profile <p>`.

### Getting help: IAM and Organizations (read-only commands)

**Who am I**
```bash
aws sts get-caller-identity
```

**Organization**
```bash
aws organizations describe-organization                 # org ID, management account
aws organizations list-roots                             # Root (r-xxxx)
aws organizations list-accounts                          # all accounts
aws organizations list-organizational-units-for-parent --parent-id <r-xxxx>   # OUs under Root
aws organizations list-policies --filter SERVICE_CONTROL_POLICY               # SCPs
```

**My permissions**
```bash
aws iam list-groups-for-user --user-name <user>
aws iam list-attached-user-policies --user-name <user>   # managed policies attached directly
aws iam list-user-policies --user-name <user>            # inline policies
aws iam list-attached-group-policies --group-name <group> # what the groups give
aws iam list-mfa-devices --user-name <user>
aws iam list-access-keys --user-name <user>
```

**IAM in the account**
```bash
aws iam list-users
aws iam list-groups
aws iam list-roles --query 'Roles[].RoleName'
aws iam get-account-summary                              # counts of users/roles/policies, root MFA
```

**Resources** (per Region unless noted)
```bash
aws resourcegroupstaggingapi get-resources --query 'ResourceTagMappingList[].ResourceARN'
aws s3 ls                                                # buckets (global)
aws ec2 describe-instances --query 'Reservations[].Instances[].[InstanceId,State.Name,InstanceType]' --output table
aws ec2 describe-vpcs --output table
aws lambda list-functions --query 'Functions[].FunctionName'
```
Console overview: **Resource Explorer** (search across Regions), **Billing → Bills** (which services cost money).

