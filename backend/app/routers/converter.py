"""Converter endpoints."""
from __future__ import annotations

from fastapi import APIRouter, Query

from app.clients import COINGECKO, fetch_json

router = APIRouter()


@router.get("/price")
async def convert(
    ids: str = Query(..., description="comma separated coingecko ids"),
    vs_currencies: str = Query("usd,eur,idr,gbp,jpy,btc,eth"),
) -> dict:
    params = {
        "ids": ids,
        "vs_currencies": vs_currencies,
        "include_24hr_change": "true",
    }
    data = await fetch_json(
        f"{COINGECKO}/simple/price", params=params, cache_ttl=30
    )
    return data if isinstance(data, dict) else {}


@router.get("/supported-currencies")
async def supported_currencies() -> list:
    data = await fetch_json(
        f"{COINGECKO}/simple/supported_vs_currencies", cache_ttl=86400
    )
    return data if isinstance(data, list) else []
