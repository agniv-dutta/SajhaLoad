"""Money helpers.

All persisted money is integer paise. INR strings are only for display
and API ergonomics. No floating-point money arithmetic.
"""

from __future__ import annotations

from decimal import ROUND_HALF_UP, Decimal, InvalidOperation
from typing import Dict, List, Sequence, Tuple


def inr_to_paise(value: str | float | int | Decimal) -> int:
    """Convert a decimal INR amount to integer paise (rounded half-up)."""
    try:
        dec = Decimal(str(value))
    except (InvalidOperation, ValueError) as exc:
        raise ValueError(f"invalid money value: {value!r}") from exc
    if dec < 0:
        raise ValueError("money value cannot be negative")
    return int((dec * 100).quantize(Decimal("1"), rounding=ROUND_HALF_UP))


def paise_to_inr_str(paise: int) -> str:
    """Format integer paise as a decimal INR string, e.g. 12345 -> '123.45'."""
    sign = "-" if paise < 0 else ""
    paise = abs(int(paise))
    return f"{sign}{paise // 100}.{paise % 100:02d}"


def allocate_proportional_paise(
    total_paise: int,
    weights: Sequence[float],
) -> List[int]:
    """Split `total_paise` across `weights` proportionally.

    Uses integer arithmetic with a deterministic largest-remainder
    distribution so the parts always sum exactly to `total_paise`.

    - Zero/negative weights receive 0.
    - If all weights are zero (or empty), the remainder goes to the
      first item so the total still reconciles.
    """
    if total_paise < 0:
        raise ValueError("total_paise cannot be negative")
    if not weights:
        if total_paise != 0:
            raise ValueError("cannot allocate a non-zero total across zero items")
        return []

    nonneg = [max(0.0, float(w)) for w in weights]
    weight_sum = sum(nonneg)

    if weight_sum <= 0:
        parts = [0] * len(weights)
        parts[0] = total_paise
        return parts

    exact: List[Tuple[float, int]] = []
    for idx, w in enumerate(nonneg):
        share = total_paise * (w / weight_sum)
        exact.append((share, idx))

    floors = [int(s) // 1 for s, _ in exact]  # floor for non-negative
    remainder = total_paise - sum(floors)

    # Deterministic distribution: sort by fractional part desc, then index asc.
    order = sorted(
        range(len(exact)),
        key=lambda i: (-(exact[i][0] - floors[i]), i),
    )
    for i in range(remainder):
        floors[order[i % len(order)]] += 1

    assert sum(floors) == total_paise
    return floors


def compute_trip_costs(
    *,
    fixed_trip_cost_paise: int,
    cost_per_km_paise: int,
    distance_km: float,
    handling_surcharge_paise: int = 0,
) -> Tuple[int, int, int, int]:
    """Return (base_paise, distance_paise, surcharge_paise, total_paise)."""
    distance_cost = int(
        (Decimal(cost_per_km_paise) * Decimal(str(distance_km))).quantize(
            Decimal("1"), rounding=ROUND_HALF_UP
        )
    )
    total = fixed_trip_cost_paise + distance_cost + handling_surcharge_paise
    if total < 0:
        raise ValueError("computed trip cost cannot be negative")
    return fixed_trip_cost_paise, distance_cost, handling_surcharge_paise, total


def apply_weights(paise: int, weights: Dict[str, float]) -> int:
    """Deterministically apply objective weights to an integer paise amount."""
    factor = sum(max(0.0, float(v)) for v in weights.values()) or 1.0
    return int((Decimal(paise) * Decimal(str(factor))).quantize(Decimal("1"), rounding=ROUND_HALF_UP))
