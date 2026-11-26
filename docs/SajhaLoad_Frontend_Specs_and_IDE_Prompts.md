# SajhaLoad Frontend Product & IDE Prompt Pack

## A distinctive, grassroots-first interface for rural freight coordination

**Product:** SajhaLoad -- Intelligent Rural Freight Aggregation &
Optimisation\
**Hackathon:** Tech4Bharat -- GAVS Hackathon\
**Theme:** Rural FMCG and Logistics\
**Problem Statement:** PS 5.3 -- Rural freight moves half-empty, late
and at high cost\
**Frontend:** React + Vite + TypeScript (recommended)\
**Backend:** Python + FastAPI, SQLAlchemy, synthetic demo data,
OR-Tools, Groq + Llama

------------------------------------------------------------------------

# 1. Creative direction: Mandi Fieldbook

Do not build another generic AI/SaaS dashboard. SajhaLoad should feel
like a modern field instrument for India's rural supply chain: part
mandi ledger, part route atlas, part cooperative dispatch board.

Visual inspiration: - Hand-painted produce-crate markings. -
Agricultural market ledgers and weighing slips. - Rural road signboards
and painted truck lettering. - Topographic route maps and field
boundaries. - Bright produce colours, woven sacks, paper labels and
transport tokens.

The product should feel grounded, energetic, practical and trustworthy.
It must still look polished enough for a national hackathon jury.

**Core idea:** technology should help farmers, small businesses and
transporters coordinate resources they already have. Do not use
patronising rural stereotypes, cartoon farmers or "helping the poor"
language.

## Brand voice

-   Direct, warm, practical and respectful.
-   Prefer "Loads", "Vehicles", "Trips", "Ready to move", "Needs a
    vehicle", "Return load".
-   Avoid jargon in farmer-facing flows.
-   Explain technical terms in the coordinator/optimisation view.
-   Never imply that the product has real field deployment or validated
    savings.

------------------------------------------------------------------------

# 2. Unique colour system: Mandi Monsoon

Use a lively palette inspired by jamun ink, turmeric, guava, leaf greens
and unbleached produce-paper. It should feel Indian and agricultural
without falling into the predictable green-and-brown farm template.

  -----------------------------------------------------------------------
  Token                   Hex                     Use
  ----------------------- ----------------------- -----------------------
  Jamun Ink               `#30243B`               Main text, dark
                                                  navigation, strong
                                                  contrast surfaces

  Turmeric                `#F3BE43`               Primary action, active
                                                  selection, key
                                                  highlights

  Guava                   `#E66B55`               Alerts, attention,
                                                  high-priority states

  Leaf                    `#356B4D`               Success, available
                                                  vehicles, confirmed
                                                  states

  Rice Paper              `#F7F1E5`               Main canvas background

  Chalk                   `#FFFCF5`               Cards and form surfaces

  Monsoon Blue            `#A9C9D2`               Map/water/secondary
                                                  information

  Brinjal                 `#655274`               Secondary accent and
                                                  data series

  Ink Muted               `#746B78`               Secondary text

  Line                    `#DDD4C6`               Borders and separators
  -----------------------------------------------------------------------

### Colour rules

-   Rice Paper is the main background; avoid pure white everywhere.
-   Jamun Ink provides text contrast and occasional dark panels.
-   Turmeric is the main action colour; use dark text on it.
-   Guava is for warnings and attention, not decoration.
-   Leaf is for positive operational states, not every green element.
-   Monsoon Blue and Brinjal support maps, charts and secondary states.
-   Never use colour alone to communicate a status; pair it with text
    and an icon/shape.
-   Check contrast for every text/background combination.

### Visual motifs -- use sparingly

-   Fine dotted route lines.
-   Numbered stop markers inspired by painted road signs.
-   Dashed borders reminiscent of ledger perforations.
-   Tiny commodity-category stamps or labels.
-   Subtle paper grain only in static background artwork, never behind
    dense text.
-   Crate-tag labels rather than pill-shaped UI everywhere.

Avoid glassmorphism, large blurry gradient blobs, neon glows, excessive
shadows, giant rounded SaaS cards, decorative AI sparkles and generic
icon grids.

------------------------------------------------------------------------

# 3. Typography: distinctive but readable

Avoid the standard Inter + Poppins + Roboto combination.

