# SajhaLoad -- Landing Page & Full-Stack Integration IDE Prompt Pack

**Product:** SajhaLoad -- Intelligent Rural Freight Aggregation &
Optimisation\
**Design:** Mandi Fieldbook / Mandi Monsoon\
**Frontend:** React + Vite + TypeScript\
**Backend:** Python + FastAPI + SQLAlchemy + OR-Tools + Groq API

This pack extends the existing SajhaLoad frontend specifications.
Preserve the existing Mandi Fieldbook design system; do not create a
disconnected second frontend.

------------------------------------------------------------------------

# 1. Landing page goal

The landing page must explain SajhaLoad in seconds and move visitors
into a real product journey.

Visitors should understand: 1. Small rural shipment requests can be
difficult to coordinate individually. 2. Nearby compatible loads may be
consolidated. 3. Vehicle capacity, handling, geography and time
constraints are checked. 4. The system proposes trips and transparent
estimated cost allocations. 5. A person reviews a proposal before it
becomes confirmed.

**Primary CTA:** `Try the live demo` → coordinator overview.

**Secondary CTAs:** - `I have a load` → shipment creation journey. -
`I have a vehicle` → vehicle registration journey. - `See how it works`
→ accessible anchor to the workflow section.

Do not make all CTAs equally prominent. The live demo is the primary
conversion goal. If a destination is not implemented, show a clearly
labelled coming-soon page, not a dead button.

# 2. Art direction -- "The road between the farm and the mandi"

Make the landing page feel like an editorial field atlas: part mandi
ledger, part painted rural signboard, part route map.

Use the established palette: - Jamun Ink `#30243B` - Turmeric
`#F3BE43` - Guava `#E66B55` - Leaf `#356B4D` - Rice Paper `#F7F1E5` -
Chalk `#FFFCF5` - Monsoon Blue `#A9C9D2` - Brinjal `#655274`

Typography: - Bricolage Grotesque for headings. - Instrument Sans for
interface/body. - IBM Plex Mono for operational annotations, weights,
IDs and metrics.

Hero illustration: an original SVG/CSS route atlas showing several
village pickup points joining a shared journey to a mandi. Add
restrained labels such as "Shared pickup", "Vehicle capacity" and "Mandi
delivery". Mark it as illustrative. Keep copy as real HTML text.

Use crate-tag labels, numbered stop markers, dotted route lines and
ledger-like separators sparingly.

Avoid generic AI gradients, purple/blue SaaS hero layouts,
glassmorphism, cartoon farmers, decorative AI sparkles, fake live maps,
stock-photo collages, fake testimonials, fake partner logos and invented
statistics.

# 3. Landing page copy -- recommended default

## Hero

**Eyebrow:** RURAL FREIGHT, MOVING TOGETHER

**Headline:** More produce moving. Fewer journeys wasted.

**Supporting copy:**\
Nearby farmers and small businesses often need to move smaller loads,
while vehicles may have capacity going unused. SajhaLoad brings
compatible shipment requests together, checks vehicle and route
constraints, and proposes a shared journey with a clearer view of the
cost.

**Primary CTA:** Try the live demo\
**Secondary CTAs:** I have a load · I have a vehicle\
**Text link:** See how it works ↓

**Trust note:**\
"Explore with reproducible demo data. No real bookings or farmer
transactions are created in the demo."

## Problem section

**Headline:** A full truck is useful. A coordinated journey is better.

-   **Scattered loads** -- small shipment requests can be difficult to
    coordinate individually.
-   **Unused capacity** -- vehicles may travel with room left or return
    without a compatible load.
-   **Unclear trip economics** -- participants need a transparent view
    of how a shared trip is planned and costs are allocated.

Do not add national statistics unless the team verifies the source,
publication date, scope and exact wording.

## How it works

**Headline:** From separate requests to one considered route.

1.  **Register a load** -- add commodity, quantity, pickup, destination
    and time needs.
2.  **Bring compatible loads together** -- check geography, handling,
    capacity and time windows.
