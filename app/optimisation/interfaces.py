"""Interfaces for distance estimation and planning."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Protocol, Sequence


@dataclass(frozen=True)
class DistanceEstimate:
    distance_km: float
    duration_minutes: float
    source: str = "SYNTHETIC"


class DistanceMatrix(Protocol):
    source: str

    def estimate(self, origin: tuple[float, float], destination: tuple[float, float]) -> DistanceEstimate:
        ...

    def build(self, points: Sequence[tuple[float, float]]) -> list[list[DistanceEstimate]]:
        ...
