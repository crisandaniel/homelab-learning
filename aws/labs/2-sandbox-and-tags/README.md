# Lab 2: Sandbox account, guardrails and tags

**The story:** I am about to build things in AWS for a few months. Before the first VPC I want
three things: a separate account where mistakes cannot hurt the main one, an alarm before the bill
surprises me, and a way to see at a glance what each resource is, which lab made it and whether
anything was left running.

**Concepts:** Organizations (OU, member account), IAM Identity Center (SSO, permission sets),
read-only access, AWS Budgets, SCPs that require tags, tag policies, tags and naming conventions,
finding resources by tag, cost allocation tags.
**Profiles:** `iam-daniel` (admin in the management account) for org-level steps; the new
`sandbox-admin` for everything inside the sandbox.
**Time:** 3 short sessions (A: steps 1–3, B: 4–6, C: 7–9). Step 8 needs a day's wait.
**Cost:** free (Organizations, Identity Center, SCPs, tag policies, up to 2 budgets and an empty
VPC cost nothing).

## The plan: what we do and why

**Session A: a safe place to work**
1. Create an OU and a sandbox account **in order to** keep experiments away from the main account
   and apply rules to all of them in one place.
2. Create two users, two groups and two permission sets in Identity Center (admin and read-only;
   AWS turns each permission set into an IAM role) **in order to** log in without long-term keys
   and let the AI mentor look but not touch.
3. Set up two CLI profiles **in order to** use those roles from the terminal and always know which
   account and rights a command runs with.

**Session B: guardrails**

4. Create a budget with alarms **in order to** find out about a cost early, not from the bill.
5. Attach a tag policy **in order to** define the allowed tag keys and values before anything is
   created, and refuse wrong ones (`Project`, `managed-by=manual`).
6. Attach an SCP **in order to** refuse any VPC or EC2 instance where `project` or `lab` is missing,
   which the tag policy alone does not catch.

**Session C: check that it works**

7. Create a VPC without tags, with a wrong value, then with correct tags **in order to** see both
   rules refuse the bad ones and find the good one by its tag.
8. Activate the cost allocation tags **in order to** see later how much each lab cost.
9. Tear down by tag **in order to** prove nothing was left running.

## Console or CLI?

Do the steps in the **console**: you see the options and learn what you are choosing. The CLI
version is there to copy, for quick checks, or to repeat a step. Only step 3 needs the terminal.
From the VPC lab on, things already seen once are written in Terraform. Button names can differ a
little, because AWS changes the console often.

- **Management account** (steps 1, 2, 4, 5, 6, 8): sign in as you do for `iam-daniel`.
- **Sandbox** (steps 7, 9): access portal → `arch-sandbox` → `AdministratorAccess`.
- Before you create or delete anything, look at the top right: right **account**, right **Region**?

In the terminal, before every command that creates or deletes something:
`aws sts get-caller-identity --profile <p>` and check the account ID is the one you expect.

---

## The convention (used in every lab from now on)

### Tags

| Key | Example | Why |
|---|---|---|
| `Name` | `arch-lab03-subnet-private-a` | what the console shows in lists |
| `project` | `arch-course` | everything from this course, across labs |
| `lab` | `03-nat` | teardown check and cost per lab |
| `owner` | `daniel` | who made it (matters once there are more people) |
| `managed-by` | `console` · `cli` · `terraform` · `cloudformation` | whether it is safe to change by hand |

Rules: keys in lowercase with dashes (except `Name`, which AWS uses as is), values short and
lowercase. Tags are case sensitive: `Project` and `project` are two different keys, and that is
the main thing a tag policy fixes.

### Names

```
<project>-lab<NN>-<component>[-<detail>][-<az>]
arch-lab03-vpc
arch-lab03-subnet-public-a
arch-lab05-sg-db
arch-lab05-role-ec2-read-s3
```

- Lowercase, dashes, no spaces. General to specific, so sorted lists keep a lab together.
- `<az>` is the letter of the Availability Zone (`a` = `eu-central-1a`), for things that live in one AZ
  and come in pairs, like subnets.
