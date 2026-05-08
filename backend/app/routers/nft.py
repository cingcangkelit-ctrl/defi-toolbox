"""NFT endpoints (CoinGecko)."""
from __future__ import annotations

from fastapi import APIRouter, Query

from app.clients import COINGECKO, fetch_json

router = APIRouter()


@router.get("/trending")
async def trending(per_page: int = Query(50, ge=1, le=100)) -> list:
    params = {
        "order": "h24_volume_native_desc",
        "per_page": per_page,
        "page": 1,
    }
    data = await fetch_json(f"{COINGECKO}/nfts/markets", params=params, cache_ttl=180)
    if not isinstance(data, list):
        return []
    return [
        {
            "id": x.get("id"),
            "name": x.get("name"),
            "symbol": x.get("symbol"),
            "image": (x.get("image") or {}).get("small"),
            "asset_platform_id": x.get("asset_platform_id"),
            "floor_price": (x.get("floor_price") or {}).get("usd"),
            "floor_price_native": (x.get("floor_price") or {}).get("native_currency"),
            "native_currency_symbol": x.get("native_currency_symbol"),
            "h24_volume": (x.get("volume_24h") or {}).get("usd"),
            "market_cap": (x.get("market_cap") or {}).get("usd"),
            "h24_volume_change": x.get("volume_24h_percentage_change_usd"),
            "floor_price_change": x.get("floor_price_in_usd_24h_percentage_change"),
            "total_supply": x.get("total_supply"),
        }
        for x in data
    ]
