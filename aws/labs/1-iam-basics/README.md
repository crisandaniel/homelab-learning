# Lab 1: IAM basics

**Why:** almost every "it doesn't work" in AWS is a permissions problem. Reading an `AccessDenied`
and knowing which policy to fix is a daily skill.
**Concepts:** implicit deny, users, groups, AWS vs customer managed policies, resource ARNs,
list vs read, policy versions, inline policies, explicit deny, roles and trust policies, STS,
resource-based (bucket) policies, permissions boundaries, policy simulator, access key lifecycle,
cleanup order.
**Prerequisites:** CLI profile `iam-daniel` for my admin user (see `../../notes/organizations-and-accounts.md`).
**Time box:** 3 sessions of 30–45 min (A: steps 0–4, B: 5–7, C: 8–10).
**Cost:** free (IAM is free; a few tiny S3 objects cost nothing noticeable).

## The scenario

A small company keeps two kinds of files in one S3 bucket:

```
s3://<bucket>/
├── reports/q1.txt      → everyone in the team may read
└── hr/salaries.txt     → only HR may read
```

People:

| Who | Role in the story | Should be able to |
|---|---|---|
| me (`iam-daniel` profile) | admin | everything |
| `iamlab-alice` | developer | read `reports/`; read `hr/` **only by switching to the HR role** |
| `iamlab-bob` | contractor | see the file list, but read **nothing** |

Naming: everything I create starts with `iamlab-`, so cleanup is easy to find. Bucket names are
global: use something like `iamlab-<my initials>-<random digits>`.

**Before every create/delete command:** `aws sts get-caller-identity` must show my personal
account. Work profiles never touch this lab.

---

## Session A

### Step 0: Know where I am
- **Goal:** confirm which identity, account and Region the CLI uses; pick a Region for the lab.
- **Concept:** profiles; a request is always made *by someone, in some account, in some Region*.
- **Predict:** what changes in the output of `get-caller-identity` if I switch profile?
- **Done when:** the command shows my admin user in my personal account, and I know my lab Region.

<details><summary>Hint 1</summary>

`AWS_PROFILE`, `aws configure get region --profile iam-daniel`.
</details>

### Step 1: Create the resource
- **Goal:** a bucket with `reports/q1.txt` and `hr/salaries.txt` (any small text).
- **Concept:** S3 is **private by default**: only the account (through identities it allows) can
  touch it. Block Public Access stays on.
- **Predict:** could someone with no AWS account open `https://<bucket>.s3.amazonaws.com/reports/q1.txt`?
- **Done when:** I can list both objects as admin, and the public URL answers `AccessDenied`.

<details><summary>Hint 1</summary>

`aws s3 mb`, `aws s3 cp`, `aws s3 ls --recursive`. Test the URL with `curl -i`.
</details>

### Step 2: A user with no permissions
- **Goal:** create `iamlab-alice` with an access key and a CLI profile `iamlab-alice`. Attach nothing.
- **Concept:** **implicit deny**: a new identity can do nothing until something allows it.
- **Predict:** what does `aws s3 ls --profile iamlab-alice` return? And `aws sts get-caller-identity`
  with the same profile? (One of them works. Why?)
- **Done when:** S3 listing fails with `AccessDenied` while `get-caller-identity` works.

<details><summary>Hint 1</summary>

`aws iam create-user`, `aws iam create-access-key`, then `aws configure --profile iamlab-alice`.
</details>
<details><summary>Hint 2</summary>

`get-caller-identity` needs no permission: AWS always lets you ask "who am I".
</details>

### Step 3: Permissions through a group
- **Goal:** group `iamlab-readers` with the AWS managed policy `AmazonS3ReadOnlyAccess`; add Alice.
- **Concept:** give permissions to **groups**, not users; **AWS managed policies** are ready-made
  and broad. IAM changes can take a few seconds to apply (eventual consistency).
- **Predict:** after this, can Alice read `hr/salaries.txt`? Can she read buckets of **other**
  people in the account?
- **Done when:** Alice reads both files. (Yes, that is the problem the next step fixes.)

<details><summary>Hint 1</summary>

`aws iam create-group`, `attach-group-policy` (policy ARN starts with `arn:aws:iam::aws:policy/`),
`add-user-to-group`.
</details>

### Step 4: Least privilege with my own policy (create, then edit)
- **Goal:**
  1. Write `policies/readers.json` (customer managed policy `iamlab-readers-policy`): list the lab
     bucket, read only `reports/*`. Attach it to the group and **detach** the AWS managed one.
  2. Edit it: also allow reading a new prefix `public/*` (upload a file there first). Make the
     change as a **new policy version**.
- **Concept:** **customer managed policies**; bucket ARN (`arn:aws:s3:::bucket`) vs object ARN
  (`arn:aws:s3:::bucket/reports/*`); **list and read are different permissions**; policy
  **versions** (max 5, one default; rollback = change the default).
- **Predict:** with only my policy, will Alice still *see* `hr/salaries.txt` in the listing?
  Will she be able to download it?
- **Done when:** Alice lists the bucket, reads `reports/q1.txt` and `public/…`, and gets
  `AccessDenied` on `hr/salaries.txt`. `list-policy-versions` shows two versions.

<details><summary>Hint 1</summary>

Two statements: one for `s3:ListBucket` on the bucket, one for `s3:GetObject` on the objects.
</details>
<details><summary>Hint 2: skeleton</summary>

