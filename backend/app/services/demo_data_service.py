"""Deterministic synthetic-data generation and demo endpoints' operations."""

from __future__ import annotations

import random
from datetime import datetime, timedelta, timezone

from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.exceptions import ForbiddenError
from app.models import (
    DemoLocation,
    DemoSeedRecord,
    OptimisationRun,
    Shipment,
    ShipmentCostAllocation,
    ShipmentStatus,
    Trip,
    TripShipment,
    Vehicle,
    VehicleStatus,
)
from app.schemas.demo import DemoSummary, SeedRequest, SeedResponse
from app.utils.ids import next_reference_code
from app.utils.money import inr_to_paise

REGION_LABEL = "Fictional Nashik demonstration region, Maharashtra, India"
SYNTHETIC_NOTICE = (
    "All records are SYNTHETIC demo data generated from a fixed random seed. "
    "They do not represent real farmers, transporters, markets or prices."
)
COMMODITIES = ["ONIONS", "TOMATOES", "POTATOES", "GRAINS", "SPICES"]
HANDLING = ["STANDARD", "FRAGILE", "PERISHABLE", "TEMPERATURE_CONTROLLED"]
LOCATION_NAMES = [
    "Demo Village", "Sample Hamlet", "Fictional Mandi", "Test Market", "Demo Junction",
    "Sample Farm", "Prototype Depot", "Mocktown", "Example Nagar", "Trial Crossing",
]


