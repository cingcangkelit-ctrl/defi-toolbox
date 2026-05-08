"""Wallet tracker endpoints (Etherscan)."""
from __future__ import annotations

import os

from fastapi import APIRouter, HTTPException, Query

from app.clients import ETHERSCAN, fetch_json

router = APIRouter()


def _is_eth_address(addr: str) -> bool:
    return (
        isinstance(addr, str)
        and addr.startswith("0x")
        and len(addr) == 42
        and all(c in "0123456789abcdefABCDEF" for c in addr[2:])
    )


@router.get("/{address}/balance")
async def wallet_balance(address: str) -> dict:
    if not _is_eth_address(address):
        raise HTTPException(status_code=400, detail="Invalid Ethereum address")
    api_key = os.getenv("ETHERSCAN_API_KEY", "")
    params = {
        "module": "account",
        "action": "balance",
        "address": address,
        "tag": "latest",
    }
    if api_key:
        params["apikey"] = api_key
    data = await fetch_json(ETHERSCAN, params=params, cache_ttl=30)
    result = (data or {}).get("result") if isinstance(data, dict) else None
    try:
        wei = int(result or "0")
    except (TypeError, ValueError):
        wei = 0
    eth = wei / 1e18
    return {
        "address": address,
        "balance_wei": str(wei),
        "balance_eth": eth,
    }


@router.get("/{address}/txs")
async def wallet_txs(address: str, limit: int = Query(10, ge=1, le=50)) -> list:
    if not _is_eth_address(address):
        raise HTTPException(status_code=400, detail="Invalid Ethereum address")
    api_key = os.getenv("ETHERSCAN_API_KEY", "")
    params = {
        "module": "account",
        "action": "txlist",
        "address": address,
        "startblock": 0,
        "endblock": 99999999,
        "page": 1,
        "offset": limit,
        "sort": "desc",
    }
    if api_key:
        params["apikey"] = api_key
    data = await fetch_json(ETHERSCAN, params=params, cache_ttl=30)
    result = (data or {}).get("result") if isinstance(data, dict) else []
    if not isinstance(result, list):
        return []
    out = []
    for tx in result[:limit]:
        try:
            value_eth = int(tx.get("value", "0")) / 1e18
        except (TypeError, ValueError):
            value_eth = 0.0
        out.append(
            {
                "hash": tx.get("hash"),
                "from": tx.get("from"),
                "to": tx.get("to"),
                "value_eth": value_eth,
                "block": tx.get("blockNumber"),
                "timestamp": int(tx.get("timeStamp", 0) or 0),
                "gas_used": tx.get("gasUsed"),
                "gas_price": tx.get("gasPrice"),
                "is_error": tx.get("isError") == "1",
                "method": tx.get("functionName") or tx.get("methodId") or "",
            }
        )
    return out


@router.get("/{address}/tokens")
async def wallet_tokens(address: str) -> list:
    """Token transfer list. Without a full-fledged provider we surface
    the unique ERC-20 tokens a wallet has interacted with as a holdings hint."""
    if not _is_eth_address(address):
        raise HTTPException(status_code=400, detail="Invalid Ethereum address")
    api_key = os.getenv("ETHERSCAN_API_KEY", "")
    params = {
        "module": "account",
        "action": "tokentx",
        "address": address,
        "page": 1,
        "offset": 100,
        "sort": "desc",
    }
    if api_key:
        params["apikey"] = api_key
    data = await fetch_json(ETHERSCAN, params=params, cache_ttl=60)
    result = (data or {}).get("result") if isinstance(data, dict) else []
    if not isinstance(result, list):
        return []
    seen: dict[str, dict] = {}
    for tx in result:
        contract = tx.get("contractAddress")
        if not contract or contract in seen:
            continue
        seen[contract] = {
            "contract": contract,
            "name": tx.get("tokenName"),
            "symbol": tx.get("tokenSymbol"),
            "decimals": tx.get("tokenDecimal"),
        }
    return list(seen.values())[:50]
