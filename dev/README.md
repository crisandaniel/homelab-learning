# Dev track

From "I can fix bugs in an existing codebase" to **"I can build a full-stack TypeScript app from
scratch and explain how it works"**. Main track: 3–4 sessions a week.

The agent follows the root [`AGENTS.md`](../AGENTS.md) plus [`AGENTS.md`](AGENTS.md) in this folder.

## How it is organised

```
concepts/<NN-tech>/<id-name>/   one folder per concept: README.md (the task) + my example files
projects/<Pn-name>/             mini-projects from scratch, each with its own compose.yaml
templates/                      concept.md, project.md
```

- **Concept loop (≈ one session):** read the agent's `summary.md` → quiz, one question at a time →
  the agent writes the spec → I add a `// why:` comment on each test → commit.
- **Every 4–6 concepts, a mini-project** that combines them, built from an empty folder with no
  tutorial. **I write all of it**; the agent pairs and reviews. This is where "building from zero"
  is practised.
- **Direction:** TypeScript and AI apps as soon as possible. Everything else is trimmed to what
  that needs.
- **Capstone:** after Next.js, a real app in **its own repository** (the portfolio piece).
- **Everything runs in Docker** from day one (stage 0). The homelab track goes deeper later.

Task files are created when I reach them. If a file is missing, ask the agent to create it.

## Roadmap

### Stage 0: Tooling → [`concepts/00-tooling`](concepts/00-tooling/)
- [ ] 0.1 Docker minimum for dev: run a JS file and a server in a throwaway container
- [ ] 0.2 Node and npm: `package.json`, scripts, dependencies, `node_modules` in a volume

### Stage 1: JavaScript, the language → [`concepts/01-javascript`](concepts/01-javascript/)
- [x] 1.1 Types, conversions and comparisons (`==` vs `===`)
- [x] 1.2 Functions: declarations, expressions, arrows, hoisting
- [x] 1.3 Objects, references and copying
- [ ] 1.4 Arrays and their methods (`map`, `filter`, `reduce`), destructuring, spread/rest
- [ ] 1.5 Scope and closures
- [ ] 1.6 `this`, arrow functions and `this`, classes (prototypes only as background)
- [ ] 1.7 Errors, promises, `async`/`await` and error handling
- [ ] 1.8 The event loop and modules (ES modules vs. CommonJS): quiz only
- [ ] **P1** Node CLI: fetch data from a public API, transform it, print a report

### Stage 2: The web platform (minimum)
- [ ] 2.1 `fetch`, HTTP methods, status codes, headers, JSON
- [ ] 2.2 DOM and events, just enough to understand what React does for you

### Stage 3: TypeScript
- [ ] 3.1 Basic types, inference, `type` vs. `interface`
- [ ] 3.2 Union types and narrowing, discriminated unions
- [ ] 3.3 Typing functions; generics basics
- [ ] 3.4 `unknown` vs. `any`; typing API responses
- [ ] 3.5 Utility types: `Partial`, `Pick`, `Omit`, `Record`
- [ ] 3.6 `tsconfig`, `strict`, running TS (`tsc`, `tsx`)
- [ ] **P4** Convert P1 to TypeScript with `strict` on

### Stage 4: React, essentials (react.dev)
- [ ] 4.1 Components, JSX, props
- [ ] 4.2 State and the rendering model (render, commit, state as a snapshot)
- [ ] 4.3 Lists, keys, conditional rendering
- [ ] 4.4 Events and controlled forms
- [ ] 4.5 Effects and data fetching: when to use them, when not, cleanup
- [ ] **P5** A small React + TS UI over the P4 data: list, filter, detail view

### Stage 5: AI apps in TypeScript
- [ ] 5.1 Calling an LLM API from TS: messages, roles, tokens, cost, the API key in `.env`
- [ ] 5.2 Structured output: free-text email → typed object, validated with zod
- [ ] 5.3 Tool use: the model calls your functions; the agent loop
- [ ] 5.4 Streaming responses
- [ ] 5.5 Multi-agent patterns: router/orchestrator, specialised agents, when one agent is enough
- [ ] 5.6 MCP: connecting agents to external systems (email, APIs)
- [ ] 5.7 When the model is wrong: retries, validation, logging, testing non-deterministic code
- [ ] **P6** Mini-agent: a free-text email → typed request → tools that query a mock API → score
      the results → draft a reply

### Stage 6: Node backend
- [ ] 6.1 Express: routing, middleware, error handling
- [ ] 6.2 REST API design; validation at the boundary
- [ ] 6.3 Postgres in Compose; SQL basics; querying from Node
- [ ] 6.4 Authentication: sessions vs. tokens, password hashing
- [ ] 6.5 API tests
- [ ] **P7** P6 behind an API with Postgres, P5-style UI connected

### Stage 7: Next.js
- [ ] 7.1 App Router, server vs. client components
- [ ] 7.2 Data fetching and caching
- [ ] 7.3 Route handlers and server actions
- [ ] 7.4 Authentication
- [ ] **Capstone** chosen and started in its own repo

### Stage 8: Ship it (meets the homelab track)
- [ ] 8.1 End-to-end tests with Playwright
- [ ] 8.2 CI with GitHub Actions: lint, test, build
- [ ] 8.3 Production Dockerfile (multi-stage)
- [ ] 8.4 Deploy to the home lab (needs homelab phase 3)

## What I can skip for now

Class components and lifecycle methods · Redux (until a real need) · webpack config ·
advanced type gymnastics (`infer`, complex conditional types) · GraphQL · micro-frontends ·
vanilla DOM projects · React refs, custom hooks, context/reducers, TanStack Query and component
tests (come back to them when a project needs them).