- `<component>` is the short type: `vpc`, `subnet`, `rtb`, `igw`, `nat`, `sg`, `ec2`, `alb`, `rds`,
  `role`, `policy`, `lambda`.
- **Things that stay across labs** have no lab number: `sandbox-require-tags`, `arch-monthly-100`.
- **S3 buckets**: the name must be unique across all AWS customers, so add a random ending:
  `arch-lab06-s3-uploads-7f3k`. Bucket names are visible to others: no personal data in them.
- **Name tag or real name?** For a VPC, subnet or EC2 instance the name is only the `Name` tag and
  you can change it any time. For a security group, IAM role or S3 bucket it is fixed at creation;
  a new name means making it again. Think before you click on those.
- The name is for people. For searching and costs use the tags, not parts of the name.

### Descriptions

Wherever AWS has a description field (security groups and their rules, IAM roles and policies,
Lambda functions...) write **why** it exists, not what it is:
`"DB accepts Postgres only from the app servers"`, not `"security group for db"`.

---

## Session A: the sandbox account

### Step 1: OU and account
- **Goal:** an OU `sandbox` under Root and a new account `arch-sandbox` inside it.
- **Concept:** a member account is a fully separate container: own resources, own bill line,
  limited by SCPs. The management account (where `iam-daniel` lives) should hold no workloads.
- **Done when:** `list-accounts-for-parent` on the OU shows `arch-sandbox` as `ACTIVE`.

**Console** → **AWS Organizations → AWS accounts**:
1. Tick **Root** → **Actions → Organizational unit → Create new** → name `sandbox`.
2. **Add an AWS account → Create an AWS account** → name `arch-sandbox`, an unused email
   (`you+aws-sandbox@gmail.com` works), leave the IAM role name as it is.
3. Wait until the account appears, tick it → **Actions → AWS account → Move** → `sandbox`.

| Option | Choose | Why not the other |
|---|---|---|
| Create / invite an account | Create | Invite is for an account that already exists |
| IAM role name | default `OrganizationAccountAccessRole` | it is the way in from the management account; tools and docs expect this name |
| Where the account sits | OU `sandbox` | directly under Root, policies on the OU would not reach it |

**Same thing in CLI** (reference, nobody types this from memory):

```bash
export AWS_PROFILE=iam-daniel
ROOT_ID=$(aws organizations list-roots --query 'Roots[0].Id' --output text)
aws organizations create-organizational-unit --parent-id $ROOT_ID --name sandbox
# The email must be unused by any AWS account; plus-addressing works: you+aws-sandbox@gmail.com
aws organizations create-account --email <you+aws-sandbox@...> --account-name arch-sandbox
aws organizations list-create-account-status --states SUCCEEDED   # wait until it shows up
aws organizations list-accounts --query 'Accounts[].[Name,Id,Status]' --output table
OU_ID=$(aws organizations list-organizational-units-for-parent --parent-id $ROOT_ID \
  --query "OrganizationalUnits[?Name=='sandbox'].Id" --output text)
aws organizations move-account --account-id <sandbox-id> \
  --source-parent-id $ROOT_ID --destination-parent-id $OU_ID
aws organizations list-accounts-for-parent --parent-id $OU_ID --output table
```

Write the sandbox account ID somewhere you can copy it from; you will need it often.

### Step 2: Identity Center: users, groups, permission sets
- **Goal:** sign in to the sandbox as admin through SSO, and have a separate read-only access
  for the AI mentor.
- **Concept:** a **permission set** is a role template; assigning it to a user on an account
  creates a role there. No long-term keys: `aws sso login` gives temporary credentials.
- **Done when:** both permission sets show **Provisioned**, and in the AWS access portal each user
  sees `arch-sandbox` with only its own role.

A permission set alone is only a list of rights. The **assignment** connects three things:

| Who (user → group) | Where | What |
|---|---|---|
| `sandbox-admin` → `sandbox-ou-admin-grp` | `arch-sandbox` | `AdministratorAccess` |
| `sandbox-ro` → `sandbox-ou-readonly-grp` | `arch-sandbox` | `ReadOnlyAccess` |

Do not sign in with the email of the `arch-sandbox` account: that is its root user, for
emergencies only.

**Console** (management account) → **IAM Identity Center**:
1. **Enable** it, if it is not enabled. Check the Region first; it is hard to change later.
2. **Groups → Create group**: `sandbox-ou-admin-grp` and `sandbox-ou-readonly-grp`.
3. **Users → Add user**: `sandbox-admin` and `sandbox-ro`, each with its own email
   (plus-addressing works), each added to **its own group only**. Accept both email invitations,
   set a password and MFA.
4. **Permission sets → Create**: predefined `AdministratorAccess`, session 8 h. Repeat for
   predefined `ReadOnlyAccess`. They show **Not provisioned**: normal, nothing uses them yet.
5. **Assign them.** Use **AWS accounts** in the Identity Center menu, not the page with the same
   name in AWS Organizations. Tick `arch-sandbox` → **Assign users or groups** → tab **Groups**:
   - first time: `sandbox-ou-admin-grp` + `AdministratorAccess` → Submit
   - second time: `sandbox-ou-readonly-grp` + `ReadOnlyAccess` → Submit

   Not both groups in one go: every group you tick gets every permission set you tick.
6. **Check:** both permission sets are now **Provisioned**. Then find the portal link: Identity
   Center → **Settings** (or the summary on the **Dashboard**) → **AWS access portal URLs**. There
   are three addresses for the same portal; use the **IPv4-only** one, the short one that ends in
   `.awsapps.com/start`. The **Primary Region** is on the same page; step 3 asks for it. Sign in
   with each user (the second one in a private window).

The assignment is on the **account**, not on the OU, even if the group name says `ou`. A new account
in the OU needs its own assignment.

| Option | Choose | Why not the other |
|---|---|---|
| Organization / account instance | Organization | an account instance cannot give access to AWS accounts |
| Assign to groups / users | Groups | rights stay on the group; when people come or go you only change who is in it |
| Two users / one user with both roles | Two users | with one user, a single login opens both roles, so read-only is only a promise |
| Predefined / custom permission set | Predefined | custom is for exact permissions; not needed yet |
| `ReadOnlyAccess` / `ViewOnlyAccess` | `ReadOnlyAccess` | ViewOnly shows lists but few details. ReadOnly can also read data (S3 files), so keep nothing private in the sandbox |
| Session duration | 8 h | the default 1 h means logging in again all day; fine for a sandbox, too long for production |

### Step 3: CLI profiles
- **Goal:** profiles `sandbox-admin` (you) and `sandbox-ro` (the mentor uses only this one).
- **Done when:** both return the sandbox account ID; `sandbox-ro` cannot create anything.

**What a profile is:** a name for "this account + this role + this Region", saved in
`~/.aws/config`. You configure it once, then pick it by name.

**1. Create the profiles** (step 2 must be done: you need the portal URL). Two users means two
logins, so each profile gets **its own SSO session name**:

```bash
aws configure sso --profile sandbox-admin
#   SSO session name:        sandbox-admin
#   SSO start URL:           https://<your-portal>.awsapps.com/start   (step 2, point 6)
#   SSO region:              <Primary Region of Identity Center>
#   SSO registration scopes: Enter (keep the default)
#   the browser opens → sign in as sandbox-admin → Allow
#   account: arch-sandbox, role: AdministratorAccess
#   default Region: <lab Region>, output: json

aws configure sso --profile sandbox-ro
#   SSO session name: sandbox-ro (a new one), same URL and Region
#   the browser opens → sign in as sandbox-ro, role: ReadOnlyAccess
```

The browser remembers the last user. Before the second login, sign out of the portal or open the
link in a private window, otherwise `sandbox-ro` is logged in as `sandbox-admin`.

The result in `~/.aws/config` (no keys in it; `sandbox-ro` has the same two blocks):