Recommended pairing: - **Headings:** Bricolage Grotesque -- expressive,
compact and distinctive. - **Interface/body:** Instrument Sans -- clear
and readable. - **Numbers/IDs/metrics:** IBM Plex Mono -- ledger-like
precision for shipment IDs, weights, prices and route metrics.

Use tabular numerals for weights, distances and currency. Use uppercase
sparingly for metadata. Avoid ultra-light weights and decorative fonts
for paragraphs. Load fonts reliably and provide system fallbacks.

------------------------------------------------------------------------

# 4. Users and experience principles

Design for three roles within one coherent product, not three
disconnected apps.

## Farmer / shipper

Needs to register a shipment quickly, understand whether a shared trip
is available, review an estimated contribution, approve/decline a
proposed trip and get help in plain language.

UX: mobile-first, large tap targets, minimal required fields, plain
labels, clear progress and confirmation. Support assisted entry. English
and Hindi can be prepared for, but do not fake translations.

## Transporter

Needs to register vehicle capacity and availability, review proposed
trips, inspect route stops and trip economics, accept/reject proposals,
find return loads and report unavailability.

UX: prioritise trip cards, capacity, distance, stop order and proposed
cost/earnings information. Never show a trip as confirmed before
approval.

## Coordinator / demo operator

Needs to inspect shipment and vehicle pools, run optimisation, compare
independent/greedy/SajhaLoad outcomes, inspect unassigned shipments,
review trips and allocations, simulate cancellation and inspect
synthetic-data assumptions.

UX: desktop-first operational workspace, responsive, dense enough for
analysis without becoming a spreadsheet wall. Prominent "Run
optimisation" action.

A role switcher can switch demo perspectives. Do not imply production
authentication or security unless actually implemented.

------------------------------------------------------------------------

# 5. Information architecture

Use a responsive shell with a compact left rail on desktop and bottom
navigation or a drawer on mobile.

Primary navigation: 1. **Field Overview** -- operational summary and
next actions. 2. **Shipments** -- create, browse and inspect shipment
requests. 3. **Vehicles** -- available capacity, details and
availability. 4. **Optimise Loads** -- run optimisation and compare
baselines. 5. **Trips** -- proposed, awaiting approval, confirmed and
completed. 6. **Return Loads** -- backhaul candidate discovery. 7.
**Sajha Assistant** -- natural-language assistance. 8. **Demo & Data**
-- seed/reset synthetic data and disclose assumptions.

------------------------------------------------------------------------

# 6. Required screens and behaviour

## 6.1 Welcome / landing

Headline: **"More produce moving. Fewer journeys wasted."**

Supporting line: "Bring nearby loads together, find a feasible vehicle
and share the journey more transparently."

Actions: - Explore as a farmer. - Explore as a transporter. - Open
coordination desk.

Visual: an illustrated route atlas with several village pickup markers
converging on a mandi, small cargo-vehicle silhouette and commodity tags
such as ONIONS, TOMATOES and GRAINS. Avoid generic gradient hero
artwork.

Include a compact strip: Register → Combine → Optimise → Share.

## 6.2 Field Overview

This is the main hackathon demo screen.

Top area: - Greeting and demo region. - Persistent **SIMULATED DEMO
DATA** banner. - Last optimisation timestamp and seed. - Primary "Run
optimisation" action.

Metrics populated only from APIs: - Available shipments. - Available
vehicles. - Proposed trips. - Unassigned shipments. - Estimated planned
freight cost. - Capacity utilisation.

Main content: - Map/route canvas with pickup, delivery and vehicle
markers. - "Needs attention" list: unassigned shipments, unavailable
vehicles, trips awaiting approval. - Recent optimisation run. - Compact
comparison of Independent vs Greedy vs SajhaLoad once benchmark data
exists.

Do not invent default values. Show an empty state before seeding.
Distinguish current database counts from solver output and simulated
benchmark results.

## 6.3 Shipment list

Search by reference, requester or commodity. Filter by status,
commodity, pickup region and date. Use a desktop table and readable
mobile cards. Show weight, pickup, destination, requested window,
handling type and status. Mark synthetic records.

Actions: view details, create shipment, edit only where backend state
rules permit.

Empty state: "No loads in the field yet. Add a shipment or seed the demo
dataset."

## 6.4 Create shipment flow

Use a guided flow, not one intimidating form.

**Step 1 -- What is moving?** - Commodity. - Weight in kg. - Handling
requirements. - Requester type/name.

