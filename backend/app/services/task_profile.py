"""What an SME's batch looks like: segment shares, secondary tags and token sizes (form-first design §7 step 3)."""
from __future__ import annotations

from collections import Counter

from .segments import segment_of, tags_of
from .tokens import count_tokens


def profile_items(category_slug: str, items: list[str]) -> dict:
    n = len(items)
    segments = Counter(segment_of(category_slug, t) for t in items)
    tags: Counter[str] = Counter()
    for t in items:
        tags.update(tags_of(category_slug, t))
    tokens = [count_tokens(t) for t in items]
    return {
        "n_items": n,
        "segment_share": {s: c / n for s, c in sorted(segments.items(), key=lambda kv: (-kv[1], kv[0]))} if n else {},
        "tag_counts": dict(sorted(tags.items())),
        "item_input_tokens": tokens,
        "total_input_tokens": sum(tokens),
    }
