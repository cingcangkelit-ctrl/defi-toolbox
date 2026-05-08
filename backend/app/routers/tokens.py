"""Token endpoints."""
from __future__ import annotations

from fastapi import APIRouter, Query

from app.clients import COINGECKO, fetch_json

router = APIRouter()


@router.get("")
async def list_tokens(
    page: int = Query(1, ge=1, le=50),
    per_page: int = Query(50, ge=10, le=250),
    vs_currency: str = "usd",
    order: str = "market_cap_desc",
) -> list:
    params = {
        "vs_currency": vs_currency,
        "order": order,
        "per_page": per_page,
        "page": page,
        "sparkline": "true",
        "price_change_percentage": "1h,24h,7d",
    }
    data = await fetch_json(f"{COINGECKO}/coins/markets", params=params, cache_ttl=45)
    if not isinstance(data, list):
        return []
    return [
        {
            "id": x.get("id"),
            "symbol": x.get("symbol"),
            "name": x.get("name"),
            "image": x.get("image"),
            "current_price": x.get("current_price"),
            "market_cap": x.get("market_cap"),
            "market_cap_rank": x.get("market_cap_rank"),
            "total_volume": x.get("total_volume"),
            "high_24h": x.get("high_24h"),
            "low_24h": x.get("low_24h"),
            "price_change_1h": x.get("price_change_percentage_1h_in_currency"),
            "price_change_24h": x.get("price_change_percentage_24h_in_currency")
            or x.get("price_change_percentage_24h"),
            "price_change_7d": x.get("price_change_percentage_7d_in_currency"),
            "circulating_supply": x.get("circulating_supply"),
            "total_supply": x.get("total_supply"),
            "ath": x.get("ath"),
            "atl": x.get("atl"),
            "sparkline": (x.get("sparkline_in_7d") or {}).get("price", []),
        }
        for x in data
    ]


@router.get("/search")
async def search_tokens(q: str = Query(..., min_length=1)) -> list:
    data = await fetch_json(f"{COINGECKO}/search", params={"query": q}, cache_ttl=120)
    coins = (data or {}).get("coins", [])[:20]
    return [
        {
            "id": c.get("id"),
            "name": c.get("name"),
            "symbol": c.get("symbol"),
            "thumb": c.get("thumb"),
            "market_cap_rank": c.get("market_cap_rank"),
        }
        for c in coins
    ]


@router.get("/{token_id}")
async def token_detail(token_id: str) -> dict:
    params = {
        "localization": "false",
        "tickers": "true",
        "market_data": "true",
        "community_data": "false",
        "developer_data": "false",
        "sparkline": "true",
    }
    data = await fetch_json(
        f"{COINGECKO}/coins/{token_id}", params=params, cache_ttl=60
    )
    if not isinstance(data, dict) or not data:
        return {}
    md = data.get("market_data", {}) or {}
    return {
        "id": data.get("id"),
        "symbol": data.get("symbol"),
        "name": data.get("name"),
        "image": (data.get("image") or {}).get("large"),
        "description": (data.get("description") or {}).get("en", "")[:1500],
        "homepage": ((data.get("links") or {}).get("homepage") or [""])[0],
        "categories": data.get("categories", []),
        "market_cap_rank": data.get("market_cap_rank"),
        "current_price": (md.get("current_price") or {}).get("usd"),
        "market_cap": (md.get("market_cap") or {}).get("usd"),
        "total_volume": (md.get("total_volume") or {}).get("usd"),
        "high_24h": (md.get("high_24h") or {}).get("usd"),
        "low_24h": (md.get("low_24h") or {}).get("usd"),
        "ath": (md.get("ath") or {}).get("usd"),
        "ath_change_percentage": (md.get("ath_change_percentage") or {}).get("usd"),
        "ath_date": (md.get("ath_date") or {}).get("usd"),
        "atl": (md.get("atl") or {}).get("usd"),
        "atl_change_percentage": (md.get("atl_change_percentage") or {}).get("usd"),
        "atl_date": (md.get("atl_date") or {}).get("usd"),
        "circulating_supply": md.get("circulating_supply"),
        "total_supply": md.get("total_supply"),
        "max_supply": md.get("max_supply"),
        "price_change_24h": md.get("price_change_percentage_24h"),
        "price_change_7d": md.get("price_change_percentage_7d"),
        "price_change_30d": md.get("price_change_percentage_30d"),
        "price_change_1y": md.get("price_change_percentage_1y"),
        "tickers": [
            {
                "exchange": (t.get("market") or {}).get("name"),
                "base": t.get("base"),
                "target": t.get("target"),
                "price_usd": t.get("converted_last", {}).get("usd"),
                "volume_usd": t.get("converted_volume", {}).get("usd"),
                "trust_score": t.get("trust_score"),
            }
            for t in (data.get("tickers") or [])[:15]
        ],
    }


@router.get("/{token_id}/chart")
async def token_chart(token_id: str, days: str = "7", vs_currency: str = "usd") -> dict:
    params = {"vs_currency": vs_currency, "days": days}
    data = await fetch_json(
        f"{COINGECKO}/coins/{token_id}/market_chart",
        params=params,
        cache_ttl=120,
    )
    if not isinstance(data, dict):
        return {"prices": [], "market_caps": [], "volumes": []}
    return {
        "prices": data.get("prices", []),
        "market_caps": data.get("market_caps", []),
        "volumes": data.get("total_volumes", []),
    }