**Step 2 -- Where is it moving?** - Pickup and delivery location. -
Coordinates. - Map pin selection if available. - Never invent
coordinates from free-text place names.

**Step 3 -- When should it move?** - Earliest pickup. - Latest
delivery. - Optional maximum detour. - Optional maximum cost.

**Review** - Human-readable summary. - "Save shipment request". -
Success state with generated reference.

Preserve values after validation errors. Use clear units and
local-time-safe date conversion. Never claim success before the API
responds.

## 6.5 Shipment detail

Show reference/status, commodity/weight, pickup/destination, time
window, handling requirements, current trip assignment, cost allocation
when available and status timeline where supported.

Actions must reflect backend state. Do not show "Confirm booking" for an
infeasible or unapproved trip.

## 6.6 Vehicles

List/card fields: vehicle code/type, payload capacity, current load if
assigned, availability, operating cost assumptions, supported handling,
current location and status.

Detail: capacity meter, proposed route, trip association and
availability window. Mark unavailable only with confirmation and respect
backend state rules. Do not show fake live GPS.

## 6.7 Optimise Loads -- product centrepiece

Headline: **"Turn scattered loads into a coordinated journey."**

Controls: - All available shipments or selected IDs. - Solver time
limit. - Include baselines toggle. - Advanced objective weights in a
collapsed panel. - Run optimisation button.

During execution show a genuine loading state and elapsed time if
supplied. Do not fake solver progress.

Results: - Run ID, solver status, runtime, seed and distance source. -
Proposed trips. - Unassigned shipments and reasons. - Estimated cost,
distance, capacity utilisation. - Empty kilometres and delivery delay
only if backend returns them. - Independent vs Greedy vs SajhaLoad
comparison.

Use a compact chart and readable table. Explain metrics. Do not show
percentage improvement when baseline is zero or comparison is invalid.

Trip result card: - Vehicle. - Assigned shipments. - Total load/capacity
and utilisation. - Ordered stops. - Distance/duration. - Cost breakdown
and per-shipment allocation. - Status: PROPOSED / AWAITING APPROVAL.

## 6.8 Trips

Filters/tabs: Proposed, Awaiting approval, Confirmed, In transit,
Completed, Cancelled / reassignment required.

Trip detail: - Route map and ordered stop list. - Vehicle/operator. -
Shipment manifest. - Load/capacity. - Cost allocation. - Approval state
and timeline.

Actions: approve proposed trip, cancel trip, simulate vehicle
cancellation (coordinator/demo only), inspect reassignment proposals.

Approval/cancellation require confirmation. UI reflects backend
response, not optimistic success.

## 6.9 Return Loads / backhaul

Headline: **"Find a compatible load for the return journey."**

Candidate cards show shipment reference, commodity, pickup/delivery,
added distance, estimated time, capacity impact, incremental estimated
cost and compatibility reasons.

Never describe a candidate as a guaranteed return booking. Do not attach
it automatically to a confirmed trip.

## 6.10 Sajha Assistant

A compact assistant panel integrated into the operational workspace, not
a giant chatbot homepage.

Suggested prompts: - "I have 400 kg of onions ready tomorrow morning." -
"Why was this shipment left unassigned?" - "Explain how this trip's cost
is divided." - "Find possible return loads for this vehicle."

Show natural-language response, extracted fields, missing details,
clarification questions, tool actions/results and a "Draft only"
indicator where relevant.

The assistant must never invent missing locations/dates, confirm trips,
modify costs, override OR-Tools or claim a tool succeeded when the API
failed. If Groq is unavailable, show a clear unavailable state while
deterministic features continue working.

## 6.11 Demo & Data

Show: - Seed demo data. - Reset demo data with destructive
confirmation. - Seed and record counts if supported. - Synthetic-data
disclaimer. - Current dataset counts. - Distance source: synthetic or
OSRM. - LLM provider status: mock or Groq. - Backend health.

Never imply seeded records are actual farmers, transporters or
shipments.

------------------------------------------------------------------------

# 7. Maps and charts

## Map

Use React Leaflet with OpenStreetMap tiles, subject to tile-provider
usage policies.

-   Distinguish pickup, delivery and vehicle markers.
-   Number ordered stops.
-   Distinguish multiple trips accessibly.
-   Include a legend and fit-to-route control.
-   Provide an ordered-list alternative for accessibility/mobile.
-   If map tiles or routing are unavailable, show a clear fallback
    rather than a blank panel.