3.  **Plan the journey** -- calculate feasible vehicle assignments and
    ordered stops.
4.  **See the split** -- inspect estimated trip cost and each shipment's
    allocation.

Note: "The optimiser proposes a plan. A person reviews and approves it
before a trip is confirmed."

## Who it serves

**Farmers and small businesses**\
"Put a shipment on the board and see whether it can travel as part of a
compatible shared trip."\
CTA: `Add a load`

**Transporters**\
"Share your vehicle capacity and availability, review proposed trips and
explore compatible return loads."\
CTA: `List a vehicle`

**Coordinators**\
"Compare allocation approaches, inspect unassigned requests and
understand the trade-offs behind a proposed plan."\
CTA: `Open coordination desk`

## Product proof

**Headline:** Not just a booking screen. A planning engine.

-   **Constraint-aware matching** -- vehicle capacity, handling
    requirements, availability and time windows.
-   **Route and load planning** -- OR-Tools-based optimisation, with the
    route-distance source identified.
-   **Transparent comparison** -- compare SajhaLoad with independent
    allocation and greedy nearest-vehicle baselines on the same
    scenario.

Do not claim SajhaLoad always wins. Let visitors inspect actual metrics
and trade-offs.

## Return-load section

**Headline:** The return journey deserves a second look.

"After a delivery, SajhaLoad can look for a compatible shipment near the
vehicle's destination and assess whether it fits the return direction,
remaining capacity and time constraints."

CTA: `Explore return loads`

Candidates are suggestions, not confirmed bookings.

## Closing CTA

**Headline:** See what better coordination could look like.

"Start with a reproducible demo scenario. Add sample loads, compare
planning approaches and inspect the trips the system proposes."

CTA: `Try the live demo`

Footer disclosure: "SajhaLoad is a prototype. Demo records and benchmark
outputs are synthetic and do not represent actual farmer or transporter
transactions."

# 4. Page structure and interactions

  -----------------------------------------------------------------------
  Order                   Section                 Purpose
  ----------------------- ----------------------- -----------------------
  1                       Navigation              Brand, section anchors,
                                                  Open demo CTA

  2                       Hero                    Value proposition and
                                                  primary conversion

  3                       Problem                 Explain scattered
                                                  loads, unused capacity,
                                                  unclear economics

  4                       How it works            Four-step process

  5                       Who it serves           Farmer, transporter,
                                                  coordinator journeys

  6                       Product proof           Constraints,
                                                  optimisation and
                                                  baselines

  7                       Return loads            Explain backhaul
                                                  matching

  8                       Closing CTA             Convert after product
                                                  explanation

  9                       Footer                  Prototype and
                                                  synthetic-data
                                                  disclosure
  -----------------------------------------------------------------------

Desktop hero: editorial copy and CTAs on the left, route-atlas
illustration on the right. Mobile: headline and CTA first, illustration
below. Keep labels readable.

Motion: draw the route once, reveal stop markers sequentially, use
subtle section transitions. Respect `prefers-reduced-motion`. No endless
animation, fake live vehicle movement or animated invented metrics.

# 5. Full-stack architecture

``` text
React + Vite + TypeScript
        |
        | HTTPS / JSON REST
        v
FastAPI (/api/v1)
        |
        +-- Shipment / Vehicle / Trip services
        +-- OR-Tools optimisation
        +-- Cost allocation / Backhaul / Disruption
        +-- Groq provider (optional assistant)
        |
        v
SQLAlchemy -> SQLite (local) / PostgreSQL (deployment)
```

Rules: 1. FastAPI OpenAPI is the source of truth for API contracts. 2.
Frontend uses one configured API base URL. 3. Groq keys and all server
secrets stay on the backend. 4. OR-Tools owns feasibility and
optimisation; LLM assists with language and explanations. 5. Frontend
distinguishes proposed, awaiting approval, confirmed and completed. 6. A
trip is confirmed only after backend approval succeeds. 7. Demo data and
benchmark outputs are clearly labelled synthetic. 8. Baselines use the
same scenario, cost assumptions and distance matrix. 9. Backend
unavailability must produce a clear error state, never fake success.

