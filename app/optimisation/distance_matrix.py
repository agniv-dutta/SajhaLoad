"""Offline-friendly synthetic distance matrix."""

from __future__ import annotations

import math
from functools import lru_cache
from typing import Sequence

from app.optimisation.interfaces import DistanceEstimate

AVERAGE_SPEED_KMH = 35.0
ROAD_DISTANCE_FACTOR = 1.25


def haversine_km(origin: tuple[float, float], destination: tuple[float, float]) -> float:
    lat1, lon1 = map(math.radians, origin)
    lat2, lon2 = map(math.radians, destination)
    delta_lat = lat2 - lat1
    delta_lon = lon2 - lon1
    value = math.sin(delta_lat / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin(delta_lon / 2) ** 2
    return 6371.0 * 2 * math.asin(math.sqrt(min(1.0, value)))


class SyntheticDistanceMatrix:
    """Deterministic road-distance estimate for local demos; not an actual route."""

    source = "SYNTHETIC"

    @lru_cache(maxsize=100_000)
    def _cached(self, origin: tuple[float, float], destination: tuple[float, float]) -> DistanceEstimate:
        distance = haversine_km(origin, destination) * ROAD_DISTANCE_FACTOR
        minutes = distance / AVERAGE_SPEED_KMH * 60.0
        return DistanceEstimate(distance_km=distance, duration_minutes=minutes, source=self.source)

    def estimate(
        self, origin: tuple[float, float], destination: tuple[float, float]
    ) -> DistanceEstimate:
        normalized_origin = (round(origin[0], 6), round(origin[1], 6))
        normalized_destination = (round(destination[0], 6), round(destination[1], 6))
        return self._cached(normalized_origin, normalized_destination)

    def build(
        self, points: Sequence[tuple[float, float]]
    ) -> list[list[DistanceEstimate]]:
        return [
            [self.estimate(origin, destination) for destination in points]
            for origin in points
        ]