-   Planned routes only; no fake live GPS.

## Charts

Use Recharts only when useful: - Baseline comparison bars. - Capacity
utilisation. - Shipment status distribution. - Cost allocation
breakdown.

Charts must use API values and label simulated benchmarks. Avoid
decorative charts with invented data.

------------------------------------------------------------------------

# 8. Frontend stack and folder structure

Recommended for a two-person team:

  Concern        Recommendation
  -------------- -----------------------------------------------------------
  Framework      React + Vite
  Language       TypeScript
  Styling        CSS Modules or plain CSS with design tokens
  Routing        React Router
  Server state   TanStack Query
  Forms          React Hook Form + Zod
  HTTP           Typed fetch wrapper or Axios
  Maps           React Leaflet + Leaflet
  Charts         Recharts, only where useful
  Icons          Lucide React, used selectively
  Testing        Vitest + React Testing Library + Playwright for key flows

Do not use a generic Tailwind dashboard template. Build a small
intentional design system with CSS variables. If the repository already
has a working frontend stack, adapt rather than replace it.

``` text
frontend/
├── public/
│   ├── favicon.svg
│   └── images/
├── src/
│   ├── app/
│   │   ├── App.tsx
│   │   ├── router.tsx
│   │   └── providers.tsx
│   ├── assets/
│   ├── components/
│   │   ├── layout/
│   │   ├── navigation/
│   │   ├── feedback/
│   │   ├── data-display/
│   │   ├── maps/
│   │   ├── forms/
│   │   └── ui/
│   ├── features/
│   │   ├── overview/
│   │   ├── shipments/
│   │   ├── vehicles/
│   │   ├── optimisation/
│   │   ├── trips/
│   │   ├── backhaul/
│   │   ├── assistant/
│   │   └── demo-data/
│   ├── hooks/
│   ├── lib/
│   │   ├── api/
│   │   ├── formatters/
│   │   ├── validators/
│   │   └── constants/
│   ├── styles/
│   │   ├── tokens.css
│   │   ├── global.css
│   │   └── typography.css
│   ├── types/
│   └── main.tsx
├── .env.example
├── package.json
└── README.md
```

------------------------------------------------------------------------

# 9. Backend API integration

Use one configurable API base URL:

`VITE_API_BASE_URL=http://localhost:8000/api/v1`

Create typed API clients. Keep network calls out of UI components.

  ------------------------------------------------------------------------------
  Feature                             Endpoint family
  ----------------------------------- ------------------------------------------
  Health                              `GET /health`

  Demo                                `POST /demo/seed`, `GET /demo/summary`

  Shipments                           `/shipments`

  Vehicles                            `/vehicles`

  Optimisation                        `POST /optimisation/run`,
                                      `GET /optimisation/runs/{id}`

  Comparison                          `GET /optimisation/runs/{id}/comparison`

  Trips                               `/trips`

  Backhaul                            `GET /backhaul/candidates/{trip_id}`

  Assistant                           `POST /assistant/message`,
                                      `GET /assistant/status`
  ------------------------------------------------------------------------------

**The final backend Pydantic schemas and OpenAPI document are the source
of truth.** Inspect `/openapi.json` or `/docs` before implementing API
calls. Do not guess response fields. If an endpoint does not exist,
create a typed adapter interface and clearly labelled unavailable/mock
state; do not silently fabricate production data.

Handle loading, empty, error, partial data, retry, timeout, API
unavailable, validation errors and mutation success/failure.

------------------------------------------------------------------------

# 10. IDE prompts -- execute in order

Paste each prompt separately into Cursor, Claude Code or another coding
IDE. Inspect the output and run checks after each stage.

## PROMPT 1 -- Inspect workspace and scaffold frontend

``` text
We are building the SajhaLoad frontend, an Indian rural freight aggregation and optimisation product for Tech4Bharat Hackathon PS 5.3.

The backend is Python + FastAPI. First inspect the existing repository and backend API contract. Do not overwrite working code. If a frontend exists, adapt it rather than creating a duplicate.

Recommended stack:
- React + Vite
- TypeScript
- React Router
- TanStack Query
- React Hook Form + Zod
- CSS Modules/plain CSS with CSS variables
- React Leaflet for maps
- Recharts only for useful charts
- Vitest + React Testing Library

Create the scaffold using the folder structure in this prompt pack.

Set up routes, providers, typed API client, shared error handling, VITE_API_BASE_URL, .env.example, responsive global CSS, design token files, route loading/error boundaries, backend health indicator and README setup/run/test commands.

Do not create fake dashboard metrics. Do not implement every feature screen in this prompt. Do not use a generic SaaS template or large prebuilt dashboard kit.

At the end, report files created, commands run and test/build results.
```

