"""Chain comparison endpoints."""
from __future__ import annotations

from fastapi import APIRouter

from app.clients import DEFILLAMA, fetch_json

router = APIRouter()


@router.get("")
async def chains() -> list:
    chains_data = await fetch_json(f"{DEFILLAMA}/v2/chains", cache_ttl=600)
    protocols = await fetch_json(f"{DEFILLAMA}/protocols", cache_ttl=600)

    protocol_count: dict[str, int] = {}
    if isinstance(protocols, list):
        for p in protocols:
            for c in p.get("chains") or []:
                protocol_count[c] = protocol_count.get(c, 0) + 1

    if not isinstance(chains_data, list):
        return []

    out = []
    for c in chains_data:
        name = c.get("name", "")
        out.append(
            {
                "name": name,
                "tvl": c.get("tvl") or 0,
                "tokenSymbol": c.get("tokenSymbol"),
                "gecko_id": c.get("gecko_id"),
                "chainId": c.get("chainId"),
                "protocol_count": protocol_count.get(name, 0),
            }
        )
    out.sort(key=lambda x: -(x["tvl"] or 0))
    return out[:60]
