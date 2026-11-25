# SajhaLoad Backend

SajhaLoad is a backend-only rural freight aggregation and planning prototype. All included demo records, distances, costs, and recommendations are simulated. They are not actual farmer, transporter, market, or price data. Deterministic business logic makes operational decisions; the optional assistant cannot bypass feasibility checks or approve bookings.

## Requirements

- Python 3.11 or newer
- The project dependencies listed in `requirements.txt`

## Setup

### Windows PowerShell

```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
Copy-Item .env.example .env
```

### macOS/Linux

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
pip install -r requirements.txt
cp .env.example .env
```

The root `.venv` is ignored by Git. Set `DATABASE_URL` to change the default local SQLite database. `GROQ_API_KEY` is optional; the deterministic mock assistant is used when no key is configured.

## Run and test

From the project root:

```powershell
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload
.\.venv\Scripts\python.exe -m pytest
```

Or, after activating the environment on macOS/Linux:

```bash
python -m uvicorn app.main:app --reload
python -m pytest
```

The OpenAPI UI is available at `http://127.0.0.1:8000/docs`. Tables are initialized from SQLAlchemy metadata for this prototype. Add and review database migrations before using a production database.

## Configuration and safety

Copy `.env.example` to `.env`; never commit real credentials. `APP_ENV` must be `development`, `demo`, or `test` and `ALLOW_DESTRUCTIVE_SEED=true` must be explicitly configured before `POST /api/v1/demo/seed` accepts `{"reset": true}`. Keep `CORS_ORIGINS` restricted to trusted origins outside local development.

All stored money is integer paise. Distance and time estimates use an offline synthetic matrix and are labeled `SYNTHETIC`; they are not road quotes. Trips returned by optimisation are proposals and require a human `POST /api/v1/trips/{id}/approve` call before confirmation.

## Hackathon Demo Walkthrough

Use Swagger UI (`/docs`) or follow this endpoint order:

1. `GET /api/v1/health`
2. `POST /api/v1/demo/seed` with `{"seed": 42, "shipment_count": 30, "vehicle_count": 8, "location_count": 12, "unavailable_vehicle_count": 1}`
3. `GET /api/v1/demo/summary`
4. `GET /api/v1/shipments?status=AVAILABLE&limit=20`
5. `POST /api/v1/optimisation/run` with `{"shipment_scope":"AVAILABLE","solver_time_limit_seconds":10,"include_baselines":true}`
6. `GET /api/v1/trips` and `GET /api/v1/trips/{trip_id}` to inspect proposals and per-shipment allocations
7. `GET /api/v1/optimisation/runs/{run_id}/comparison`
8. `GET /api/v1/backhaul/candidates/{trip_id}` to view ranked, non-binding return-load candidates
9. `POST /api/v1/trips/{trip_id}/simulate-cancellation` with `{"reason":"Demo disruption"}`
10. `POST /api/v1/assistant/message` with `{"message":"Explain the simulated optimisation results."}` (the mock provider requires no key)
11. `GET /api/v1/assistant/status`

Optimisation creates trips in `AWAITING_APPROVAL`; it never confirms trips automatically. The cancellation simulation marks the selected vehicle unavailable, cancels the affected trip, and produces replacement proposals or explicit unassigned reasons. API errors use `{"error":{"code":"...","message":"...","details":...}}`.

## MVP simplifications and limitations

- OR-Tools plans pickup/delivery pairs with capacity, route-distance, availability, handling, and hard time-window constraints. Routes are open (they end at the last delivery); deterministic repair may schedule additional sequential trips with remaining vehicle time. A bounded solver is not guaranteed to find a global optimum.
- The MVP uses an explicit synthetic commodity allowlist: `MINI_TRUCK` supports all five commodities; `PICKUP` and `TEMPO` exclude grains; `TRACTOR_TROLLEY` excludes tomatoes. Confirm local vehicle/legal requirements before production use.
- The local route matrix uses straight-line distance with a fixed road-distance factor and average speed; OSRM integration is not included in this MVP.
- Delivery deadlines are hard constraints. Delivery-lateness objective weight is retained in the request/audit contract but not traded against infeasible deadlines.
- Empty-kilometre cost is approximated in the routing objective; the response reports the estimated approach distance separately.
- Baselines assign one shipment per trip. They use the same synthetic distances, availability, feasibility checks, and cost parameters.
- Cost allocation is proportional to shipment weight with a deterministic remainder distribution. It is a transparent baseline, not a universal fairness claim.
- Backhaul candidates are ranked recommendations and are not automatically attached to any trip.
- Metadata-based table creation is for the demo only; use Alembic migrations before production.