## PROMPT 2 -- Implement the Mandi Monsoon design system

``` text
Implement the SajhaLoad visual design system. This is a critical brand requirement.

Creative concept: "Mandi Fieldbook" – a rural logistics coordination tool inspired by produce-crate markings, mandi ledgers, painted rural signboards and route atlases.

Use these exact CSS colour tokens:
Jamun Ink #30243B
Turmeric #F3BE43
Guava #E66B55
Leaf #356B4D
Rice Paper #F7F1E5
Chalk #FFFCF5
Monsoon Blue #A9C9D2
Brinjal #655274
Ink Muted #746B78
Line #DDD4C6

Typography:
- Bricolage Grotesque for headings.
- Instrument Sans for interface/body.
- IBM Plex Mono for metrics and IDs.

Avoid Inter, Poppins, Roboto, generic gradients, glassmorphism, neon glows, excessive shadows and over-rounded SaaS cards.

Create CSS tokens, responsive typography, button variants, form controls, focus/error states, status labels with text and icon, cards, tables, drawers, dialogs, tabs, tooltips, empty states, commodity tags and route-stop markers.

Use restrained dotted route paths, ledger separators, crate-tag labels and numbered stop markers. Check contrast and reduced-motion support.

Create an internal design-system showcase route. Do not build feature screens yet.
```

## PROMPT 3 -- Build application shell and navigation

``` text
Build the SajhaLoad application shell using the Mandi Monsoon design system.

Desktop: compact left navigation rail/sidebar, SajhaLoad wordmark, navigation for Field Overview, Shipments, Vehicles, Optimise Loads, Trips, Return Loads, Sajha Assistant and Demo & Data. Main Rice Paper canvas and slim context bar with demo region, backend status and role switcher.

Mobile: compact top bar and bottom navigation for primary destinations; secondary destinations in a labelled drawer. Ensure large touch targets and no horizontal overflow.

Add demo role switcher for Farmer/Shipper, Transporter and Coordinator. This changes demo perspective only; do not imply production authentication.

Add active navigation, responsive navigation, breadcrumbs where useful, toast system, error boundary, synthetic-data banner and backend connectivity indicator.

Every visible navigation item must lead to a working route or implemented placeholder. No dead buttons and no fake data.
```

## PROMPT 4 -- Build welcome and Field Overview

``` text
Build the SajhaLoad welcome page and Field Overview.

Welcome headline: "More produce moving. Fewer journeys wasted."
Supporting line: "Bring nearby loads together, find a feasible vehicle and share the journey more transparently."

Actions: Explore as a farmer, Explore as a transporter, Open coordination desk.

Use an original route-atlas visual with pickup points converging toward a mandi. No generic AI-brain artwork or gradient hero.

Field Overview metrics must come from backend: available shipments, available vehicles, proposed trips, unassigned shipments, estimated planned freight cost and capacity utilisation.

Include persistent SIMULATED DEMO DATA banner when appropriate, region/dataset context, last run and seed metadata, Run Optimisation action, map/route canvas, needs-attention list and recent run comparison.

Inspect OpenAPI before API calls. Do not invent or hardcode metrics. Show a useful empty state before seeding. Distinguish database counts from solver output and simulated benchmark results. Include loading/error/retry/API-unavailable states.
```

## PROMPT 5 -- Build shipment management and creation flow

``` text
Implement shipment list, guided create flow, detail and permitted edit flows.

List: search by reference/requester/commodity; filter by status, commodity, pickup region and date; desktop table and mobile cards; show weight, pickup, destination, time window, handling and status; mark synthetic records.

Create flow:
Step 1: commodity, weight, handling, requester.
Step 2: pickup/destination and coordinates.
Step 3: earliest pickup, latest delivery, optional detour and cost limit.
Step 4: review and save.

Use React Hook Form and Zod. Preserve values after errors. Never invent coordinates from free-text place names. Require map pin or valid coordinates if the API requires them.

Use actual backend schemas. Show generated reference only after API success. Include loading, error, empty and success states.
```

