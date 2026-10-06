"""Common validators for reuse across modules."""

import re
from typing import Optional

from app.core.constants import ALL_ALLOWED_TYPES, BLOCKED_EXTENSIONS
from app.core.exceptions import InvalidFileError, ValidationError


def validate_phone(phone: Optional[str]) -> Optional[str]:
    """Validate and normalize a phone number."""
    if not phone:
        return None
    cleaned = re.sub(r"[\s\-\(\)]", "", phone)
    if not re.match(r"^\+?[1-9]\d{6,14}$", cleaned):
        raise ValidationError(message=f"Invalid phone number: {phone}")
    return cleaned


def validate_email(email: str) -> str:
    """Basic email format validation."""
    if not re.match(r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$", email):
        raise ValidationError(message=f"Invalid email: {email}")
    return email.lower().strip()


def validate_gst(gst: Optional[str]) -> Optional[str]:
    """Validate GST number format (India)."""
    if not gst:
        return None
    gst = gst.upper().strip()
    if not re.match(r"^\d{2}[A-Z]{5}\d{4}[A-Z]{1}[A-Z\d]{1}[Z]{1}[A-Z\d]{1}$", gst):
        raise ValidationError(message=f"Invalid GST number: {gst}")
    return gst


def validate_file_upload(
    filename: str,
    content_type: str,
    file_size: int,
    max_size_bytes: int,
) -> None:
    """
    Validate a file upload:
    - Check MIME type against whitelist
    - Check extension against blocklist
    - Check file size against limit
    """
    # Check extension blocklist
    ext = "." + filename.rsplit(".", 1)[-1].lower() if "." in filename else ""
    if ext in BLOCKED_EXTENSIONS:
        raise InvalidFileError(
            message=f"File type '{ext}' is not allowed",
            details={"filename": filename, "extension": ext},
        )

    # Check MIME type whitelist
    if content_type not in ALL_ALLOWED_TYPES:
        raise InvalidFileError(
            message=f"File type '{content_type}' is not allowed",
            details={"filename": filename, "content_type": content_type},
        )

    # Check file size
    if file_size > max_size_bytes:
        max_mb = max_size_bytes / (1024 * 1024)
        raise InvalidFileError(
            message=f"File size exceeds maximum of {max_mb:.0f} MB",
            details={"filename": filename, "size": file_size, "max_size": max_size_bytes},
        )


def validate_positive_quantity(value: float, field_name: str = "quantity") -> float:
    """Ensure a quantity is positive."""
    if value <= 0:
        raise ValidationError(message=f"{field_name} must be greater than zero")
    return value