Frontend `.env.example`:

``` env
VITE_API_BASE_URL=http://localhost:8000/api/v1
```

Backend `.env.example` should use the exact variable names already
defined by the backend, for example:

``` env
APP_ENV=development
DATABASE_URL=sqlite:///./sajhaload.db
FRONTEND_ORIGIN=http://localhost:5173
GROQ_API_KEY=
GROQ_MODEL=
```

Expected local URLs (adjust to actual configuration): - Frontend
`http://localhost:5173` - Backend `http://localhost:8000` - Swagger
`http://localhost:8000/docs` - OpenAPI
`http://localhost:8000/openapi.json`

------------------------------------------------------------------------

# 6. Full-stack IDE prompts -- execute separately and in order

## PROMPT 1 -- Add the landing page to the existing frontend

``` text
Extend the existing SajhaLoad frontend. First inspect its routes, components, styles and API client. Preserve working features and the Mandi Fieldbook / Mandi Monsoon design system. Do not create a second frontend.

Implement the public landing page at `/`.

Use:
Jamun Ink #30243B, Turmeric #F3BE43, Guava #E66B55, Leaf #356B4D, Rice Paper #F7F1E5, Chalk #FFFCF5, Monsoon Blue #A9C9D2, Brinjal #655274.
Typography: Bricolage Grotesque headings, Instrument Sans body, IBM Plex Mono annotations.

Hero:
Eyebrow: RURAL FREIGHT, MOVING TOGETHER
Headline: More produce moving. Fewer journeys wasted.
Copy: Nearby farmers and small businesses often need to move smaller loads, while vehicles may have capacity going unused. SajhaLoad brings compatible shipment requests together, checks vehicle and route constraints, and proposes a shared journey with a clearer view of the cost.
Primary CTA: Try the live demo
Secondary CTAs: I have a load; I have a vehicle
Anchor: See how it works

Create an original SVG/CSS route-atlas illustration showing multiple pickup points converging on a mandi. Label it illustrative. All copy must be real HTML, not embedded in an image.

Sections: problem, four-step workflow, farmer/transporter/coordinator role paths, product proof, return loads, closing CTA and prototype disclaimer.

CTA routes:
- Try the live demo -> actual coordinator overview.
- I have a load -> actual shipment creation route.
- I have a vehicle -> actual vehicle creation route.
- See how it works -> accessible section anchor.

If a route is not ready, show a clearly labelled coming-soon state. No dead links, invented metrics, fake testimonials, fake partners or unsourced statistics. Make it responsive, keyboard accessible and reduced-motion aware. Keep product app navigation separate from public landing navigation.
```

## PROMPT 2 -- Audit FastAPI readiness and CORS

``` text
Inspect the existing SajhaLoad FastAPI backend. Preserve working code.

Verify:
- App starts with documented command.
- /health and /openapi.json work.
- Implemented endpoints are under /api/v1.
- CORS reads the configured frontend origin from environment.
- Pydantic schemas match actual service outputs.
- Errors use a consistent response structure.
- Database sessions are scoped and closed correctly.
- No Groq key or server secret is exposed in responses.
- Core deterministic endpoints work without a Groq key.

Fix missing CORS/configuration, status codes, validation errors, pagination metadata and OpenAPI examples where needed. Do not fabricate endpoints or return fake data for unimplemented features.

Run backend tests. Report the exact API base path, implemented endpoints and integration blockers.
```

## PROMPT 3 -- Align TypeScript types with OpenAPI

``` text
Inspect the running FastAPI OpenAPI document at the configured backend URL. If unavailable, inspect a checked-in OpenAPI file. Do not guess fields.

Generate or align TypeScript types for Shipment, Vehicle, Trip, TripStop, CostAllocation, OptimisationRequest/Result, BaselineComparison, BackhaulCandidate, AssistantRequest/Response, DemoSummary, HealthStatus, pagination and error envelopes.

Match enum values, nullable fields, units, money representation and date-time formats exactly. Avoid `any` for core API models. Keep generated types in a dedicated folder and document regeneration. Report schema gaps that block integration.
```