```ini
[sso-session sandbox-admin]
sso_start_url = https://<your-portal>.awsapps.com/start
sso_region = <Primary Region of Identity Center>
sso_registration_scopes = sso:account:access

[profile sandbox-admin]
sso_session = sandbox-admin
sso_account_id = <sandbox-id>
sso_role_name = AdministratorAccess
region = <lab Region>
output = json
```

**2. Use a profile**

| How | Example | When |
|---|---|---|
| per command | `aws s3 ls --profile sandbox-admin` | one command; the safest, you see it in the line |
| per terminal | `export AWS_PROFILE=sandbox-admin` | a whole lab session; ends when you close the terminal |
| neither | `aws s3 ls` | uses `default`; avoid it, easy to hit the wrong account |

`--profile` wins over `AWS_PROFILE`. Back to normal: `unset AWS_PROFILE`.

**3. Log in and check**

```bash
aws sso login --profile sandbox-admin            # again when it expires
aws sso login --profile sandbox-ro               # separate login, other user
aws configure list-profiles                      # which profiles exist
aws configure list                               # which one is active now, and from where
aws sts get-caller-identity --profile sandbox-admin
aws sts get-caller-identity --profile sandbox-ro
aws s3 mb s3://arch-lab02-should-fail-$RANDOM --profile sandbox-ro   # expect AccessDenied
```

**If something is wrong**
- `Token has expired` → `aws sso login --profile <profile>`.
- The role you want is not in the list, or `sandbox-admin` shows `ReadOnlyAccess` → the browser was
  signed in as the other user. Fix the role, then log in again in a new private window:
  ```bash
  aws configure set sso_role_name AdministratorAccess --profile sandbox-admin
  aws sso login --profile sandbox-admin --no-browser     # open the printed link in the private window
  ```
- Wrong account → `echo $AWS_PROFILE`, and check that `AWS_ACCESS_KEY_ID` is not set in the
  terminal: keys set there win over `AWS_PROFILE`.

Tell the mentor when `sandbox-ro` works.

---

## Session B: guardrails

### Step 4: Budget with three alarms
- **Goal:** one monthly cost budget of $100 for the whole organization, emails at $10, $50, $100
  actual and at $100 forecasted.
- **Concept:** a budget only **alerts**, it does not stop anything. Created in the management
  account, it sees the cost of every account in the organization. Alerts are checked a few times
  a day, so they are an early warning, not a real-time cut-off.
- **Done when:** `describe-budgets` shows the budget and the email arrives for the confirmation
  (if any) or the budget page shows 4 alert thresholds.

Console (`iam-daniel`, management account) → **Billing and Cost Management → Budgets → Create
budget** → *Customize* → *Cost budget* → name `arch-monthly-100`, monthly, fixed $100 →
thresholds: 10% actual, 50% actual, 100% actual, 100% forecasted → your email.

| Option | Choose | Why not the other |
|---|---|---|
| Template / customize | Customize | templates do not let you set all four thresholds up front |
| Cost / usage budget | Cost | usage counts hours or GB; you care about dollars |
| Fixed / planned / auto-adjusting | Fixed | auto-adjusting follows past spending, so the limit grows with your mistakes |
| Scope | All AWS services | a filter could hide the one service you forgot |
| Budget actions | none | they can stop things automatically, but need extra IAM roles; alerts are enough here |

Check from the CLI:

```bash
aws budgets describe-budgets --account-id <management-id> --profile iam-daniel \
  --query 'Budgets[].[BudgetName,BudgetLimit.Amount]' --output table
```

### Step 5: Tag policy: which keys and which values
- **Goal:** a tag policy on the `sandbox` OU that fixes the spelling and the allowed values of
  `project`, `lab`, `owner` and `managed-by`.
- **Concept:** a **tag policy** says *how* tags must look. `tag_key` fixes the spelling, `tag_value`
  lists the allowed values (`*` is a wildcard: `0*` accepts `02-sandbox`), `enforced_for` refuses
  wrong tags on those resource types; without it the policy only reports them. It does **not**
  refuse a resource with a **missing** tag; the SCP in step 6 does that. Two tools, two jobs.
