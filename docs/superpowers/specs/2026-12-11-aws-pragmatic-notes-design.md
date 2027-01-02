# AWS track: pragmatic notes per topic (design)

Date: 2026-12-11 · Status: approved by the learner

## Intent

Get hands-on contact with every common AWS service quickly, happy path only, so nothing is
completely new when a real problem shows up. Each topic leaves one short note to come back to.
Work and (later) the Solutions Architect exam are the reasons; the exam is **not** a goal now.

## Goals

- One topic per session, picked freely (no fixed order). The learner may follow the Architecting
  course's concept list and labs.
- Each topic = **setup** (resources, identities, policies) + **actor** (a user/role from the CLI, or
  a tiny app) that uses it, then checking **what works and what does not**.
- One note per topic in `aws/notes/<topic>.md`, written by the agent.

## Non-goals

- Exam prep: no exam checklists, no exam traps.
- Fine details: latency, advanced security, attacks, tuning. Only if the learner asks.

## Approaches considered

- **Growing single app** (one architecture built layer by layer): connected, but forces an order.
- **Exam-domain lab list**: complete coverage, but exam-driven and fixed.
- **Course-module order**: aligned to the course, but duplicates between the two courses.
- **Chosen: free-order topics, pragmatic notes.** Matches how the learner actually works ("chaotic,
  pragmatic"); the note format gives the consistency.

## Session flow

1. Short explanation of the concept in chat (no separate file).
2. Setup: the learner does it (console or CLI) with the `course` profile.
3. Actor: before each check the learner predicts the result, then runs it.
4. Agent writes the note from the captured commands and console changes; cleanup.

## Note format (`aws/notes/<topic>.md`)

1. What it is and what problem it solves (2–3 lines)
2. Mermaid diagram (+ plain-text version)
3. 2–3 real use cases
4. Why this and not the alternative: practical differences only
5. Setup: correct commands only, plus console steps
6. Actor: who/what uses the setup
7. What works / what doesn't: table of identity or app × action × result
8. Cleanup

## Capture

- Terminal: zsh history over the session's time window, keep only meaningful `aws` commands
  (drop typos and failed attempts unless the failure is the point).
- Console: `aws cloudtrail lookup-events` (read-only, free, 90 days) to recover changes made in the
  browser. Screenshots only on request.
- Never copy secrets (keys, tokens, passwords) into notes.

## Tiny apps (`aws/apps/`)

Reusable actors, written by the agent (tools, not learning material):

- `echo-server`: returns the request (headers, client IP, query params, hostname) — EC2, ALB, ASG, ECS.
- `query-page`: static HTML page that shows its query params — S3 website, CloudFront, presigned URLs.
- `lambda-echo`: Lambda handler that returns its event — API Gateway, S3/SQS triggers.

Created when a topic first needs them.

## Safety

Rules in `aws/AGENTS.md` stay: `course` profile only, check `sts get-caller-identity`, the learner
runs anything that creates/changes/deletes; the agent runs read-only commands only.

## First topic

IAM, Organizations, IAM Identity Center, SCPs: the learner has already done this work. Build the
note from shell history, CloudTrail and `aws/labs/1-iam-basics`.
