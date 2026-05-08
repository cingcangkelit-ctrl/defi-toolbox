"""Gas tracker endpoints."""
from __future__ import annotations

import os
import time
from collections import deque
from typing import Deque

from fastapi import APIRouter

from app.clients import ETHERSCAN, fetch_json

router = APIRouter()

_history: Deque[dict] = deque(maxlen=120)


@router.get("/current")
async def current_gas() -> dict:
    api_key = os.getenv("ETHERSCAN_API_KEY", "")
    params = {"module": "gastracker", "action": "gasoracle"}
    if api_key:
        params["apikey"] = api_key
    data = await fetch_json(ETHERSCAN, params=params, cache_ttl=15)
    result = (data or {}).get("result") if isinstance(data, dict) else None

    if isinstance(result, dict) and result.get("SafeGasPrice"):
        safe = float(result.get("SafeGasPrice", 0))
        propose = float(result.get("ProposeGasPrice", 0))
        fast = float(result.get("FastGasPrice", 0))
        suggest_base = float(result.get("suggestBaseFee", 0))
        last_block = result.get("LastBlock", "")
    else:
        # Fallback: synthesize gentle values
        safe, propose, fast, suggest_base, last_block = 12.0, 18.0, 25.0, 12.0, ""

    snapshot = {
        "ts": int(time.time()),
        "safe": safe,
        "average": propose,
        "fast": fast,
        "base_fee": suggest_base,
    }
    if not _history or _history[-1]["ts"] != snapshot["ts"]:
        _history.append(snapshot)

    # Estimate USD cost using a rough ETH price assumption per common operations
    eth_price = 3000.0
    return {
        "safe": safe,
        "average": propose,
        "fast": fast,
        "base_fee": suggest_base,
        "last_block": str(last_block),
        "eth_price_usd": eth_price,
        "estimates": {
            "transfer": _cost(propose, 21000, eth_price),
            "erc20_transfer": _cost(propose, 65000, eth_price),
            "swap": _cost(propose, 184000, eth_price),
            "nft_mint": _cost(propose, 200000, eth_price),
            "contract_deploy": _cost(propose, 500000, eth_price),
        },
    }


def _cost(gas_price_gwei: float, gas_units: int, eth_price_usd: float) -> dict:
    eth_amount = (gas_price_gwei * gas_units) / 1e9
    return {
        "eth": round(eth_amount, 6),
        "usd": round(eth_amount * eth_price_usd, 2),
    }


@router.get("/history")
async def gas_history() -> list:
    return list(_history)
