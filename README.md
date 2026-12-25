# Emergency Fund Planner

A full-stack sample project by **Venkata Lakshmi Kothapalli** (Full Stack Developer, United States).
Contact: vlakshmik1106@gmail.com · Portfolio: https://venkata-lakshmi-kothapalli.netlify.app/

> Sample data only. This is an educational planning demo — not financial advice, and it contains
> no employer, customer, or proprietary information.

## What it does
Helps a household size an emergency reserve honestly:
- **Explainable recommendation** — starts at a 3-month base and adds months for single income (+2),
  variable income (+3), and dependents (+1, +1 more at 3+), capped at 12. Every added month lists its reason.
- **Gap & runway** — target amount, dollars still needed, months currently covered, progress %, and a
  status band (critical / starter / building / funded).
- **Time to goal** — months to reach the target at the current contribution; at $0/month it says
  "unreachable" instead of inventing a date.
- **Projections** — 12/24/36-month balances with monthly compounding at a sample APY.
- **Stress tests** — 3/6/9 months with no income and $1,000/$2,500/$5,000 expense shocks, with shortfalls shown.
- **Contribution scenarios** — how $100/$250/$400/$750 (and your current amount) change the timeline.
- **Milestones & tiers** — 1-month, 3-month, and recommended milestones; first month in immediate-access
  funds, the rest in sample high-yield savings.
- **Saved scenarios** — create/list/delete named plans through the REST API (in-memory sample store).

Money is computed in integer cents to avoid floating-point drift.

## Tech stack
React.js, TypeScript, JavaScript (ES6+), HTML5, CSS3, Node.js (zero-dependency REST API),
REST APIs, Jest-style testing with Node's built-in test runner, WCAG accessibility
(labelled inputs, `aria-live` results, progressbar with a text value, visible focus),
Git/GitHub, Agile. The domain logic in `lib/emergency.js` is framework-free so the same
rules can back a MySQL/SQL Server persistence layer later.

## Architecture
```mermaid
flowchart LR
  UI["React + TypeScript UI<br/>accessible form, aria-live results"] -->|POST /api/analyze| API["Node.js REST API<br/>server/server.js"]
  API --> LIB["lib/emergency.js<br/>recommendation, gap, projections,<br/>stress tests (pure functions)"]
  API --> STORE["In-memory scenario store<br/>GET/POST/DELETE /api/scenarios"]
  LIB --> TESTS["tests/emergency.test.js<br/>node --test"]
```
See also `docs/architecture.svg`.

## Run it
```bash
npm start        # http://localhost:3026  (no install needed for the demo server)
npm test         # runs the test suite
```
The React/TypeScript source lives in `src/`; `public/index.html` is a dependency-free
accessible demo page served by the same API so the project runs anywhere with just Node.js.

## API
| Method | Route | Purpose |
|---|---|---|
| GET | `/api/health` | Health check |
| GET | `/api/default-profile` | Sample starting profile |
| POST | `/api/analyze` | Analysis + stress tests + contribution scenarios (400 with field errors when invalid) |
| GET | `/api/scenarios` | List saved scenarios with analysis |
| POST | `/api/scenarios` | Save a named scenario |
| DELETE | `/api/scenarios/:id` | Delete a scenario |

## Example
Default sample: $3,200/month essentials, single income, 1 dependent → recommended 6 months
($19,200). With $7,500 saved: 2.34 months covered, $11,700 gap, 39.1% progress,
30 months to goal at $400/month.
