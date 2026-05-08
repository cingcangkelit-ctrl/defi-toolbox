"""Async HTTP client helpers with simple in-memory caching."""
from __future__ import annotations

import time
from typing import Any

import httpx

COINGECKO = "https://api.coingecko.com/api/v3"
DEFILLAMA = "https://api.llama.fi"
DEFILLAMA_YIELDS = "https://yields.llama.fi"
DEFILLAMA_COINS = "https://coins.llama.fi"
ETHERSCAN = "https://api.etherscan.io/api"
CRYPTOCOMPARE = "https://min-api.cryptocompare.com/data"
ALTERNATIVE_ME = "https://api.alternative.me"

_cache: dict[str, tuple[float, Any]] = {}


async def fetch_json(
    url: str,
    *,
    params: dict[str, Any] | None = None,
    cache_ttl: float = 30.0,
    timeout: float = 20.0,
) -> Any:
    """Fetch JSON with simple TTL cache. Returns dict/list or {} on error."""
    key = url + "?" + "&".join(f"{k}={v}" for k, v in sorted((params or {}).items()))
    now = time.time()
    cached = _cache.get(key)
    if cached and now - cached[0] < cache_ttl:
        return cached[1]
    try:
        async with httpx.AsyncClient(
            timeout=timeout,
            headers={"User-Agent": "Web3DeFiToolbox/1.0", "Accept": "application/json"},
        ) as client:
            r = await client.get(url, params=params)
            if r.status_code == 200:
                data = r.json()
                _cache[key] = (now, data)
                return data
            if cached:
                return cached[1]
            return {}
    except Exception:
        if cached:
            return cached[1]
        return {}