## PROMPT 6 -- Build vehicle management

``` text
Implement vehicle list, detail, create/edit where supported and availability management using actual backend endpoints.

Show vehicle code/type, payload capacity, current assigned load, capacity utilisation, location, availability window, operating cost assumptions, supported handling and status.

Vehicle detail should show capacity meter, proposed route and trip association. Mark unavailable only with confirmation and respect backend state rules. Never show fake live GPS.

Include loading, error, empty and mobile states. Do not invent records in API mode.
```

## PROMPT 7 -- Build the Optimise Loads experience

``` text
Build the central SajhaLoad Optimise Loads workflow.

Headline: "Turn scattered loads into a coordinated journey."

Controls: all available or selected shipments, solver time limit, include-baselines toggle, advanced objective weights in collapsed panel and Run Optimisation.

Call the actual POST /optimisation/run endpoint using its OpenAPI schema. Show genuine loading state; do not fake solver progress.

Results: run ID, solver status/runtime, seed/distance source, proposed trips, unassigned shipments/reasons, estimated cost, distance, utilisation, and empty kilometres/delivery delay only if backend returns them.

Compare Independent allocation, Greedy nearest-vehicle and SajhaLoad optimiser. Use one useful chart and a readable table. Explain metrics. Never invent percentage improvements.

Trip result cards show vehicle, manifest, load/capacity, utilisation, ordered stops, distance/duration, cost allocation and proposal status.
```

## PROMPT 8 -- Build trip management and approval

``` text
Implement trip views for Proposed, Awaiting approval, Confirmed, In transit, Completed and Cancelled/reassignment required.

Trip detail: route map and ordered stop list, vehicle/operator, manifest, load/capacity, cost allocation, approval state and timeline.

Actions: approve proposed trip, cancel trip, simulate vehicle cancellation in coordinator/demo mode and inspect reassignment proposals.

Require confirmation dialogs. Never optimistically show a confirmed trip before backend response. Respect state transitions, prevent duplicate actions and show API errors. Provide mobile trip cards and an ordered-stop list alternative to the map.
```

## PROMPT 9 -- Build Return Loads / backhaul

``` text
Implement Return Loads using the actual backhaul candidate endpoint.

Headline: "Find a compatible load for the return journey."

Show candidate shipment reference, commodity, pickup/delivery, added distance, estimated time, capacity impact, incremental estimated cost, compatibility status and reasons.

Allow inspection and proposal actions only if supported by backend. Clearly label candidates as suggestions, never guaranteed bookings. Do not automatically attach a load to a confirmed trip. Provide useful empty states.
```

## PROMPT 10 -- Build Sajha Assistant

``` text
Implement a compact Sajha Assistant integrated into the operational workspace, not a generic chatbot homepage.

Suggested prompts:
"I have 400 kg of onions ready tomorrow morning."
"Why was this shipment left unassigned?"
"Explain how this trip's cost is divided."
"Find possible return loads for this vehicle."

Show answer, extracted fields, missing details, clarification questions, tool actions/results and Draft only indicator.

Integrate POST /assistant/message and GET /assistant/status using actual schemas. Never invent missing details, confirm trips, modify costs, override OR-Tools or claim tool success when API fails. If Groq is unavailable, show a graceful unavailable state and keep deterministic features working.
```

## PROMPT 11 -- Build Demo & Data control room

``` text
Build a Demo & Data page for jury trust and reproducibility.

Show backend health, synthetic dataset status, shipment/vehicle/trip counts, seed, distance source, LLM provider mode (mock/Groq) and last optimisation metadata.

Actions: seed demo data and reset demo data. Configure seed/record counts only if supported. Reset requires destructive confirmation and must respect backend environment safeguards.

Display: "Demo records and benchmark outputs are synthetic and are not actual farmer or transporter transactions."

Use actual API responses. Distinguish unavailable from unhealthy. Never fabricate provider status.
```

## PROMPT 12 -- Accessibility and responsive polish

``` text
Perform an accessibility and responsive UX pass.

Check keyboard navigation, visible focus, semantic landmarks, form labels, validation announcements, dialog focus, chart descriptions, colour contrast, non-colour status indicators, touch target sizes, mobile overflow, reduced motion, loading skeletons, error states and retry actions.

Keep the Mandi Fieldbook identity. Do not replace it with generic component-library styling. Test narrow mobile, tablet and desktop breakpoints and fix real layout issues.
```