## PROMPT 4 -- Build typed API client

``` text
Implement a typed SajhaLoad API client using VITE_API_BASE_URL and the actual OpenAPI contract.

Add methods for implemented endpoints:
- Health.
- Demo seed/summary.
- Shipment CRUD.
- Vehicle CRUD.
- Optimisation run/detail/comparison.
- Trip list/detail/approve/cancel/simulate-cancellation.
- Backhaul candidates.
- Assistant message/status.

Centralise paths. Parse validation errors. Handle timeout, network errors and non-JSON responses. Never return mock success from the real API client. Do not silently retry non-idempotent mutations. Keep network calls out of UI components.

Use TanStack Query with correct query keys and mutation invalidation. Add tests for success, validation failure, server error, timeout and API unavailable.
```

## PROMPT 5 -- Wire landing-page CTAs to real journeys

``` text
Wire all landing page CTAs:
- Try the live demo -> coordinator overview.
- I have a load -> shipment creation.
- I have a vehicle -> vehicle creation.
- See how it works -> section anchor.

Check backend health when entering the demo and show connection status. The public landing page must remain readable if backend is offline.

Submit shipment/vehicle forms to actual FastAPI endpoints using exact schemas. Show success only after a successful response. Ask for required coordinates; never infer them from free-text names. Ensure routes are refresh-safe and browser back/forward works.
```

## PROMPT 6 -- Connect demo seeding and reproducibility

``` text
Connect Demo & Data to the real backend seed and summary endpoints.

Implement reading summary, seeding synthetic data, permitted reset with destructive confirmation, displaying seed/counts/region/disclaimer, refreshing relevant queries after seeding and clear failure states.

The backend owns generation and persistence. Do not create demo records in the browser. Do not show success unless backend confirms it. Prevent duplicate seed/reset submissions.
```

## PROMPT 7 -- Connect shipment and vehicle journeys

``` text
Connect shipment and vehicle screens end-to-end.

Shipments: list/filter persisted records, create, detail, and update only permitted fields.
Vehicles: list, create, detail, and update availability only when backend permits.

Use actual schemas. Respect state transitions. Show generated references only after API success. Handle 404, 409 and 422. Use TanStack Query and invalidate related queries after mutations. Add integration tests.
```

## PROMPT 8 -- Connect optimisation, benchmarks and trips

``` text
Connect Optimise Loads and Trips to real FastAPI endpoints.

Submit supported shipment scope, solver limit and objective weights. Display actual solver status, runtime, assignments, unassigned reasons, distance, duration, capacity and costs returned by backend. Retrieve persisted run and comparison results.

Trip screens must display actual manifest, ordered stops, cost allocations and state. Approve/cancel only through backend endpoints. Refresh affected shipment, vehicle and trip queries after changes.

Never calculate fake optimiser results in React, invent comparisons or label a proposal as confirmed. Do not claim global optimality unless supported by solver status and implementation.
```

## PROMPT 9 -- Connect backhaul and disruption recovery

``` text
Connect backhaul candidate discovery and cancellation recovery to actual backend services.

Show candidate compatibility, added distance, time, capacity impact, incremental cost and reasons returned by API. Candidates are suggestions, not confirmed bookings.

For coordinator/demo cancellation, submit the backend operation, display affected shipments and replacement proposals, and mark them awaiting human approval. Refresh affected data. Never simulate optimisation in the browser or auto-confirm replacement trips.
```

## PROMPT 10 -- Connect Groq assistant securely

``` text
Connect assistant UI to FastAPI assistant endpoints only.

Never call Groq directly from React. Never put GROQ_API_KEY in a VITE_ variable or frontend bundle.

Render provider status, assistant response, structured extracted fields, missing details, clarification questions, tool results and draft/approval states. Handle rate limits, timeout and provider unavailable. Route feasibility, cost and capacity must come from deterministic backend services, not LLM output. Add tests with mocked HTTP responses; no real Groq key required for frontend tests.
```

