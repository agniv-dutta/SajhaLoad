"""Domain enumerations."""

from __future__ import annotations

import enum


class RequesterType(str, enum.Enum):
    FARMER = "FARMER"
    SMALL_BUSINESS = "SMALL_BUSINESS"
    FPO = "FPO"


class Commodity(str, enum.Enum):
    ONIONS = "ONIONS"
    TOMATOES = "TOMATOES"
    POTATOES = "POTATOES"
    GRAINS = "GRAINS"
    SPICES = "SPICES"


class HandlingType(str, enum.Enum):
    STANDARD = "STANDARD"
    FRAGILE = "FRAGILE"
    PERISHABLE = "PERISHABLE"
    TEMPERATURE_CONTROLLED = "TEMPERATURE_CONTROLLED"


class ShipmentStatus(str, enum.Enum):
    DRAFT = "DRAFT"
    AVAILABLE = "AVAILABLE"
    PROPOSED = "PROPOSED"
    ASSIGNED = "ASSIGNED"
    IN_TRANSIT = "IN_TRANSIT"
    DELIVERED = "DELIVERED"
    CANCELLED = "CANCELLED"
    UNASSIGNED = "UNASSIGNED"


class VehicleType(str, enum.Enum):
    MINI_TRUCK = "MINI_TRUCK"
    PICKUP = "PICKUP"
    TEMPO = "TEMPO"
    TRACTOR_TROLLEY = "TRACTOR_TROLLEY"


class VehicleStatus(str, enum.Enum):
    AVAILABLE = "AVAILABLE"
    ASSIGNED = "ASSIGNED"
    UNAVAILABLE = "UNAVAILABLE"
    IN_TRANSIT = "IN_TRANSIT"


class TripStatus(str, enum.Enum):
    PROPOSED = "PROPOSED"
    AWAITING_APPROVAL = "AWAITING_APPROVAL"
    CONFIRMED = "CONFIRMED"
    CANCELLED = "CANCELLED"
    COMPLETED = "COMPLETED"
    REQUIRES_REASSIGNMENT = "REQUIRES_REASSIGNMENT"


class OptimisationRunStatus(str, enum.Enum):
    RUNNING = "RUNNING"
    COMPLETED = "COMPLETED"
    FAILED = "FAILED"


class DistanceSource(str, enum.Enum):
    SYNTHETIC = "SYNTHETIC"
    OSRM = "OSRM"


class AllocationMethod(str, enum.Enum):
    PROPORTIONAL_BY_WEIGHT = "PROPORTIONAL_BY_WEIGHT"


class ToolExecutionStatus(str, enum.Enum):
    SUCCEEDED = "SUCCEEDED"
    FAILED = "FAILED"
    REJECTED = "REJECTED"


# --- allowed state transitions (explicit, validated in services) ---

SHIPMENT_STATUS_TRANSITIONS: dict[ShipmentStatus, set[ShipmentStatus]] = {
    ShipmentStatus.DRAFT: {ShipmentStatus.AVAILABLE, ShipmentStatus.CANCELLED},
    ShipmentStatus.AVAILABLE: {
        ShipmentStatus.PROPOSED,
        ShipmentStatus.ASSIGNED,
        ShipmentStatus.UNASSIGNED,
        ShipmentStatus.CANCELLED,
        ShipmentStatus.DRAFT,
    },
    ShipmentStatus.UNASSIGNED: {
        ShipmentStatus.AVAILABLE,
        ShipmentStatus.PROPOSED,
        ShipmentStatus.CANCELLED,
    },
    ShipmentStatus.PROPOSED: {
        ShipmentStatus.ASSIGNED,
        ShipmentStatus.AVAILABLE,
        ShipmentStatus.UNASSIGNED,
        ShipmentStatus.CANCELLED,
    },
    ShipmentStatus.ASSIGNED: {
        ShipmentStatus.IN_TRANSIT,
        ShipmentStatus.AVAILABLE,
        ShipmentStatus.UNASSIGNED,
        ShipmentStatus.CANCELLED,
    },
    ShipmentStatus.IN_TRANSIT: {ShipmentStatus.DELIVERED, ShipmentStatus.ASSIGNED},
    ShipmentStatus.DELIVERED: set(),
    ShipmentStatus.CANCELLED: {ShipmentStatus.DRAFT},
}

VEHICLE_STATUS_TRANSITIONS: dict[VehicleStatus, set[VehicleStatus]] = {
    VehicleStatus.AVAILABLE: {
        VehicleStatus.ASSIGNED,
        VehicleStatus.UNAVAILABLE,
        VehicleStatus.IN_TRANSIT,
    },
    VehicleStatus.ASSIGNED: {
        VehicleStatus.AVAILABLE,
        VehicleStatus.UNAVAILABLE,
        VehicleStatus.IN_TRANSIT,
    },
    VehicleStatus.IN_TRANSIT: {
        VehicleStatus.AVAILABLE,
        VehicleStatus.ASSIGNED,
        VehicleStatus.UNAVAILABLE,
    },
    VehicleStatus.UNAVAILABLE: {VehicleStatus.AVAILABLE},
}

TRIP_STATUS_TRANSITIONS: dict[TripStatus, set[TripStatus]] = {
    TripStatus.PROPOSED: {TripStatus.AWAITING_APPROVAL, TripStatus.CONFIRMED, TripStatus.CANCELLED},
    TripStatus.AWAITING_APPROVAL: {TripStatus.CONFIRMED, TripStatus.CANCELLED},
    TripStatus.CONFIRMED: {TripStatus.COMPLETED, TripStatus.CANCELLED, TripStatus.REQUIRES_REASSIGNMENT},
    TripStatus.CANCELLED: set(),
    TripStatus.COMPLETED: set(),
    TripStatus.REQUIRES_REASSIGNMENT: {TripStatus.CANCELLED},
}
