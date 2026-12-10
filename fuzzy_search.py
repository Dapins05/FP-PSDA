"""
fuzzy_search.py
Accent-folded + simple Levenshtein fuzzy string matching for ParisStay search.
Handles French diacritics (é, è, ê, à, ç, ô, î, etc.) and minor typing typos.
"""

import re
import unicodedata
from typing import Any, Optional

__all__ = [
    "normalize_text",
    "levenshtein_distance",
    "build_search_index",
    "fuzzy_filter",
]

_NON_ALNUM_RE = re.compile(r"[^a-z0-9]+")


def normalize_text(text: Any) -> str:
    """Fold Unicode accents (é -> e, à -> a, ç -> c) and lowercase text."""
    if not isinstance(text, str) or not text:
        return ""
    decomposed = unicodedata.normalize("NFD", text)
    ascii_folded = "".join(
        ch for ch in decomposed if unicodedata.category(ch) != "Mn"
    )
    cleaned = _NON_ALNUM_RE.sub(" ", ascii_folded.casefold())
    return " ".join(cleaned.split())


def levenshtein_distance(a: str, b: str, max_dist: int = 2) -> int:
    """Compute bounded Levenshtein edit distance with early exit past max_dist."""
    if a == b:
        return 0
    la, lb = len(a), len(b)
    if abs(la - lb) > max_dist:
        return max_dist + 1
    if la == 0:
        return lb
    if lb == 0:
        return la

    if la > lb:
        a, b = b, a
        la, lb = lb, la

    prev_row = list(range(la + 1))
    for i, ch_b in enumerate(b, start=1):
        curr_row = [i] + [0] * la
        row_min = i
        for j, ch_a in enumerate(a, start=1):
            cost = 0 if ch_a == ch_b else 1
            val = min(
                prev_row[j] + 1,       # deletion
                curr_row[j - 1] + 1,   # insertion
                prev_row[j - 1] + cost,  # substitution
            )
            curr_row[j] = val
            if val < row_min:
                row_min = val
        if row_min > max_dist:
            return max_dist + 1
        prev_row = curr_row

    return prev_row[la]


def _extract_entry(item: dict[str, Any]) -> tuple[str, list[str]]:
    raw = " ".join(
        part
        for part in (
            item.get("name", ""),
            item.get("neighbourhood", ""),
            item.get("property_type", ""),
            item.get("host_name", ""),
        )
        if isinstance(part, str) and part
    )
    norm = normalize_text(raw)
    words = list(dict.fromkeys(norm.split()))
    return norm, words


def build_search_index(data: list[dict[str, Any]]) -> dict[int, tuple[str, list[str]]]:
    """Precompute normalized text and unique word tokens keyed by listing id."""
    index: dict[int, tuple[str, list[str]]] = {}
    for item in data:
        item_id = item.get("id")
        if item_id is not None:
            index[item_id] = _extract_entry(item)
    return index


def _token_matches(qt: str, norm_text: str, words: list[str]) -> bool:
    if qt in norm_text:
        return True
    qlen = len(qt)
    if qlen < 4:
        return False
    max_dist = 1 if qlen <= 6 else 2
    for word in words:
        if abs(len(word) - qlen) > max_dist:
            continue
        if levenshtein_distance(qt, word, max_dist=max_dist) <= max_dist:
            return True
    return False


def fuzzy_filter(
    data: list[dict[str, Any]],
    query: str,
    index: Optional[dict[int, tuple[str, list[str]]]] = None,
) -> list[dict[str, Any]]:
    """Filter listings using accent-folded substring + simple fuzzy token matching."""
    norm_query = normalize_text(query)
    if not norm_query:
        return list(data)

    q_tokens = norm_query.split()
    hasil: list[dict[str, Any]] = []
    for item in data:
        entry = index.get(item.get("id")) if index is not None else None
        if entry is None:
            entry = _extract_entry(item)
        norm_text, words = entry
        if all(_token_matches(qt, norm_text, words) for qt in q_tokens):
            hasil.append(item)
    return hasil