## PROMPT 11 -- Local full-stack developer experience

``` text
Make local full-stack development reliable. Inspect existing scripts and configuration.

Ensure:
- Backend .env.example and frontend .env.example.
- Environment-driven CORS.
- Correct VITE_API_BASE_URL.
- Documented start commands for two terminals.
- Health and Swagger links in README.
- No committed .env or secrets.
- Both apps run simultaneously and browser requests succeed without CORS errors.

Do not duplicate/conflict environment variable names. Keep existing working scripts.
```

## PROMPT 12 -- End-to-end smoke tests

``` text
Create full-stack verification using Playwright for browser flows and pytest/httpx for API checks.

Verify:
1. Open landing page.
2. Click Try the live demo.
3. Check backend health.
4. Seed reproducible demo data.
5. Verify shipment/vehicle counts.
6. Create a valid shipment.
7. Inspect a vehicle.
8. Run optimisation.
9. Retrieve results and comparison.
10. Open proposed trip and inspect allocation.
11. Approve only if supported.
12. Find backhaul candidates.
13. Simulate cancellation only if supported.
14. Ask assistant using mock provider.

Use deterministic seeded data. Do not depend on real Groq credentials. Separate mocked UI tests from real integration tests. Do not expose secrets in logs. Report passed, failed and blocked flows.
```

## PROMPT 13 -- Deployment configuration review

``` text
Inspect intended hosting platform and current configuration before changing deployment.

Frontend: production API URL, refresh-safe routes, no server secrets in bundle, correct asset/font paths and clear API-unavailable state.

Backend: production CORS allowlist, environment secrets, database configuration, health checks, safe startup and no debug/permissive CORS in production. Keep SQLite local if appropriate; use PostgreSQL if required by hosting.

Document deployment variables and steps. Do not claim deployment succeeded unless verified.
```

## PROMPT 14 -- Full-stack audit

``` text
Review SajhaLoad frontend, backend, API contracts and environment configuration. Preserve existing design.

Verify landing page and all CTAs; CORS and API base URL; OpenAPI/type alignment; demo seed persistence; shipment/vehicle CRUD; OR-Tools output; identical-input baseline comparisons; backend cost allocations; server-confirmed trip approvals; backhaul and cancellation; Groq only through FastAPI; no secrets in browser; synthetic-data disclosure; loading/empty/error states; no fake metrics or dead buttons.

Run frontend typecheck, lint, tests and production build. Run backend tests and full-stack smoke tests. Report working journeys, verified endpoints, commands/results, environment variables and limitations.
```

------------------------------------------------------------------------

# 7. Landing-page enhancement prompts

## ENHANCEMENT 1 -- Interactive route story

``` text
Make the hero route illustration interactive: selecting a pickup marker reveals an illustrative shipment label; show multiple compatible loads converging toward a mandi; animate the route once on entry and provide a reduced-motion static alternative. This is an explanatory illustration, not live data. Do not create fake shipment records or imply real farmer participation.
```

## ENHANCEMENT 2 -- Verified evidence section

``` text
Add a concise “Why coordination matters” evidence section only from verified research. For every statistic preserve exact source title, publisher, date, geography, sample, definition and time period. Link the source. Do not convert national data into rural-only claims or invent causal claims. If no verified figure is available, use qualitative problem framing.
```

## ENHANCEMENT 3 -- Role onboarding

``` text
Create optional short onboarding pages for Farmer/Shipper, Transporter and Coordinator. Explain each role and link to existing product journeys. Do not imply identity verification, real account creation or role-based permissions unless implemented in backend.
```

## ENHANCEMENT 4 -- SEO and performance

``` text
Add accurate title/meta description, Open Graph metadata, favicon/theme colour, semantic headings, descriptive links, optimised SVG assets, lazy loading below the fold and a font strategy that avoids layout shift. Add sitemap/robots only if appropriate. No fake ratings, reviews, logos or unsupported structured data.
```

