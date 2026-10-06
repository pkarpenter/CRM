"""Common utility functions."""

import re
import unicodedata
from datetime import datetime, timezone
from typing import Optional


def utcnow() -> datetime:
    """Return current UTC datetime."""
    return datetime.now(timezone.utc)


def sanitize_filename(filename: str) -> str:
    """
    Sanitize a filename for safe storage.
    Removes path separators, null bytes, and normalizes unicode.
    """
    # Normalize unicode
    filename = unicodedata.normalize("NFKD", filename)
    # Remove path separators
    filename = filename.replace("/", "_").replace("\\", "_")
    # Remove null bytes
    filename = filename.replace("\x00", "")
    # Remove leading dots (hidden files)
    filename = filename.lstrip(".")
    # Keep only safe characters
    filename = re.sub(r"[^\w\s\-.]", "", filename)
    # Collapse whitespace
    filename = re.sub(r"\s+", "_", filename)
    # Limit length
    if len(filename) > 200:
        name, ext = filename.rsplit(".", 1) if "." in filename else (filename, "")
        filename = f"{name[:195]}.{ext}" if ext else name[:200]
    return filename or "unnamed"


def generate_order_number(prefix: str, sequence: int) -> str:
    """Generate a formatted order number. Example: SO-1025"""
    return f"{prefix}-{sequence}"


def calculate_delay_days(
    target_date: Optional[datetime],
    completion_date: Optional[datetime] = None,
) -> int:
    """
    Calculate delay in days.
    Positive = overdue, Negative = ahead of schedule, Zero = on time.
    """
    if not target_date:
        return 0
    reference = completion_date or utcnow()
    delta = (reference - target_date).days
    return max(0, delta)


def calculate_actual_days(
    started_at: Optional[datetime],
    completed_at: Optional[datetime],
    hold_days: float = 0,
) -> float:
    """Calculate actual working days (excluding hold time)."""
    if not started_at:
        return 0
    end = completed_at or utcnow()
    total = (end - started_at).total_seconds() / 86400  # Convert to days
    return max(0, total - hold_days)


def traffic_light_status(
    status: str,
    target_date: Optional[datetime],
    completed_at: Optional[datetime] = None,
    is_on_hold: bool = False,
) -> str:
    """
    Calculate traffic light color based on status and dates.

    GREEN  — completed or on time
    YELLOW — due within 1 day
    RED    — overdue
    WHITE  — not started
    BLUE   — on hold
    """
    from app.core.constants import TaskStatus, TrafficLight

    if is_on_hold or status == TaskStatus.ON_HOLD:
        return TrafficLight.BLUE

    if status == TaskStatus.COMPLETED:
        return TrafficLight.GREEN

    if status == TaskStatus.NOT_STARTED:
        return TrafficLight.WHITE

    if not target_date:
        return TrafficLight.WHITE

    now = utcnow()
    if now > target_date:
        return TrafficLight.RED

    remaining = (target_date - now).total_seconds() / 86400
    if remaining <= 1:
        return TrafficLight.YELLOW

    return TrafficLight.GREEN
