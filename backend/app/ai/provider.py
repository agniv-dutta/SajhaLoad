"""Language-model provider contract."""

from __future__ import annotations

from typing import Any, Protocol


class AssistantProvider(Protocol):
    name: str
    model: str | None

    def analyze(
        self, message: str, language: str, facts: dict[str, Any] | None = None
    ) -> dict[str, Any]:
        ...

    def status(self) -> dict[str, Any]:
        ...
