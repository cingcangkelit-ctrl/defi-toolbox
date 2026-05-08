"""Market overview endpoints."""
from __future__ import annotations

from fastapi import APIRouter

from app.clients import ALTERNATIVE_ME, COINGECKO, fetch_json

router = APIRouter()


@router.get("/overview")
async def overview() -> dict:
    global_data = await fetch_json(f"{COINGECKO}/global", cache_ttl=60)
    fng = await fetch_json(f"{ALTERNATIVE_ME}/fng/", cache_ttl=300)

    g = (global_data or {}).get("data", {}) if isinstance(global_data, dict) else {}
    fng_value: dict = {}
    if isinstance(fng, dict) and fng.get("data"):
        item = fng["data"][0]
        fng_value = {
            "value": int(item.get("value", 0)),
            "classification": item.get("value_classification", "Neutral"),
        }

    return {
        "total_market_cap_usd": (g.get("total_market_cap") or {}).get("usd", 0),
        "total_volume_usd": (g.get("total_volume") or {}).get("usd", 0),
        "btc_dominance": (g.get("market_cap_percentage") or {}).get("btc", 0),
        "eth_dominance": (g.get("market_cap_percentage") or {}).get("eth", 0),
        "active_cryptocurrencies": g.get("active_cryptocurrencies", 0),
        "markets": g.get("markets", 0),
        "market_cap_change_24h": g.get("market_cap_change_percentage_24h_usd", 0),
        "fear_greed": fng_value,
    }


@router.get("/trending")
async def trending() -> dict:
    data = await fetch_json(f"{COINGECKO}/search/trending", cache_ttl=120)
    coins = []
    for c in (data or {}).get("coins", [])[:15]:
        item = c.get("item", {})
        coins.append(
            {
                "id": item.get("id"),
                "name": item.get("name"),
                "symbol": item.get("symbol"),
                "market_cap_rank": item.get("market_cap_rank"),
                "thumb": item.get("thumb"),
                "small": item.get("small"),
                "price_btc": item.get("price_btc"),
                "score": item.get("score"),
            }
        )
    return {"coins": coins}


@router.get("/gainers-losers")
async def gainers_losers() -> dict:
    params = {
        "vs_currency": "usd",
        "order": "market_cap_desc",
        "per_page": 250,
        "page": 1,
        "price_change_percentage": "24h",
        "sparkline": "false",
    }
    data = await fetch_json(f"{COINGECKO}/coins/markets", params=params, cache_ttl=60)
    items = data if isinstance(data, list) else []
    items = [
        {
            "id": x.get("id"),
            "name": x.get("name"),
            "symbol": x.get("symbol"),
            "image": x.get("image"),
            "current_price": x.get("current_price"),
            "price_change_24h": x.get("price_change_percentage_24h", 0) or 0,
            "market_cap": x.get("market_cap"),
        }
        for x in items
        if x.get("price_change_percentage_24h") is not None
    ]
    sorted_items = sorted(items, key=lambda x: x["price_change_24h"])
    return {
        "gainers": list(reversed(sorted_items[-10:])),
        "losers": sorted_items[:10],
    }


@router.get("/top-coins")
async def top_coins() -> list:
    """Top 10 coins for the homepage with sparklines."""
    params = {
        "vs_currency": "usd",
        "order": "market_cap_desc",
        "per_page": 10,
        "page": 1,
        "sparkline": "true",
        "price_change_percentage": "24h",
    }
    data = await fetch_json(f"{COINGECKO}/coins/markets", params=params, cache_ttl=60)
    if not isinstance(data, list):
        return []
    return [
        {
            "id": x.get("id"),
            "name": x.get("name"),
            "symbol": x.get("symbol"),
            "image": x.get("image"),
            "current_price": x.get("current_price"),
            "market_cap": x.get("market_cap"),
            "price_change_24h": x.get("price_change_percentage_24h", 0) or 0,
            "sparkline": (x.get("sparkline_in_7d") or {}).get("price", []),
        }
        for x in data
    ]
