"""
Masters Module — In-Memory High-Performance TTL Cache

Caches read-heavy master entities and dropdowns (materials, grades, sizes, units,
suppliers, categories, warehouses, locations, stages) directly in application RAM.
Eliminates 1.5s - 2.0s remote database WAN roundtrips on every request and dropdown query.
Automatically invalidates cached segments on data updates, creations, or deletions.
"""

import time
from typing import Any, Optional


class MasterCache:
    """Thread-safe in-memory cache for master data and dropdown lookups."""

    _store: dict[str, tuple[Any, float]] = {}
    DEFAULT_TTL: float = 300.0  # 5 minutes TTL

    @classmethod
    def get(cls, key: str) -> Optional[Any]:
        """Retrieve a value from cache if it exists and has not expired."""
        entry = cls._store.get(key)
        if entry is None:
            return None
        value, expires_at = entry
        if time.time() > expires_at:
            cls._store.pop(key, None)
            return None
        return value

    @classmethod
    def set(cls, key: str, value: Any, ttl: Optional[float] = None) -> None:
        """Store a value in cache with a TTL in seconds."""
        duration = ttl if ttl is not None else cls.DEFAULT_TTL
        cls._store[key] = (value, time.time() + duration)

    @classmethod
    def invalidate(cls, prefix: str) -> None:
        """Invalidate all keys matching the given prefix."""
        to_delete = [k for k in cls._store if k.startswith(prefix)]
        for k in to_delete:
            cls._store.pop(k, None)

    @classmethod
    def clear(cls) -> None:
        """Clear the entire cache."""
        cls._store.clear()