- **Done when:** the policy is attached to the OU (test comes in step 7). It can take some minutes
  to work. What really applies in the account:
  `aws organizations describe-effective-policy --policy-type TAG_POLICY --profile sandbox-ro`
  (`{}` means nothing yet).

`policies/tag-policy.json`:

```json
{
  "tags": {
    "project": {
      "tag_key": {"@@assign": "project"},
      "tag_value": {"@@assign": ["arch-course"]},
      "enforced_for": {"@@assign": ["ec2:vpc", "ec2:instance"]}
    },
    "lab": {
      "tag_key": {"@@assign": "lab"},
      "tag_value": {"@@assign": ["0*", "1*"]},
      "enforced_for": {"@@assign": ["ec2:vpc", "ec2:instance"]}
    },
    "owner": {
      "tag_key": {"@@assign": "owner"},
      "tag_value": {"@@assign": ["daniel"]},
      "enforced_for": {"@@assign": ["ec2:vpc", "ec2:instance"]}
    },
    "managed-by": {
      "tag_key": {"@@assign": "managed-by"},
      "tag_value": {"@@assign": ["console", "cli", "terraform", "cloudformation"]},
      "enforced_for": {"@@assign": ["ec2:vpc", "ec2:instance"]}
    }
  }
}
```

A new project or owner means adding the value here first. That is the point: the list of allowed
values lives in one place.

**Console** → **AWS Organizations → Policies → Tag policies**:
1. **Enable tag policies**, if it is not enabled.
2. **Create policy** → name `sandbox-tag-spelling` → **JSON** tab → paste the policy above.
   Then open the **Visual editor** to see the same rules as a form.
3. Open the policy → **Targets → Attach** → OU `sandbox`.

| Option | Choose | Why not the other |
|---|---|---|
| Visual editor / JSON | JSON to create, visual to read | clicking four keys takes longer, and the JSON stays in git |
| Prevent noncompliant operations (`enforced_for`) | on, for VPC and instance | off only reports; on for everything could block things you do not expect |
| Attach to Root / OU / account | OU | Root would hit every account; on the account, the next sandbox account would not get it |

**Same thing in CLI** (reference, nobody types this from memory):

```bash
export AWS_PROFILE=iam-daniel
# set again, in case this is a new terminal:
ROOT_ID=$(aws organizations list-roots --query 'Roots[0].Id' --output text)
OU_ID=$(aws organizations list-organizational-units-for-parent --parent-id $ROOT_ID \
  --query "OrganizationalUnits[?Name=='sandbox'].Id" --output text)
aws organizations list-roots --query 'Roots[0].PolicyTypes'      # tag policies enabled?
# if TAG_POLICY is missing from the Root's PolicyTypes:
# aws organizations enable-policy-type --root-id $ROOT_ID --policy-type TAG_POLICY
aws organizations create-policy --type TAG_POLICY --name sandbox-tag-spelling \
  --description "One spelling for the lab tags so filters and cost reports match" \
  --content file://policies/tag-policy.json
aws organizations attach-policy --policy-id <p-xxxx> --target-id $OU_ID
```

### Step 6: SCP: no VPC or instance without `project` and `lab` tags
- **Goal:** in the sandbox OU, creating a VPC or launching an EC2 instance without the `project`
  and `lab` tags is refused.
- **Concept:** an **SCP** can **require** tags at creation, by denying the request when a tag is
  missing (`aws:RequestTag/<key>` is `Null`). It applies to the whole OU, even to admins.
  Only these two actions are covered, on purpose: enough to catch the expensive mistakes without
  getting in the way of every small resource.
- **Done when:** the policy is attached to the `sandbox` OU (test comes in step 7).