class DemoDataService:
    def __init__(self, db: Session) -> None:
        self.db = db

    def seed(self, request: SeedRequest) -> SeedResponse:
        settings = get_settings()
        if request.reset:
            if not settings.is_demo_environment or not settings.allow_destructive_seed:
                raise ForbiddenError(
                    "Destructive reset requires a development/demo/test environment "
                    "and ALLOW_DESTRUCTIVE_SEED=true"
                )
            self._clear_synthetic_data()

        rng = random.Random(request.seed)
        locations = self._make_locations(rng, request.location_count)
        location_offset = int(self.db.scalar(select(func.count()).select_from(DemoLocation)) or 0)
        now = datetime.now(timezone.utc).replace(second=0, microsecond=0)
        location_rows = [
            DemoLocation(
                name=f"{LOCATION_NAMES[index % len(LOCATION_NAMES)]} {location_offset + index + 1:04d}",
                latitude=lat,
                longitude=lon,
                region_label=REGION_LABEL,
                is_synthetic=True,
            )
            for index, (lat, lon) in enumerate(locations)
        ]
        existing_shipment_codes = self.db.scalars(select(Shipment.reference_code)).all()
        existing_vehicle_codes = self.db.scalars(select(Vehicle.vehicle_code)).all()
        shipment_start = max(
            (int(code.rsplit("-", 1)[-1]) for code in existing_shipment_codes if code.startswith("SH-")),
            default=0,
        )
        vehicle_start = max(
            (int(code.rsplit("-", 1)[-1]) for code in existing_vehicle_codes if code.startswith("VH-")),
            default=0,
        )
        vehicles = []
        for index in range(request.vehicle_count):
            capacity = rng.choice([650, 800, 1000, 1200, 1600, 2000])
            base_lat, base_lon = locations[rng.randrange(len(locations))]
            unavailable = index < request.unavailable_vehicle_count
            vehicles.append(
                Vehicle(
                    vehicle_code=f"VH-{vehicle_start + index + 1:03d}",
                    operator_name=f"Fictional Operator {index + 1:03d}",
                    vehicle_type=rng.choice(["MINI_TRUCK", "PICKUP", "TEMPO", "TRACTOR_TROLLEY"]),
                    capacity_kg=capacity,
                    cost_per_km_paise=inr_to_paise(rng.choice(["18.50", "22.00", "26.75", "31.00"])),
                    fixed_trip_cost_paise=inr_to_paise(rng.choice(["180.00", "250.00", "325.00"])),
                    current_lat=base_lat,
                    current_lon=base_lon,
                    available_from=now,
                    available_until=now + timedelta(days=2),
                    max_route_km=rng.choice([120, 180, 240, 320]),
                    supported_handling_types='["STANDARD","FRAGILE","PERISHABLE"]'
                    if index % 4 else '["STANDARD","FRAGILE","PERISHABLE","TEMPERATURE_CONTROLLED"]',
                    status=VehicleStatus.UNAVAILABLE.value if unavailable else VehicleStatus.AVAILABLE.value,
                    is_synthetic=True,
                )
            )
        shipment_codes = [f"SH-{shipment_start + index + 1:04d}" for index in range(request.shipment_count)]
        shipments = []
        for index in range(request.shipment_count):
            pickup = rng.randrange(len(locations))
            if index % 5 == 0:
                delivery = (pickup + rng.choice([1, 2, 3])) % len(locations)
            else:
                delivery = rng.randrange(len(locations))
                if delivery == pickup:
                    delivery = (delivery + 1) % len(locations)
            pickup_lat, pickup_lon = locations[pickup]
            delivery_lat, delivery_lon = locations[delivery]
            pickup_at = now + timedelta(hours=rng.randint(1, 40))
            earliest = pickup_at.replace(minute=0)
            deadline = earliest + timedelta(hours=rng.randint(6, 48))
            weight = float(rng.randint(80, 650))
            if index % 37 == 0:
                weight = float(rng.randint(700, 1500))
            shipments.append(
                Shipment(
                    reference_code=shipment_codes[index],
                    requester_name=f"Fictional Requester {index + 1:04d}",
                    requester_type=rng.choice(["FARMER", "SMALL_BUSINESS", "FPO"]),
                    commodity=COMMODITIES[index % len(COMMODITIES)],
                    weight_kg=weight,
                    pickup_name=f"{LOCATION_NAMES[pickup % len(LOCATION_NAMES)]} {pickup + 1:02d}",
                    pickup_lat=pickup_lat,
                    pickup_lon=pickup_lon,
                    delivery_name=f"{LOCATION_NAMES[delivery % len(LOCATION_NAMES)]} {delivery + 1:02d}",
                    delivery_lat=delivery_lat,
                    delivery_lon=delivery_lon,
                    earliest_pickup_at=earliest,
                    latest_delivery_at=deadline,
                    handling_type=HANDLING[(index // 3) % len(HANDLING)],
                    max_detour_km=float(rng.choice([8, 12, 20, 35])),
                    status=ShipmentStatus.AVAILABLE.value,
                    is_synthetic=True,
                    notes="Synthetic demonstration request; not a real customer record.",
                )
            )
        try:
            self.db.add_all(location_rows + vehicles + shipments)
            self.db.commit()
        except Exception:
            self.db.rollback()
            raise
        counts = {
            "locations": len(location_rows),
            "shipments": len(shipments),
            "vehicles": len(vehicles),
            "unavailable_vehicles": min(request.unavailable_vehicle_count, len(vehicles)),
        }
        metadata = self.db.get(DemoSeedRecord, "latest")
        if metadata is None:
            metadata = DemoSeedRecord(
                id="latest",
                seed=request.seed,
                region_label=REGION_LABEL,
                counts=counts,
                created_at=now,
            )
            self.db.add(metadata)
        else:
            metadata.seed = request.seed
            metadata.region_label = REGION_LABEL
            metadata.counts = counts
            metadata.created_at = now
        self.db.commit()
        return SeedResponse(
            seeded=True,
            seed=request.seed,
            region_label=REGION_LABEL,
            counts=counts,
            message="Synthetic demonstration data generated successfully.",
        )

    def summary(self) -> DemoSummary:
        def count(model, *conditions) -> int:
            return int(self.db.scalar(select(func.count()).select_from(model).where(*conditions)) or 0)

        metadata = self.db.get(DemoSeedRecord, "latest")
        return DemoSummary(
            shipments=count(Shipment, Shipment.is_synthetic.is_(True)),
            vehicles=count(Vehicle, Vehicle.is_synthetic.is_(True)),
            trips=count(Trip, Trip.is_synthetic.is_(True)),
            optimisation_runs=count(OptimisationRun, OptimisationRun.is_synthetic.is_(True)),
            available_shipments=count(
                Shipment,
                Shipment.is_synthetic.is_(True),
                Shipment.status == ShipmentStatus.AVAILABLE.value,
            ),
            available_vehicles=count(
                Vehicle,
                Vehicle.is_synthetic.is_(True),
                Vehicle.status == VehicleStatus.AVAILABLE.value,
            ),
            seed=metadata.seed if metadata else None,
            region_label=metadata.region_label if metadata else REGION_LABEL,
        )

    def _clear_synthetic_data(self) -> None:
        synthetic_trip_ids = select(Trip.id).where(Trip.is_synthetic.is_(True))
        synthetic_run_ids = select(OptimisationRun.id).where(OptimisationRun.is_synthetic.is_(True))
        self.db.execute(delete(ShipmentCostAllocation).where(ShipmentCostAllocation.trip_id.in_(synthetic_trip_ids)))
        self.db.execute(delete(TripShipment).where(TripShipment.trip_id.in_(synthetic_trip_ids)))
        self.db.execute(delete(Trip).where(Trip.is_synthetic.is_(True)))
        self.db.execute(delete(OptimisationRun).where(OptimisationRun.is_synthetic.is_(True)))
        self.db.execute(delete(Shipment).where(Shipment.is_synthetic.is_(True)))
        self.db.execute(delete(Vehicle).where(Vehicle.is_synthetic.is_(True)))
        self.db.execute(delete(DemoLocation).where(DemoLocation.is_synthetic.is_(True)))
        self.db.commit()

    @staticmethod
    def _make_locations(rng: random.Random, count: int) -> list[tuple[float, float]]:
        return [
            (round(rng.uniform(19.2, 20.8), 5), round(rng.uniform(73.1, 75.4), 5))
            for _ in range(count)
        ]