## PROMPT 13 -- API contract audit

``` text
Audit every frontend API integration against the running FastAPI OpenAPI document.

Check base URL, paths, request/response fields, nullability, enums, dates, money formatting, pagination, errors, loading/retry states and mutation invalidation.

Remove hardcoded sample metrics and fake success responses from production-facing screens. If an endpoint is not implemented, show clearly labelled unavailable/coming-soon state.

Generate TypeScript types from OpenAPI if practical. Do not maintain contradictory types manually. Run type check, lint, tests and production build. Report contract mismatches.
```

## PROMPT 14 -- Final product and demo-readiness review

``` text
Review SajhaLoad as a product designer, frontend engineer and hackathon jury member. Do not redesign from scratch; preserve Mandi Fieldbook.

Check:
1. Can a first-time user understand the product in 10 seconds?
2. Can a farmer create a shipment without technical knowledge?
3. Can a transporter understand a proposed trip and its economics?
4. Can a coordinator run optimisation and compare all three methods?
5. Are unassigned reasons understandable?
6. Are cost allocations transparent?
7. Are backhaul candidates distinguished from confirmed bookings?
8. Is cancellation recovery understandable?
9. Are synthetic data and simulated metrics disclosed?
10. Does every visible action work?

Fix dead buttons, misleading status, fake metrics, poor mobile layouts, weak contrast and confusing forms.

Run TypeScript checks, lint, unit/component tests, key end-to-end flows and production build. Report completed flows, limitations and exact demo instructions.
```

------------------------------------------------------------------------

# 11. Enhancement prompts -- after the core frontend works

## ENHANCEMENT 1 -- Simplified assisted mode

``` text
Add an optional simplified interaction mode for users who prefer fewer fields and guided steps.

Use plain-language labels, one task per screen, larger controls, clear progress, commodity selection with text and simple illustrations, location selection with map/list alternatives, review before submission and a clear confirmation reference after API success.

Do not assume users are illiterate. This is an optional usability mode, not a patronising separate interface. Preserve backend contracts.
```

## ENHANCEMENT 2 -- Hindi language support

``` text
Add proper English/Hindi internationalisation with central translation dictionaries. Translate navigation, forms, errors, statuses and assistant UI. Keep IDs and numeric units consistent. Use a Devanagari-capable font fallback. Test wrapping and layout expansion. Do not claim support for languages that have not been translated and reviewed.
```

## ENHANCEMENT 3 -- Route comparison and map interactions

``` text
Improve route visualisation: select trip to focus map, numbered ordered stops, distinct pickup/delivery markers, route legend, fit-to-route, stop details and accessible stop list.

Do not show live GPS. Do not invent geometry if OSRM is unavailable. Label the source and preserve the stop list fallback.
```

## ENHANCEMENT 4 -- Cost transparency

``` text
Create a trip cost transparency view showing fixed cost, distance cost, configured surcharge, total, each shipment's weight, allocation share, allocated amount, strategy and explanation.

Use backend values only. Explain that allocation is a configured policy, not a guaranteed market price. Ensure allocations reconcile exactly.
```

## ENHANCEMENT 5 -- Scenario comparison theatre

``` text
Create an interactive scenario comparison page for the jury. Compare Independent, Greedy and SajhaLoad using actual returned metrics, trip counts and unassigned shipments. Include scenario assumptions, seed and solver configuration. Explain trade-offs; do not hardcode improvement percentages or hide cases where a baseline performs better.
```

## ENHANCEMENT 6 -- PWA readiness

``` text
Assess whether SajhaLoad should support installable PWA behaviour. If appropriate, add manifest/installability, cache safe static assets only, show offline status and explain connectivity requirements. Never cache sensitive operational responses without a privacy design. Never allow offline approvals/bookings to appear successful.
```

------------------------------------------------------------------------

# 12. Demo narrative the interface must support

The UI should make this 2--3 minute story easy:

1.  Open Field Overview and show the synthetic-data disclosure.
2.  Seed a reproducible dataset.
3.  Inspect fragmented shipments.
4.  Inspect available vehicle capacity.
5.  Run Independent, Greedy and SajhaLoad optimisation.
6.  Compare actual cost, distance and utilisation metrics.
7.  Open a proposed trip and show the consolidated manifest.
8.  Explain transparent cost allocation.
9.  Inspect a compatible return-load candidate.
10. Simulate vehicle cancellation and show alternative proposals.
11. Ask Sajha Assistant why a shipment was unassigned or how a trip was
    formed.

