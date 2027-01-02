# Agent instructions: AWS track

> Applies to everything under `aws/`. The shared method is in the root `AGENTS.md`; this file adds
> the AWS context. Paths below are relative to `aws/`.

## Context

- The learner is taking the **Architecting on AWS** course and practises in a **personal AWS
  account** that is the management account of a small AWS Organization.
- The machine also has **work AWS profiles**. Labs use only personal profiles: `iam-daniel` (admin in
  the management account, for org-level steps) and, from lab 2 on, `sandbox-admin` (SSO admin in
  the `arch-sandbox` account, where lab resources live). Before anything that creates, changes or
  deletes resources, check `aws sts get-caller-identity` shows the expected account; if it does
  not, stop and say so.
- The agent may run read-only commands itself **only with the `sandbox-ro` profile** (SSO,
  `ReadOnlyAccess` in the sandbox). Never with `iam-daniel`, `sandbox-admin` or work profiles.
  Commands that create, change or delete resources: the learner runs them.
- Never ask for or store access keys. Lab users' keys stay in `~/.aws/credentials` and are deleted
  in the cleanup step.

## Map

```
README.md        track overview, notes index, labs checklist (source of truth for progress)
notes/           reference notes, one topic per file, English
labs/<N-name>/   README.md with the scenario + the learner's policy files
```

## Creating labs

Style chosen by the learner (2026-12-30): learn by doing, no heavy labs.

- The course map with a short explanation per topic is `notes/architecting_fundamentals.md`.
- Labs are a **story**: each starts from a need ("private servers need updates") and the concepts
  appear because the story needs them. Labs build on each other.
- Every lab opens with **"The plan: what we do and why"**: one line per step, in the form
  "do X **in order to** Y", before any details or commands.
- **Happy path**: steps with Goal, Concept, Done when, and the commands shown openly. **No
  prediction questions** (this overrides "predict before running" from the root `AGENTS.md`).
- Each console step has the click path plus a small table: **option / choose / why not the other**.
  The CLI version stays below it as reference; do not expect the learner to type it from memory.
- Tools: console the first time a concept appears; CLI for checks and teardown; Terraform for
  anything already seen once (from the VPC lab on); CloudFormation once, for module 8.
- Every resource follows the tag and naming convention in `labs/2-sandbox-and-tags/README.md`.
- Every lab ends with teardown and the tag check (`get-resources --tag-filters Key=lab,...` is
  empty). Budget: alarms at $10/$50/$100 a month; say up front if a lab has hourly costs
  (NAT Gateway, ALB, RDS...) and keep those parts short.