```json
{
  "Version": "2012-10-17",
  "Statement": [
    { "Effect": "Allow", "Action": "s3:ListBucket", "Resource": "arn:aws:s3:::<bucket>" },
    { "Effect": "Allow", "Action": "s3:GetObject",  "Resource": "arn:aws:s3:::<bucket>/reports/*" }
  ]
}
```
`aws iam create-policy --policy-document file://policies/readers.json`, then
`create-policy-version --set-as-default` for the edit.
</details>

---

## Session B

### Step 5: Explicit deny beats allow
- **Goal:** create `iamlab-bob` (with a profile), add him to `iamlab-readers`, then give **him only**
  an **inline** policy that denies `s3:GetObject` on the whole bucket.
- **Concept:** **explicit Deny always wins** over any Allow; **inline** policies live inside one
  identity (deleted with it).
- **Predict:** Bob is in the same group as Alice. What can he list? What can he read?
- **Done when:** Bob lists the bucket but every download fails; Alice is unaffected.

<details><summary>Hint 1</summary>

`aws iam put-user-policy` (inline) vs `attach-user-policy` (managed).
</details>

### Step 6: A role for HR
- **Goal:** role `iamlab-hr-reader` that can read `hr/*`. Its **trust policy** lets only Alice
  assume it. Alice assumes it and reads the salaries file; Bob tries and fails.
- **Concept:** a role = permissions without long-term credentials; **trust policy** (who may assume)
  vs **permissions policy** (what the role may do); **STS** returns temporary keys + session token;
  while in the role, Alice has **only** the role's permissions.
- **Predict:** in the role, can Alice still read `reports/q1.txt`? Does Alice need an
  `sts:AssumeRole` permission of her own, given the trust policy names her? (Check after.)
- **Done when:** with the role, `hr/salaries.txt` downloads; Bob's `assume-role` returns
  `AccessDenied`.

<details><summary>Hint 1</summary>

`aws iam create-role --assume-role-policy-document file://policies/hr-trust.json`, then
`put-role-policy` for its permissions.
</details>
<details><summary>Hint 2</summary>

Easiest way to use it: a CLI profile with `role_arn` and `source_profile = iamlab-alice` in
`~/.aws/config`. Or call `aws sts assume-role` by hand and look at the three values it returns.
</details>
<details><summary>Hint 3: the trust policy</summary>

```json
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Principal": { "AWS": "arn:aws:iam::<account-id>:user/iamlab-alice" },
    "Action": "sts:AssumeRole"
  }]
}
```
</details>

### Step 7: The resource has a say too (bucket policy)
- **Goal:** a **bucket policy** that denies `s3:GetObject` on `hr/*` to everyone **except** the
  HR role.
- **Concept:** **resource-based policies**; identity and resource policies are evaluated together;
  conditions (`aws:PrincipalArn`). Even an admin is blocked by an explicit Deny.
- **Predict:** can **I, the admin**, still read `hr/salaries.txt` afterwards? Can I still delete
  the bucket policy?
- **Done when:** only the HR role reads `hr/salaries.txt`; my admin user gets `AccessDenied` on it.

<details><summary>Hint 1</summary>

`Effect: Deny`, `Principal: "*"`, condition `StringNotEquals` on `aws:PrincipalArn` = the role ARN.
`aws s3api put-bucket-policy`.
</details>

---

## Session C

### Step 8 (optional): Permissions boundary
- **Goal:** give Bob `AmazonS3FullAccess` directly, plus a **permissions boundary** that allows only
  `s3:ListBucket` and `s3:PutObject` on `uploads/*` in the lab bucket.
- **Concept:** a boundary is a **ceiling**: effective permissions = policies ∩ boundary.
- **Predict:** can Bob now upload to `uploads/`? Delete it? Create a new bucket?
- **Done when:** upload to `uploads/` works; delete and `mb` fail.

### Step 9: Test without touching anything, then turn a key off
- **Goal:**
  1. Ask IAM, **without running the action**, whether Alice may `s3:DeleteObject` on
     `reports/q1.txt` and `s3:GetObject` on `hr/salaries.txt`.
  2. Deactivate Alice's access key, check her profile stops working, reactivate it.
- **Concept:** **policy simulator**; access key status and rotation (two keys max per user;
  create new → switch → deactivate old → delete).
- **Done when:** the simulator answers `implicitDeny` / `explicitDeny` / `allowed` as I predicted;
  Alice fails with an inactive key and works again after reactivation.

<details><summary>Hint 1</summary>

`aws iam simulate-principal-policy`, `aws iam update-access-key --status Inactive`.
</details>

### Step 10: Clean up
- **Goal:** delete everything `iamlab-*`: users, keys, group, policies (all versions), role, bucket
  policy, objects, bucket. Remove the lab profiles from `~/.aws/credentials` and `~/.aws/config`.
- **Concept:** **dependencies decide the order**: IAM refuses to delete a user that still has keys,
  group memberships or policies; a managed policy with extra versions; a bucket that is not empty.
- **Predict:** what error do I get if I try to delete Alice first?
- **Done when:** these return nothing with `iamlab`:
  `aws iam list-users`, `list-groups`, `list-roles`, `list-policies --scope Local`, `aws s3 ls`.

<details><summary>Hint 1: an order that works</summary>

keys → group memberships → inline and attached policies → users → group → role policies → role →
non-default policy versions → policies → bucket (`aws s3 rb --force`).
</details>

---

## My prediction (before)

## What actually happened

## What broke and why