The jury should see a product making operational decisions
transparently, not just attractive screens.

------------------------------------------------------------------------

# 13. Definition of done -- frontend MVP

-   [ ] Responsive application shell and navigation.
-   [ ] Mandi Monsoon design system consistently applied.
-   [ ] Welcome page explains value proposition.
-   [ ] Field Overview uses backend data.
-   [ ] Synthetic-data banner appears when appropriate.
-   [ ] Shipment list/create/detail work.
-   [ ] Vehicle list/detail work.
-   [ ] Optimisation can be triggered.
-   [ ] Results show actual solver status and metrics.
-   [ ] Baseline comparison uses identical run data.
-   [ ] Trip detail and approval flows work.
-   [ ] Backhaul candidates are labelled as suggestions.
-   [ ] Cancellation recovery proposals are visible.
-   [ ] Assistant works with Groq or graceful mock/unavailable mode.
-   [ ] Demo data can be seeded/reset with confirmation.
-   [ ] No invented metrics or fake success states.
-   [ ] Mobile layout is usable.
-   [ ] Keyboard navigation and contrast checked.
-   [ ] Type checking, tests and production build pass.

------------------------------------------------------------------------

# 14. Two-person team split

  -----------------------------------------------------------------------
  Phase                   Developer 1             Developer 2
  ----------------------- ----------------------- -----------------------
  Foundation              App scaffold, routing,  Design tokens,
                          API client              typography, component
                                                  primitives

  Core screens            Shipments and vehicles  App shell, overview,
                                                  responsive navigation

  Core demo               Optimisation results    Maps, comparison charts
                          and trip detail         and cost visualisation

  Workflows               Trip approval,          Assistant and Demo &
                          backhaul, cancellation  Data

  Integration             API contracts and state Responsive QA,
                          handling                accessibility and demo
                                                  polish
  -----------------------------------------------------------------------

Agree on shared types, API contracts and design tokens before splitting
feature work. Split by ownership, not arbitrary page count.

------------------------------------------------------------------------

# 15. Persistent IDE instruction

Paste this at the start of every major frontend coding session:

``` text
You are implementing the SajhaLoad frontend.

Product identity:
SajhaLoad is an Indian rural freight aggregation and optimisation platform for farmers, small businesses and transport operators.

Visual identity:
"Mandi Fieldbook" – a practical field coordination tool inspired by produce-crate markings, mandi ledgers, painted rural signboards and route atlases.

Colour palette:
Jamun Ink #30243B
Turmeric #F3BE43
Guava #E66B55
Leaf #356B4D
Rice Paper #F7F1E5
Chalk #FFFCF5
Monsoon Blue #A9C9D2
Brinjal #655274

Typography:
Bricolage Grotesque for headings.
Instrument Sans for interface text.
IBM Plex Mono for metrics and IDs.

Engineering rules:
1. Inspect the existing project before editing.
2. Preserve working code and API contracts.
3. Use actual FastAPI OpenAPI as the API source of truth.
4. Keep network calls in a typed API layer, not UI components.
5. Never hardcode dashboard metrics once API integration is enabled.
6. Never fake API success, optimisation progress or live GPS.
7. Label synthetic data and simulated results clearly.
8. Never let the LLM bypass deterministic backend decisions.
9. Make every visible button and navigation item functional.
10. Include loading, empty, error and success states.
11. Design mobile-first for farmer tasks and responsive for coordinator workflows.
12. Maintain accessibility and keyboard support.
13. Avoid generic SaaS layouts, default dashboard kits, AI gradients, glassmorphism and excessive rounded cards.
14. Run type checks, tests and production build after meaningful changes.
15. Report files changed, checks run and known limitations at the end of each task.

Build a coherent practical tool for rural freight coordination, not a collection of decorative mockup screens.
```

## Final product principle

**SajhaLoad should look like it belongs on the ground, but work with the
precision of a logistics engine.**

The farmer should see a simple, respectful way to move a shipment. The
transporter should see a clear and useful trip. The coordinator and jury
should see the optimisation logic, constraints and measurable
trade-offs.

That is the balance this frontend must achieve.
