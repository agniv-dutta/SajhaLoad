from __future__ import annotations

from datetime import datetime, timedelta, timezone

from app.optimisation.distance_matrix import SyntheticDistanceMatrix
from app.services.demo_data_service import DemoDataService
from app.utils.money import allocate_proportional_paise


def _shipment_payload():
    now = datetime.now(timezone.utc)
    return {
        "requester_name": "Demo Farmer A",
        "requester_type": "FARMER",
        "commodity": "ONIONS",
        "weight_kg": 100,
        "pickup_name": "Sample Village",
        "pickup_lat": 19.5,
        "pickup_lon": 73.5,
        "delivery_name": "Fictional Mandi",
        "delivery_lat": 19.51,
        "delivery_lon": 73.51,
        "earliest_pickup_at": now.isoformat(),
        "latest_delivery_at": (now + timedelta(days=2)).isoformat(),
        "handling_type": "STANDARD",
        "max_detour_km": 100,
    }


def _vehicle_payload():
    now = datetime.now(timezone.utc)
    return {
        "operator_name": "Fictional Demo Operator",
        "vehicle_type": "PICKUP",
        "capacity_kg": 500,
        "cost_per_km_inr": "20.00",
        "fixed_trip_cost_inr": "100.00",
        "current_lat": 19.49,
        "current_lon": 73.49,
        "available_from": now.isoformat(),
        "available_until": (now + timedelta(days=2)).isoformat(),
        "max_route_km": 500,
        "supported_handling_types": ["STANDARD"],
    }


def test_health_and_schema_validation(client):
    assert client.get("/api/v1/health").json()["status"] == "ok"
    invalid = _shipment_payload()
    invalid["pickup_lat"] = 91
    assert client.post("/api/v1/shipments", json=invalid).status_code == 422


def test_seed_generator_is_repeatable():
    first = DemoDataService._make_locations(__import__("random").Random(42), 8)
    second = DemoDataService._make_locations(__import__("random").Random(42), 8)
    different = DemoDataService._make_locations(__import__("random").Random(43), 8)
    assert first == second
    assert first != different


def test_money_allocation_reconciles_exactly():
    allocations = allocate_proportional_paise(101, [1, 1, 1])
    assert allocations == [34, 34, 33]
    assert sum(allocations) == 101


def test_create_run_approval_and_backhaul(client):
    seed = client.post(
        "/api/v1/demo/seed",
        json={
            "seed": 7,
            "shipment_count": 1,
            "vehicle_count": 1,
            "location_count": 5,
            "unavailable_vehicle_count": 0,
        },
    )
    assert seed.status_code == 200
    shipment = client.post("/api/v1/shipments", json=_shipment_payload())
    assert shipment.status_code == 201, shipment.text
    vehicle = client.post("/api/v1/vehicles", json=_vehicle_payload())
    assert vehicle.status_code == 201, vehicle.text

    run = client.post(
        "/api/v1/optimisation/run",
        json={
            "shipment_scope": "SELECTED",
            "selected_shipment_ids": [shipment.json()["id"]],
            "solver_time_limit_seconds": 1,
            "include_baselines": True,
        },
    )
    assert run.status_code == 201, run.text
    result = run.json()
    assert result["assignments"]
    assert set(result["baselines"]) == {"independent", "greedy_nearest"}
    trip = result["assignments"][0]["trip"]
    assert trip["requires_human_approval"] is True
    assert sum(item["allocated_cost_paise"] for item in result["assignments"][0]["allocations"]) == trip["estimated_total_cost_paise"]

    trip_id = trip["id"]
    assert client.get(f"/api/v1/trips/{trip_id}").status_code == 200
    assert client.get(f"/api/v1/backhaul/candidates/{trip_id}").status_code == 200
    comparison = client.get(f"/api/v1/optimisation/runs/{result['id']}/comparison")
    assert comparison.status_code == 200, comparison.text
    assert {method["method"] for method in comparison.json()["methods"]} == {
        "proposed",
        "independent",
        "greedy_nearest",
    }
    approved = client.post(f"/api/v1/trips/{trip_id}/approve")
    assert approved.status_code == 200, approved.text
    assert approved.json()["trip"]["status"] == "CONFIRMED"
    assert client.post(f"/api/v1/trips/{trip_id}/approve").status_code == 409
    explained = client.post(
        "/api/v1/assistant/message",
        json={"message": f"Explain trip {trip_id}."},
    )
    assert explained.status_code == 200
    assert "human approval required" in explained.json()["reply"].lower()


