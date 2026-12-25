"""
Portfolio Cache

Thread-safe, versioned in-process cache storing the serialized
PortfolioResponse JSON payload and its strong SHA-256 ETag, along
with RFC 9110 If-None-Match parsing helpers.
"""

from collections.abc import Sequence
from dataclasses import dataclass
import hashlib
import threading

PORTFOLIO_CACHE_CONTROL = "public, max-age=0, must-revalidate"


@dataclass(frozen=True, slots=True)
class PortfolioCacheEntry:
    """
    Immutable cached representation of the serialized portfolio response.
    """

    body: bytes
    etag: str


def compute_strong_etag(payload: bytes) -> str:
    """
    Compute a strong quoted SHA-256 ETag for the exact response bytes.
    """

    digest = hashlib.sha256(payload).hexdigest()
    return f'"{digest}"'


def _split_if_none_match_tags(header_value: str) -> list[str]:
    """
    Split a comma-separated If-None-Match header value into individual
    trimmed entity-tag tokens without splitting commas inside double quotes.
    """

    tokens: list[str] = []
    current: list[str] = []
    in_quotes = False

    for char in header_value:
        if char == '"':
            in_quotes = not in_quotes
            current.append(char)
        elif char == "," and not in_quotes:
            token = "".join(current).strip()
            if token:
                tokens.append(token)
            current = []
        else:
            current.append(char)

    trailing = "".join(current).strip()
    if trailing:
        tokens.append(trailing)

    return tokens


def if_none_match_matches(
    header_values: Sequence[str] | str | None,
    current_etag: str,
) -> bool:
    """
    Evaluate an HTTP If-None-Match header against ``current_etag`` per
    RFC 9110 Sections 13.1.2 and 8.8.3.2 (weak comparison).

    Supports ``*``, comma-separated entity-tags, multiple header values,
    and weak ``W/`` entity-tags.
    """

    if not header_values:
        return False

    values = (
        [header_values]
        if isinstance(header_values, str)
        else list(header_values)
    )

    normalized_current = (
        current_etag[2:]
        if current_etag.startswith("W/")
        else current_etag
    )

    for raw_value in values:
        for token in _split_if_none_match_tags(raw_value):
            if token == "*":
                return True

            candidate = token[2:] if token.startswith("W/") else token
            if candidate == normalized_current:
                return True

    return False


class PortfolioCache:
    """
    Thread-safe, versioned in-process cache for GET /portfolio.

    The internal lock is held strictly during fast in-memory reads and
    writes—never across database queries. A monotonic version counter
    prevents an in-flight read that raced with a concurrent invalidation
    from repopulating the cache with stale data.
    """

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._entry: PortfolioCacheEntry | None = None
        self._version: int = 0

    def get_snapshot(self) -> tuple[PortfolioCacheEntry | None, int]:
        """
        Return the current cached entry (or None) and cache version.
        """

        with self._lock:
            return self._entry, self._version

    def get(self) -> PortfolioCacheEntry | None:
        """
        Return the current cached entry or None on a cache miss.
        """

        with self._lock:
            return self._entry

    def set(
        self,
        body: bytes,
        expected_version: int | None = None,
    ) -> PortfolioCacheEntry:
        """
        Build a PortfolioCacheEntry for ``body`` and store it if the
        cache version has not advanced since ``expected_version``.
        """

        entry = PortfolioCacheEntry(
            body=body,
            etag=compute_strong_etag(body),
        )

        with self._lock:
            if expected_version is None or self._version == expected_version:
                self._entry = entry

        return entry

    def invalidate(self) -> None:
        """
        Invalidate the cached entry and advance the cache version.
        """

        with self._lock:
            self._version += 1
            self._entry = None

    def reset(self) -> None:
        """
        Reset the cache between tests.
        """

        self.invalidate()


portfolio_cache = PortfolioCache()
