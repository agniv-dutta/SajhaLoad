"""Central application exceptions and error envelope helpers."""

from __future__ import annotations

from typing import Any, Optional


class AppError(Exception):
    """Base class for all application errors.

    The FastAPI exception handler converts this into a stable error
    envelope: {"error": {"code": ..., "message": ..., "details": ...}}
    """

    status_code: int = 400
    code: str = "application_error"

    def __init__(
        self,
        message: str,
        *,
        code: Optional[str] = None,
        status_code: Optional[int] = None,
        details: Any = None,
    ) -> None:
        super().__init__(message)
        self.message = message
        if code is not None:
            self.code = code
        if status_code is not None:
            self.status_code = status_code
        self.details = details


class NotFoundError(AppError):
    status_code = 404
    code = "not_found"


class ConflictError(AppError):
    status_code = 409
    code = "conflict"


class ValidationAppError(AppError):
    status_code = 422
    code = "validation_error"


class ForbiddenError(AppError):
    status_code = 403
    code = "forbidden"


class DependencyUnavailableError(AppError):
    status_code = 503
    code = "dependency_unavailable"