------------------------------------------------------------------------

# 8. Definition of done

## Landing page

-   [ ] `/` loads and refreshes correctly.
-   [ ] Hero explains SajhaLoad in the first viewport.
-   [ ] Primary CTA opens the real demo.
-   [ ] Farmer CTA opens shipment creation.
-   [ ] Transporter CTA opens vehicle creation.
-   [ ] How-it-works anchor works.
-   [ ] Original route-atlas illustration is labelled illustrative.
-   [ ] Mobile, keyboard and reduced-motion behaviour are sound.
-   [ ] No fake metrics, testimonials, partners or unsourced statistics.
-   [ ] Prototype/synthetic-data disclosure is visible.

## Full-stack

-   [ ] React calls configured FastAPI base URL.
-   [ ] CORS works.
-   [ ] OpenAPI and TypeScript types match.
-   [ ] Demo seed persists through backend/database.
-   [ ] Shipment and vehicle workflows use real endpoints.
-   [ ] Optimisation and comparisons come from backend.
-   [ ] Trip approval is server-confirmed.
-   [ ] Backhaul and disruption use backend results.
-   [ ] Groq is called only from FastAPI.
-   [ ] No secrets appear in frontend bundle.
-   [ ] Errors and unavailable states are clear.
-   [ ] Tests cover core journeys.

# 9. Two-person work split

  -----------------------------------------------------------------------
  Workstream              Developer 1             Developer 2
  ----------------------- ----------------------- -----------------------
  Landing page            Layout, copy, CTA       Route-atlas
                          routing                 illustration,
                                                  responsive polish

  API foundation          FastAPI CORS/OpenAPI    TypeScript types and
                          audit                   typed client

  Core integration        Shipment/vehicle        Overview, optimisation
                          journeys                and trip screens

  Advanced workflows      Approval, backhaul,     Assistant UI and
                          cancellation            provider states

  Verification            Backend/API tests       Playwright, responsive
                                                  and accessibility QA
  -----------------------------------------------------------------------

Agree on API contracts before parallel implementation. Integrate and
test daily.

# 10. Persistent IDE instruction

``` text
You are implementing SajhaLoad as a complete full-stack rural freight coordination product.

Keep the Mandi Fieldbook / Mandi Monsoon identity:
Jamun Ink #30243B; Turmeric #F3BE43; Guava #E66B55; Leaf #356B4D; Rice Paper #F7F1E5; Chalk #FFFCF5; Monsoon Blue #A9C9D2; Brinjal #655274.
Typography: Bricolage Grotesque, Instrument Sans, IBM Plex Mono.

Architecture:
React + Vite + TypeScript frontend.
Python + FastAPI backend.
SQLAlchemy persistence.
Google OR-Tools deterministic optimisation.
Groq API with configurable Llama model, server-side only.
SQLite local demo; PostgreSQL if deployment requires it.

Rules:
1. Inspect repository before editing.
2. Preserve working features.
3. Use FastAPI OpenAPI as API source of truth.
4. Keep server secrets out of browser.
5. Keep business logic and optimisation in backend.
6. Never let LLM override feasibility or cost calculations.
7. Never invent metrics, route geometry, users or success states.
8. Label synthetic data and illustrative landing visuals.
9. Make every CTA/control functional.
10. Require server confirmation for state-changing actions.
11. Include loading, empty, error and unavailable states.
12. Test responsive layouts and keyboard accessibility.
13. Run frontend typecheck/tests/build and backend tests.
14. Report files changed, endpoints tested, commands run and limitations.

Build a coherent working product, not a static marketing mockup connected to fake data.
```

## Product principle

**The landing page earns attention. The demo earns trust. The
optimisation engine earns credibility.**

A visitor should understand the rural freight problem, choose a relevant
path and reach a functioning workflow. A jury should be able to follow
data from shipment entry through optimisation to a proposed trip without
encountering fabricated results.
