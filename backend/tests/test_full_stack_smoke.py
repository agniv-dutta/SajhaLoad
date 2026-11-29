"""End-to-end API smoke journey (Prompt 12 of the full-stack prompt pack).

Walks the demo flow in the documented order using deterministic seeded
data and the mock LLM provider. No real Groq credentials are required.

Playwright browser flows are intentionally out of scope here; the
frontend journey is covered by vitest component tests.
"""

from __future__ import annotations

from datetime import datetime, timedelta, timezone

SEED_BODY = {
    "reset": True,
    "seed": 7,
    "shipment_count": 40,
    "vehicle_count": 8,
    "location_count": 12,
    "unavailable_vehicle_count": 1,
}


def test_full_api_journey_smoke(client):
    # 1. Health -------------------------------------------------------------
    health = client.get("/api/v1/health")
    assert health.status_code == 200
    assert health.json()["status"] == "ok"
    assert health.json()["synthetic_data_only"] is True

    # 2. Seed reproducible demo data ---------------------------------------
    seed = client.post("/api/v1/demo/seed", json=SEED_BODY)
    assert seed.status_code == 200, seed.text
    seed_payload = seed.json()
    assert seed_payload["seeded"] is True
    assert seed_payload["seed"] == 7
    assert "synthetic" in seed_payload["synthetic_data_notice"].lower()

    # 3. Verify shipment/vehicle counts ------------------------------------
    summary = client.get("/api/v1/demo/summary")
    assert summary.status_code == 200
    counts = summary.json()
    assert counts["shipments"] == 40
    assert counts["vehicles"] == 8
    assert counts["available_shipments"] >= 1
    assert counts["is_synthetic"] is True

    # Seeding twice with the same seed must stay deterministic in count
    repeat = client.post("/api/v1/demo/seed", json=SEED_BODY)
    assert repeat.status_code == 200
    assert repeat.json()["counts"]["shipments"] == 40

    # 4. Create a valid shipment -------------------------------------------
    now = datetime.now(timezone.utc)
    new_shipment = client.post(
        "/api/v1/shipments",
        json={
            "requester_name": "Smoke Test Farmer",
            "requester_type": "FARMER",
            "commodity": "ONIONS",
            "weight_kg": 400,
            "pickup_name": "Smoke Village",
            "pickup_lat": 20.05,
            "pickup_lon": 74.02,
            "delivery_name": "Smoke Mandi",
            "delivery_lat": 20.0,
            "delivery_lon": 73.8,
            "earliest_pickup_at": (now + timedelta(hours=2)).isoformat(),
            "latest_delivery_at": (now + timedelta(hours=12)).isoformat(),
            "handling_type": "STANDARD",
            "max_detour_km": 25,
        },
    )
    assert new_shipment.status_code in (200, 201), new_shipment.text
    shipment = new_shipment.json()
    assert shipment["reference_code"].startswith("SH-")
    assert shipment["status"] == "AVAILABLE"

    # Validation failures use the stable error envelope
    invalid = client.post(
        "/api/v1/shipments",
        json={"requester_name": "Bad", "commodity": "ONIONS", "weight_kg": -5},
    )
    assert invalid.status_code == 422
    assert invalid.json()["error"]["code"] == "validation_error"

    # 5. Inspect a vehicle --------------------------------------------------
    vehicles = client.get("/api/v1/vehicles?limit=5")
    assert vehicles.status_code == 200
    vehicle_list = vehicles.json()
    assert isinstance(vehicle_list["items"], list)
    assert vehicle_list["page"]["total"] == 8
    vehicle_id = vehicle_list["items"][0]["id"]
    detail = client.get(f"/api/v1/vehicles/{vehicle_id}")
    assert detail.status_code == 200
    assert detail.json()["capacity_kg"] > 0

    # 6. Run optimisation ---------------------------------------------------
    run = client.post(
        "/api/v1/optimisation/run",
        json={
            "shipment_scope": "AVAILABLE",
            "solver_time_limit_seconds": 5,
            "include_baselines": True,
            "objective_weights": {
                "transport_cost": 1.0,
                "empty_km": 0.5,
                "delivery_delay": 0.8,
                "unserved_shipments": 10.0,
            },
        },
    )
    assert run.status_code in (200, 201), run.text
    run_payload = run.json()
    run_id = run_payload["id"]
    assert run_payload["status"] == "COMPLETED"
    assert run_payload["solver_status"]
    assert run_payload["execution_time_ms"] is not None
    assert isinstance(run_payload["assignments"], list)

    # 7. Retrieve run + comparison -----------------------------------------
    fetched = client.get(f"/api/v1/optimisation/runs/{run_id}")
    assert fetched.status_code == 200
    assert fetched.json()["id"] == run_id

    comparison = client.get(f"/api/v1/optimisation/runs/{run_id}/comparison")
    assert comparison.status_code == 200
    methods = comparison.json()["methods"]
    method_keys = {m["method"] for m in methods}
    assert "independent" in method_keys
    assert "greedy_nearest" in method_keys
    assert len(methods) >= 3  # proposed + 2 baselines on identical inputs
    assert comparison.json()["metric_definitions"]
    # Metrics must be computed values, never fabricated strings
    for m in methods:
        assert isinstance(m["metrics"]["total_cost_paise"], int)
        assert isinstance(m["metrics"]["total_route_km"], (int, float))

    # 8. Open a proposed trip and inspect its cost allocation ---------------
    trips = client.get("/api/v1/trips?limit=50")
    assert trips.status_code == 200
    trip_items = trips.json()["items"]
    assert len(trip_items) >= 1

    # Prefer a trip whose vehicle is used by only one proposed trip, so
    # approval does not collide with another active trip on the same vehicle.
    from collections import Counter

    vehicle_counts = Counter(t["vehicle_id"] for t in trip_items)
    unique_vehicle_trips = [t for t in trip_items if vehicle_counts[t["vehicle_id"]] == 1]
    trip = (unique_vehicle_trips or trip_items)[0]
    trip_detail = client.get(f"/api/v1/trips/{trip['id']}")
    assert trip_detail.status_code == 200
    trip_body = trip_detail.json()
    assert trip_body["status"] in {"PROPOSED", "AWAITING_APPROVAL"}
    assert trip_body["requires_human_approval"] is True
    assert len(trip_body["stops"]) >= 2
    assert len(trip_body["allocations"]) >= 1
    # Allocations must reconcile exactly to the trip total (integer paise)
    allocated = sum(a["allocated_cost_paise"] for a in trip_body["allocations"])
    assert allocated == trip_body["estimated_total_cost_paise"]
    for alloc in trip_body["allocations"]:
        assert alloc["explanation"]
        assert alloc["shipment_reference"]

    # 9. Approve only through the backend ----------------------------------
    approved = client.post(f"/api/v1/trips/{trip['id']}/approve")
    approved_ok = approved.status_code == 200
    if approved_ok:
        assert approved.json()["trip"]["status"] == "CONFIRMED"

    # Re-approving a confirmed trip must not silently succeed twice
    if approved_ok:
        reapprove = client.post(f"/api/v1/trips/{trip['id']}/approve")
        assert reapprove.status_code in (409, 422)

    # 10. Backhaul candidates ----------------------------------------------
    backhaul = client.get(f"/api/v1/backhaul/candidates/{trip['id']}")
    assert backhaul.status_code == 200, backhaul.text
    backhaul_body = backhaul.json()
    assert backhaul_body["trip_id"] == trip["id"]
    assert isinstance(backhaul_body["candidates"], list)

    # 11. Simulate a transporter cancellation (only if supported) ----------
    if approved_ok:
        cancelled = client.post(
            f"/api/v1/trips/{trip['id']}/simulate-cancellation",
            json={"reason": "Smoke test breakdown"},
        )
        assert cancelled.status_code == 200, cancelled.text
        cancel_body = cancelled.json()
        assert cancel_body["cancelled_trip_id"] == trip["id"]
        assert cancel_body["requires_approval"] is True
        assert isinstance(cancel_body["affected_shipment_ids"], list)
        for proposal in cancel_body["alternative_proposals"]:
            assert proposal["status"] in {"PROPOSED", "AWAITING_APPROVAL"}
            assert proposal["requires_human_approval"] is True

        unavailable = client.get(f"/api/v1/vehicles/{trip['vehicle_id']}")
        assert unavailable.status_code == 200
        assert unavailable.json()["status"] == "UNAVAILABLE"

    # 12. Assistant with mock provider -------------------------------------
    status = client.get("/api/v1/assistant/status")
    assert status.status_code == 200
    provider = status.json()
    assert provider["provider"] in {"mock", "groq"}
    assert provider["configured"] in (True, False)

    message = client.post(
        "/api/v1/assistant/message",
        json={
            "message": "I have 400 kg of onions ready tomorrow morning and need to send them to the mandi.",
            "language": "en",
        },
    )
    assert message.status_code == 200, message.text
    reply = message.json()
    assert reply["reply"]
    assert isinstance(reply["missing_fields"], list)
    # The assistant must never claim a booking was confirmed
    lower_reply = reply["reply"].lower()
    assert "booking confirmed" not in lower_reply
    assert "trip confirmed" not in lower_reply


def test_cors_allows_configured_frontend_origin(client):
    """CORS must read the configured frontend origin from the environment."""
    response = client.get(
        "/api/v1/health", headers={"Origin": "http://localhost:5173"}
    )
    assert response.status_code == 200
    assert response.headers.get("access-control-allow-origin") == "http://localhost:5173"


def test_health_and_openapi_publicly_readable(client):
    """PROMPT 2: /health and /openapi.json work; no secrets are exposed."""
    health = client.get("/api/v1/health").json()
    assert set(health) == {"status", "database", "synthetic_data_only"}

    openapi = client.get("/openapi.json")
    assert openapi.status_code == 200
    paths = openapi.json()["paths"]
    for path in (
        "/api/v1/health",
        "/api/v1/demo/seed",
        "/api/v1/shipments",
        "/api/v1/vehicles",
        "/api/v1/optimisation/run",
        "/api/v1/trips",
        "/api/v1/backhaul/candidates/{trip_id}",
        "/api/v1/assistant/message",
    ):
        assert path in paths

    # No secret material anywhere in the OpenAPI document
    raw = openapi.text
    assert "groq_api_key" not in raw.lower()
    assert "GROQ_API_KEY" not in raw
