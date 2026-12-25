# How CampusConnect AI works

[Live demo](https://nainmanoj713-cyber.github.io/CampusConnect-AI/) · [Public source](https://github.com/nainmanoj713-cyber/CampusConnect-AI) · [Watch the 2:40 walkthrough](https://nainmanoj713-cyber.github.io/CampusConnect-AI/CampusConnect-AI-Demo.mp4)

The prototype already used browser modules, a Node HTTP server, sample records and localStorage. This iteration keeps those boundaries and changes the optional model provider to Gemini. The application can run without a provider account.

```mermaid
flowchart LR
  D[Dashboard] --> A[Browser app]
  A --> N[Notice extraction]
  PDF[Text PDF] --> W[Local PDF.js worker] --> N
  N --> C[Action Center]
  A --> R[Local claims and complaints] --> C
  C --> ICS[All-day calendar download]
  C <--> S[(Browser storage)]
  A -->|questions| API[Node API]
  N -->|opt-in text| API
  C -->|categories and day counts| API
  API -->|server-only credential| G[Gemini]
  G -->|candidate indices| V[Validate selection]
  V --> API
```

## Modules and ownership

- `public/app.mjs` manages hash navigation, dialogs, keyboard behavior, DOM rendering, input handlers and storage. Dynamic user strings are escaped or assigned as text. Native controls carry labels and use browser validity checks.
- `public/data.mjs` supplies fictional events, notices, awards, routes and listings, the original summary and deadline rules, and validation for tickets and claims.
- `public/smart.mjs` provides the shared bilingual catalog, local retrieval, sentence references, date parsing and calendar validation, overlap ranking, input checks and complaint triage. Matching counts shared item words twice and shared location words once. The UI shows up to two candidates with their shared terms. An opposite report type and a shared description term are required.
- `public/center.mjs` builds an ordered list from sample notices and awards, user reminders, open tickets and pending matches. Local recommendations use the first three upcoming tasks. Completed tasks remain reversible. The calendar uses all-day dates so there is no inferred time zone. The same module dynamically imports PDF.js only after a file passes basic checks.
- `server.mjs` serves a fixed list of public files, caches gzip representations until restart, and handles the optional model calls. No SQL, command execution, user-supplied fetch URL or server database is involved.

## Request contracts

| Route | Input | Successful result |
|---|---|---|
| GET /api/mode | None | Whether a server key is configured. This does not check quota or key validity |
| POST /api/ask | question up to 500 characters and optional previous catalog index | Curated response in English or Hindi, source index, live and fallback flags |
| POST /api/summary | Up to 120 extracted sentences, 10,000 characters total | Up to three validated indices into the original notice |
| POST /api/plan | Up to 40 pairs of allowed category and integer day offset | Up to three indices into that list |

JSON bodies are limited to 25,000 decoded characters. Responses carry no-store. Invalid inputs, cross-site browser POSTs, oversized requests and unsupported content types are rejected. The server places the credential in a provider request header. It never relays raw model output, provider errors or headers to the client. Gemini selects evidence. The application renders only known records or original source sentences. A wrong selection can still be irrelevant. A valid index is not proof of semantic correctness.

The server permits up to 12 uncached AI jobs per minute and three concurrent jobs per process. Each gets at most two attempts, with a six-second timeout per attempt. Short 429 waits are honored, long waits fall back, and temporary failures retry once. The browser caps the full request at 16 seconds. Only category/day plans and exact public catalog titles can enter the bounded in-memory selection cache. Personal questions, PDF contents and raw summaries are not cached there.

## Trust and limitations

The browser keeps demo state in `campus-v1`. Claim proof is validated and discarded. New saves retain the claimed flag. Existing lists are checked and projected on load. Persistent storage failures are surfaced. Tabs do not coordinate writes. Clearing site data removes local entries. PDFs are parsed locally in a worker, with size, page, text and timeout limits. Scans need manual transcription. A complex or damaged document may still fail or consume substantial device resources.

No login, tenancy, campus integration, cryptographic storage, authoritative eligibility decision or verification workflow exists. Simple private-data checks are heuristic. Avoid real personal data. Anyone with access to the same browser profile can read its local state. For a real deployment, get institutional authorization, design authentication and deletion policies, replace samples with approved records, audit dependencies and add ingress quotas, monitoring and per-user isolation.
