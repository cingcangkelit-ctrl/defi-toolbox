"""News endpoints (CryptoCompare)."""
from __future__ import annotations

from fastapi import APIRouter, Query

from app.clients import CRYPTOCOMPARE, fetch_json

router = APIRouter()


@router.get("")
async def news(
    categories: str | None = Query(None),
    limit: int = Query(40, ge=1, le=100),
) -> list:
    params: dict = {"lang": "EN"}
    if categories:
        params["categories"] = categories
    data = await fetch_json(f"{CRYPTOCOMPARE}/v2/news/", params=params, cache_ttl=180)
    items = (data or {}).get("Data", []) if isinstance(data, dict) else []
    out = []
    for n in items[:limit]:
        out.append(
            {
                "id": n.get("id"),
                "title": n.get("title"),
                "body": (n.get("body") or "")[:240],
                "url": n.get("url"),
                "image": n.get("imageurl"),
                "source": n.get("source_info", {}).get("name") or n.get("source"),
                "published_on": n.get("published_on"),
                "categories": n.get("categories"),
                "tags": n.get("tags"),
            }
        )
    return out


@router.get("/categories")
async def news_categories() -> list:
    data = await fetch_json(
        f"{CRYPTOCOMPARE}/news/categories", cache_ttl=86400
    )
    if not isinstance(data, list):
        return []
    return [
        {"name": c.get("categoryName"), "id": c.get("categoryName")}
        for c in data
    ]
