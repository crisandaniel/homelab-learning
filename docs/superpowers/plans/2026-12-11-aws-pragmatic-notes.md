# AWS pragmatic notes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Switch the AWS track to free-order topics that each end in one pragmatic note, and write the first note (IAM, Organizations, IAM Identity Center, SCPs) from what the learner already did.

**Architecture:** Documentation only. Track rules live in `aws/AGENTS.md`, the overview in `aws/README.md`, the note skeleton in `aws/templates/note.md`. Evidence comes from zsh history, read-only CloudTrail queries and `aws/labs/1-iam-basics`.

**Tech Stack:** Markdown, Mermaid, AWS CLI v2 (read-only calls), zsh.

**Spec:** `docs/superpowers/specs/2026-12-11-aws-pragmatic-notes-design.md`

## Global Constraints

- Repo files in English, simple and clear. Chat in Romanian.
- No exam content: no exam checklists, no "exam traps".
- Agent runs **read-only** AWS commands only (`list`, `get`, `describe`, `lookup-events`, `sts get-caller-identity`), with `--profile course`, after confirming the account is the personal one.
- Never copy secrets (access keys, secret keys, session tokens, passwords) into any file.
- Never start a line with `Q:` or `A:` in these files (AnkiOps).
- No commits by the agent: propose the commit message; the learner commits.

## Review Focus

- History lines containing secrets (`aws configure set aws_secret_access_key ...`, exported keys): must be dropped, not redacted into the note. Check: grep the note for `AKIA`, `ASIA`, `secret`, `token`.
- `course` profile resolving to a work account: stop before any CloudTrail query. Check: `sts get-caller-identity` account ID matches the one the learner confirms.
- zsh history without timestamps: time-window filtering is impossible; fall back to "all `aws` lines" and ask the learner which belong to the topic.
- Real account IDs, emails and ARNs in the note: replace with placeholders (`111122223333`, `example.com`), as the existing note does.
- Failed attempts: dropped unless the failure is the point (an expected `AccessDenied` goes in the "What works / what doesn't" table).

---

### Task 1: Track rules, overview and note template

**Files:**
- Modify: `aws/AGENTS.md` (sections "Map", "Creating labs" → replaced by "Session flow" and "Notes")
- Modify: `aws/README.md` (sections "How it is organised", "Notes", "Labs")
- Create: `aws/templates/note.md`

**Interfaces:**
- Produces: the 8 note headings, in this order, used by Task 3:
  `What it is` · `Diagram` · `Use cases` · `Why this and not ...` · `Setup` · `Actor` · `What works / what doesn't` · `Cleanup`

- [ ] **Step 1:** In `aws/AGENTS.md` keep "Context" as is; replace "Map" and "Creating labs" with: session flow (explain in chat → learner does setup → learner predicts and runs the actor checks → agent writes the note → cleanup), capture rules (zsh history window, CloudTrail `lookup-events`, screenshots on request), tiny apps in `apps/` (agent-written, created on first need), non-goals (exam, latency, advanced security).
- [ ] **Step 2:** In `aws/README.md`: describe the free-order topic flow and the note format; keep the notes table; mark `labs/` as the older format (lab 1 stays as is).
- [ ] **Step 3:** Create `aws/templates/note.md` with the 8 headings and one comment line each saying what goes there.
- [ ] **Step 4: Verify**
  Run: `grep -n "exam" aws/AGENTS.md aws/README.md aws/templates/note.md` → only lines that say exam prep is out of scope.
  Run: `grep -c "^## " aws/templates/note.md` → `8`.

### Task 2: Collect evidence (read-only)

**Files:**
- Create (scratchpad only, not in repo): `iam-history.txt`, `iam-cloudtrail.json`

- [ ] **Step 1:** Check zsh history format: `head -3 ~/.zsh_history`. Lines starting with `: <epoch>:0;` have timestamps.
- [ ] **Step 2:** Extract `aws` commands (sso, sts, iam, organizations, sso-admin, identitystore, s3 checks) to the scratchpad; drop lines with secrets before saving.
- [ ] **Step 3:** `aws sts get-caller-identity --profile course`; ask the learner to confirm the account before going on.
- [ ] **Step 4:** `aws cloudtrail lookup-events --profile course --region <home region> --start-time <first lab day> --lookup-attributes AttributeKey=EventSource,AttributeValue=<source>` for `iam.amazonaws.com`, `organizations.amazonaws.com`, `sso.amazonaws.com`; keep event name, time, resource names.
- [ ] **Step 5:** Read `aws/labs/1-iam-basics/README.md` and `policies/`.
- [ ] **Step 6: Verify** the scratchpad files exist and `grep -E "AKIA|ASIA|secret|token" iam-history.txt` returns nothing.

### Task 3: Write the first note

**Files:**
- Create: `aws/notes/iam-identity-center-scp.md`
- Modify: `aws/README.md` (notes table: one new row)

**Interfaces:**
- Consumes: Task 1 headings; Task 2 evidence.

- [ ] **Step 1:** Write the note with the 8 headings. Cover: IAM users/groups/policies/roles, assume-role from the CLI, IAM Identity Center (permission sets, groups, `aws sso login`, profiles), SCPs on OUs. Mermaid diagram of who can do what across Org → OU → account → permission set/role; plain-text version under it. "Why this and not ...": IAM users vs Identity Center; identity policy vs SCP vs permission set. Link, don't repeat, `organizations-and-accounts.md`.
- [ ] **Step 2:** "What works / what doesn't" table from the learner's actual checks (identity × action × result). Where the evidence does not show the result, ask the learner instead of guessing.
- [ ] **Step 3: Verify**
  Run: `grep -nE "AKIA|ASIA|aws_secret|session_token|[0-9]{12}" aws/notes/iam-identity-center-scp.md` → only the placeholder `111122223333`.
  Run: `grep -c "^## " aws/notes/iam-identity-center-scp.md` → at least `8`.
- [ ] **Step 4:** Show the note to the learner; one round of fixes. Propose the commit message:
  `aws: pragmatic notes workflow + IAM / Identity Center / SCP note`
