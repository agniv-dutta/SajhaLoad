"""Identifier and reference-code helpers."""

from __future__ import annotations

import re
import uuid
from typing import Optional


def new_uuid() -> str:
    return str(uuid.uuid4())


def _next_code(existing: Optional[str], prefix: str, width: int) -> str:
    if existing is None:
        return f"{prefix}-{1:0{width}d}"
    match = re.search(r"(\d+)$", existing)
    number = int(match.group(1)) + 1 if match else 1
    return f"{prefix}-{number:0{width}d}"


def next_reference_code(existing_codes: list[str], prefix: str, width: int = 4) -> str:
    """Given existing codes like SH-0001, return the next free code.

    Deterministic and race-safe enough for the single-process demo; the
    caller should still handle unique-constraint conflicts.
    """
    max_number = 0
    pattern = re.compile(rf"^{re.escape(prefix)}-(\d+)$")
    for code in existing_codes:
        match = pattern.match(code)
        if match:
            max_number = max(max_number, int(match.group(1)))
    return f"{prefix}-{max_number + 1:0{width}d}"


def sanitize_text(value: str, max_length: int = 200) -> str:
    """Collapse whitespace and cap length - used for log-safe summaries."""
    return " ".join(value.split())[:max_length]