def test_compatible_shipments_consolidate_and_cancel_replans(client):
    shipment_ids = []
    for pickup_lon, delivery_lon in ((73.50, 73.51), (73.50, 73.52)):
        payload = _shipment_payload()
        payload["pickup_lon"] = pickup_lon
        payload["delivery_lon"] = delivery_lon
        shipment = client.post("/api/v1/shipments", json=payload)
        assert shipment.status_code == 201, shipment.text
        shipment_ids.append(shipment.json()["id"])
    vehicle_ids = []
    for _ in range(2):
        vehicle = client.post("/api/v1/vehicles", json=_vehicle_payload())
        assert vehicle.status_code == 201, vehicle.text
        vehicle_ids.append(vehicle.json()["id"])
    run = client.post(
        "/api/v1/optimisation/run",
        json={
            "shipment_scope": "SELECTED",
            "selected_shipment_ids": shipment_ids,
            "solver_time_limit_seconds": 1,
            "include_baselines": True,
        },
    )
    assert run.status_code == 201, run.text
    assignments = run.json()["assignments"]
    assert len(assignments) == 1
    assert assignments[0]["trip"]["shipment_count"] == 2
    trip_id = assignments[0]["trip"]["id"]
    cancellation = client.post(
        f"/api/v1/trips/{trip_id}/simulate-cancellation",
        json={"reason": "Synthetic test disruption"},
    )
    assert cancellation.status_code == 200, cancellation.text
    recovery = cancellation.json()
    assert recovery["requires_approval"] is True
    assert recovery["alternative_proposals"]
    assert all(
        proposal["vehicle_id"] != recovery["unavailable_vehicle_id"]
        for proposal in recovery["alternative_proposals"]
    )


def test_assistant_mock_clarifies_and_refuses_booking(client):
    response = client.post(
        "/api/v1/assistant/message",
        json={"message": "I have 400 kg of onions ready tomorrow morning and need to send them to the mandi."},
    )
    assert response.status_code == 200
    assert response.json()["needs_clarification"] is True
    assert "pickup_lat" in response.json()["missing_fields"]
    refusal = client.post(
        "/api/v1/assistant/message",
        json={"message": "Please confirm booking of my trip."},
    )
    assert "cannot confirm" in refusal.json()["reply"].lower()
    assert refusal.json()["tool_calls"] == []


def test_distance_matrix_is_deterministic():
    matrix = SyntheticDistanceMatrix()
    assert matrix.estimate((19.5, 73.5), (19.6, 73.6)) == matrix.estimate(
        (19.5, 73.5), (19.6, 73.6)
    )


def test_vehicle_commodity_compatibility_is_enforced(client):
    payload = _shipment_payload()
    payload["commodity"] = "GRAINS"
    shipment = client.post("/api/v1/shipments", json=payload)
    vehicle = client.post("/api/v1/vehicles", json=_vehicle_payload())
    assert shipment.status_code == 201, shipment.text
    assert vehicle.status_code == 201, vehicle.text

    run = client.post(
        "/api/v1/optimisation/run",
        json={
            "shipment_scope": "SELECTED",
            "selected_shipment_ids": [shipment.json()["id"]],
            "solver_time_limit_seconds": 1,
            "include_baselines": False,
        },
    )
    assert run.status_code == 201, run.text
    assert run.json()["assignments"] == []
    assert run.json()["unassigned"][0]["reasons"] == ["commodity_not_supported"]


def test_trip_capacity_uses_peak_simultaneous_load(client):
    now = datetime.now(timezone.utc)
    shipment_ids = []
    for pickup_offset in (1, 8):
        payload = _shipment_payload()
        payload["weight_kg"] = 300
        payload["earliest_pickup_at"] = (now + timedelta(hours=pickup_offset)).isoformat()
        payload["latest_delivery_at"] = (
            now + timedelta(hours=pickup_offset + 4)
        ).isoformat()
        shipment = client.post("/api/v1/shipments", json=payload)
        assert shipment.status_code == 201, shipment.text
        shipment_ids.append(shipment.json()["id"])
    vehicle_payload = _vehicle_payload()
    vehicle_payload["capacity_kg"] = 500
    vehicle = client.post("/api/v1/vehicles", json=vehicle_payload)
    assert vehicle.status_code == 201, vehicle.text

    run = client.post(
        "/api/v1/optimisation/run",
        json={
            "shipment_scope": "SELECTED",
            "selected_shipment_ids": shipment_ids,
            "solver_time_limit_seconds": 1,
            "include_baselines": False,
        },
    )
    assert run.status_code == 201, run.text
    assignments = run.json()["assignments"]
    assert len(assignments) == 1
    assert assignments[0]["trip"]["shipment_count"] == 2
    assert {item["trip"]["vehicle_id"] for item in assignments} == {vehicle.json()["id"]}
    assert assignments[0]["trip"]["total_load_kg"] == 300
    assert assignments[0]["trip"]["capacity_utilisation_pct"] == 60
    assert run.json()["metrics"]["cost_per_kg_paise"] == 42