`policies/require-tags-scp.json`:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "DenyUntaggedVpcAndInstance",
      "Effect": "Deny",
      "Action": ["ec2:CreateVpc", "ec2:RunInstances"],
      "Resource": ["arn:aws:ec2:*:*:vpc/*", "arn:aws:ec2:*:*:instance/*"],
      "Condition": { "Null": { "aws:RequestTag/project": "true" } }
    },
    {
      "Sid": "DenyMissingLabTag",
      "Effect": "Deny",
      "Action": ["ec2:CreateVpc", "ec2:RunInstances"],
      "Resource": ["arn:aws:ec2:*:*:vpc/*", "arn:aws:ec2:*:*:instance/*"],
      "Condition": { "Null": { "aws:RequestTag/lab": "true" } }
    }
  ]
}
```

Two statements because conditions inside one statement are AND-ed: one statement with both keys
would deny only when **both** tags are missing.

**Console** → **AWS Organizations → Policies → Service control policies**:
1. **Enable service control policies**, if it is not enabled.
2. **Create policy** → name `sandbox-require-tags`, the description from the CLI version below →
   replace the JSON with the policy above.
3. Open the policy → **Targets → Attach** → OU `sandbox`.

| Option | Choose | Why not the other |
|---|---|---|
| Deny / allow statements | Deny | an allow list blocks every service you forget to add |
| `FullAWSAccess` (already attached) | **leave it** | an SCP never gives rights, it only sets the limit; without it everything in the OU is denied |
| Attach to Root / OU | OU | test limits on the sandbox first |

**Same thing in CLI** (reference, nobody types this from memory):

```bash
export AWS_PROFILE=iam-daniel
aws organizations list-roots --query 'Roots[0].PolicyTypes'      # SCPs enabled?
# if SERVICE_CONTROL_POLICY is missing:
# aws organizations enable-policy-type --root-id $ROOT_ID --policy-type SERVICE_CONTROL_POLICY
aws organizations create-policy --type SERVICE_CONTROL_POLICY --name sandbox-require-tags \
  --description "Every VPC and instance in sandbox must say which project and lab made it" \
  --content file://policies/require-tags-scp.json
aws organizations attach-policy --policy-id <p-xxxx> --target-id $OU_ID
aws organizations list-policies-for-target --target-id $OU_ID --filter SERVICE_CONTROL_POLICY
```

---

## Session C: tags in practice and teardown

### Step 7: Create a tagged resource, find it by tag
- **Goal:** an empty VPC in the sandbox: refused without tags, refused with a wrong value, created
  with correct tags.
- **Concept:** **tag on create** (`--tag-specifications`) vs tagging afterwards; the Resource
  Groups Tagging API finds everything with a tag in a Region, whatever the service. An empty VPC
  is free and AWS adds a default route table, NACL and security group to it (untagged).
- **Done when:** the untagged attempt fails with an explicit deny from the SCP, the wrong value
  fails with a tag policy error, and
  `get-resources` lists the tagged VPC.

**Console** (sandbox) → **VPC → Your VPCs → Create VPC**. Try it three times:
1. No tags → refused by the SCP.
2. All the tags, but `managed-by` = `manual` → refused by the tag policy.
3. Correct tags → created: `Name` = `arch-lab02-test-vpc`, `project` = `arch-course`,
   `lab` = `02-sandbox`, `owner` = `daniel`, `managed-by` = `console`.

| Option | Choose | Why not the other |
|---|---|---|
| VPC only / VPC and more | VPC only | "and more" also makes subnets, route tables and maybe a NAT Gateway, which costs money every hour |
| IPv4 CIDR: manual / IPAM | manual, `10.99.0.0/16` | IPAM hands out ranges across many accounts; too much for one VPC |
| IPv6 CIDR | none | not needed for this test |
| Tenancy: default / dedicated | Default | dedicated puts instances on hardware only you use, and costs much more |
| Anything else | leave the default | not needed for this test |

Then find it: **Resource Groups & Tag Editor → Tag Editor**, Region = lab Region, resource types =
All, tag `project` = `arch-course`. You can also edit tags in bulk from there.

**Same thing in CLI** (reference, nobody types this from memory):

```bash
export AWS_PROFILE=sandbox-admin
aws sts get-caller-identity                      # sandbox account?

