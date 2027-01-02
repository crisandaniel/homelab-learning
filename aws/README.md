# AWS track

Learning AWS alongside the **Architecting on AWS** course (Dec 2026): understand how accounts,
identities, networks and services fit together, then practise them in small hands-on labs in my
personal account. Side track, driven by the course.

The agent follows the root [`AGENTS.md`](../AGENTS.md) plus [`AGENTS.md`](AGENTS.md) in this folder.

## How it is organised

```
notes/            reference notes, one file per topic (concepts, diagrams, commands)
labs/<N-name>/    hands-on scenarios: README.md with the steps, plus my policy JSON files
```

- **Notes** are what I want to find again later: short, in English, one topic per file.
- **Course map:** [`notes/architecting_fundamentals.md`](notes/architecting_fundamentals.md):
  every module and topic of the course in 1–2 lines.
- **Labs** tell one growing story: each starts from a need, follows the happy path (goal, concept,
  commands, "Done when") and ends with a teardown.
- **Safety first:** labs run in my personal organization (from lab 2 on, in the `arch-sandbox`
  account), never with work profiles. Every resource is tagged with `project` and `lab`, so a
  single command shows what is left. Budget alarms at $10 / $50 / $100 a month.

## Notes

| File | Topic |
|---|---|
| [`notes/architecting_fundamentals.md`](notes/architecting_fundamentals.md) | Course map: all 13 modules, each topic in 1–2 lines |
| [`notes/organizations-and-accounts.md`](notes/organizations-and-accounts.md) | Organization, Root, OUs, accounts, root user vs IAM, SCPs, CLI credentials, getting help |
| [`notes/networking.md`](notes/networking.md) | VPC, subnets, IGW, route tables, NAT GW, ENI, Elastic IP, NACLs, security groups, Elastic Load Balancing, HA layout |

## Labs

- [ ] 1 IAM basics: users, groups, policies, roles, deny, cleanup → [`labs/1-iam-basics`](labs/1-iam-basics/)
- [x] 2 Sandbox account, SSO, budget, tag rules → [`labs/2-sandbox-and-tags`](labs/2-sandbox-and-tags/)
- [ ] 3 Public and private subnets, NAT Gateway, first Terraform → [`labs/3-vpc-terraform`](labs/3-vpc-terraform/)
