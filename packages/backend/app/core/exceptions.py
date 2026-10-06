"""
CRM Platform — Custom Exception Hierarchy

All business exceptions inherit from AppException.
Each exception maps to an HTTP status code and error code for API responses.
"""

from typing import Any, Optional


class AppException(Exception):
    """Base exception for all application errors."""

    status_code: int = 500
    error_code: str = "INTERNAL_ERROR"
    message: str = "An unexpected error occurred"

    def __init__(
        self,
        message: Optional[str] = None,
        details: Optional[dict[str, Any]] = None,
    ) -> None:
        self.message = message or self.__class__.message
        self.details = details or {}
        super().__init__(self.message)


class NotFoundError(AppException):
    """Resource not found."""
    status_code = 404
    error_code = "NOT_FOUND"
    message = "Resource not found"


class ValidationError(AppException):
    """Validation failed."""
    status_code = 422
    error_code = "VALIDATION_ERROR"
    message = "Validation failed"


class AuthenticationError(AppException):
    """Authentication failed."""
    status_code = 401
    error_code = "AUTHENTICATION_ERROR"
    message = "Authentication failed"


class PermissionDeniedError(AppException):
    """Permission denied."""
    status_code = 403
    error_code = "PERMISSION_DENIED"
    message = "You do not have permission to perform this action"


class ConflictError(AppException):
    """Resource conflict (e.g., duplicate)."""
    status_code = 409
    error_code = "CONFLICT"
    message = "Resource conflict"


class WorkflowTransitionError(AppException):
    """Invalid workflow state transition."""
    status_code = 400
    error_code = "WORKFLOW_TRANSITION_ERROR"
    message = "Invalid workflow transition"


class InsufficientStockError(AppException):
    """Insufficient stock for the requested operation."""
    status_code = 400
    error_code = "INSUFFICIENT_STOCK"
    message = "Insufficient stock"


class InvalidFileError(AppException):
    """Invalid file upload."""
    status_code = 400
    error_code = "INVALID_FILE"
    message = "Invalid file"


class RateLimitError(AppException):
    """Rate limit exceeded."""
    status_code = 429
    error_code = "RATE_LIMIT_EXCEEDED"
    message = "Too many requests. Please try again later."


class ExternalServiceError(AppException):
    """External service failure."""
    status_code = 502
    error_code = "EXTERNAL_SERVICE_ERROR"
    message = "External service unavailable"