aws ec2 create-vpc --cidr-block 10.99.0.0/16     # expect: explicit deny in a service control policy

# all tags present, but "manual" is not an allowed value; expect: a tag policy error
aws ec2 create-vpc --cidr-block 10.99.0.0/16 --tag-specifications \
  'ResourceType=vpc,Tags=[{Key=Name,Value=arch-lab02-test-vpc},{Key=project,Value=arch-course},{Key=lab,Value=02-sandbox},{Key=owner,Value=daniel},{Key=managed-by,Value=manual}]'

aws ec2 create-vpc --cidr-block 10.99.0.0/16 --tag-specifications \
  'ResourceType=vpc,Tags=[{Key=Name,Value=arch-lab02-test-vpc},{Key=project,Value=arch-course},{Key=lab,Value=02-sandbox},{Key=owner,Value=daniel},{Key=managed-by,Value=cli}]'

aws resourcegroupstaggingapi get-resources --tag-filters Key=lab,Values=02-sandbox \
  --query 'ResourceTagMappingList[].ResourceARN'
aws resourcegroupstaggingapi get-resources --tag-filters Key=project,Values=arch-course \
  --query 'ResourceTagMappingList[].ResourceARN'
```

### Step 8: Cost allocation tags (next day)
- **Goal:** `project` and `lab` usable as filters in Cost Explorer.
- **Concept:** tags show up in billing only after they are **activated** in the management account,
  and only for costs from that moment on. Keys appear in the list up to 24 h after first use.
- **Done when:** both keys show `Active`.

**Console** (`iam-daniel`) → **Billing and Cost Management → Cost Allocation Tags** (in the menu
under *Cost Organization*) → find `project` and `lab` with **Type = Resource** → tick both →
**Activate**. Not in the list yet? Come back the next day, and keep the test VPC until then (it is
free). Later in **Cost Explorer**: *Group by → Tag → lab*.

| Option | Choose | Why not the other |
|---|---|---|
| Type Resource / Account | Resource | your tags are on resources (VPC, EC2); Account means tags put on the AWS account itself |
| `aws:createdBy` | leave inactive | made by AWS, shows who created a resource; not needed here |
| Backfill tags | skip | applies tags to past costs; there are none yet |

### Step 9: Teardown
- **Goal:** nothing from this lab is left except what stays on purpose.
- **Done when:** `get-resources` for `lab=02-sandbox` returns an empty list.

**Console** (sandbox): **Tag Editor** → tag `lab` = `02-sandbox` → see what is left. Then **VPC →
Your VPCs** → tick `arch-lab02-test-vpc` → **Actions → Delete VPC**, and search by tag again.
Do not delete the VPC without a name: that is the default one AWS made.

**Same thing in CLI** (reference, nobody types this from memory):

```bash
export AWS_PROFILE=sandbox-admin
VPC_ID=$(aws ec2 describe-vpcs --filters Name=tag:lab,Values=02-sandbox \
  --query 'Vpcs[0].VpcId' --output text)
aws ec2 delete-vpc --vpc-id $VPC_ID              # its default route table, NACL and SG go with it
aws resourcegroupstaggingapi get-resources --tag-filters Key=lab,Values=02-sandbox \
  --query 'ResourceTagMappingList[].ResourceARN'   # expect []
```

The tag API can list a deleted resource for a short while; run it again after a minute if needed.

**Stays on purpose** (free, used by every next lab): the `sandbox` OU and `arch-sandbox` account,
Identity Center with its users, groups and permission sets, the budget, the SCP, the tag policy, the cost
allocation tags.

**From now on, every lab ends with the same check:**

```bash
aws resourcegroupstaggingapi get-resources --tag-filters Key=lab,Values=<NN-name> \
  --query 'ResourceTagMappingList[].ResourceARN' --profile sandbox-admin
```

plus the Billing page for the next day or two.
