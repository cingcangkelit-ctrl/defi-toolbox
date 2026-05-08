"""DeFi endpoints (DefiLlama)."""
from __future__ import annotations

from fastapi import APIRouter, Query

from app.clients import DEFILLAMA, DEFILLAMA_YIELDS, fetch_json

router = APIRouter()


@router.get("/protocols")
async def protocols(
    chain: str | None = None,
    category: str | None = None,
    limit: int = Query(100, ge=1, le=500),
) -> list:
    data = await fetch_json(f"{DEFILLAMA}/protocols", cache_ttl=300)
    if not isinstance(data, list):
        return []
    out = []
    for p in data:
        if chain and chain.lower() not in [c.lower() for c in p.get("chains") or []]:
            continue
        if category and (p.get("category") or "").lower() != category.lower():
            continue
        out.append(
            {
                "id": p.get("id"),
                "name": p.get("name"),
                "slug": p.get("slug"),
                "logo": p.get("logo"),
                "url": p.get("url"),
                "category": p.get("category"),
                "chains": p.get("chains") or [],
                "tvl": p.get("tvl"),
                "change_1d": p.get("change_1d"),
                "change_7d": p.get("change_7d"),
                "mcap": p.get("mcap"),
            }
        )
        if len(out) >= limit:
            break
    return out


@router.get("/categories")
async def categories() -> list:
    data = await fetch_json(f"{DEFILLAMA}/protocols", cache_ttl=600)
    if not isinstance(data, list):
        return []
    seen: dict[str, int] = {}
    for p in data:
        c = p.get("category")
        if c:
            seen[c] = seen.get(c, 0) + 1
    return sorted(
        [{"name": k, "count": v} for k, v in seen.items()],
        key=lambda x: -x["count"],
    )


@router.get("/chains")
async def defi_chains() -> list:
    data = await fetch_json(f"{DEFILLAMA}/v2/chains", cache_ttl=300)
    if not isinstance(data, list):
        return []
    return sorted(
        [
            {
                "name": c.get("name"),
                "tvl": c.get("tvl"),
                "tokenSymbol": c.get("tokenSymbol"),
                "gecko_id": c.get("gecko_id"),
                "cmcId": c.get("cmcId"),
                "chainId": c.get("chainId"),
            }
            for c in data
        ],
        key=lambda x: -(x["tvl"] or 0),
    )


@router.get("/yields")
async def yields(
    chain: str | None = None,
    project: str | None = None,
    min_tvl: float = Query(1_000_000.0, ge=0),
    limit: int = Query(150, ge=1, le=500),
) -> list:
    data = await fetch_json(f"{DEFILLAMA_YIELDS}/pools", cache_ttl=300)
    pools = (data or {}).get("data", []) if isinstance(data, dict) else []
    out = []
    for p in pools:
        if (p.get("tvlUsd") or 0) < min_tvl:
            continue
        if chain and (p.get("chain") or "").lower() != chain.lower():
            continue
        if project and project.lower() not in (p.get("project") or "").lower():
            continue
        out.append(
            {
                "pool": p.get("pool"),
                "project": p.get("project"),
                "chain": p.get("chain"),
                "symbol": p.get("symbol"),
                "tvlUsd": p.get("tvlUsd"),
                "apy": p.get("apy"),
                "apyBase": p.get("apyBase"),
                "apyReward": p.get("apyReward"),
                "stablecoin": p.get("stablecoin"),
                "ilRisk": p.get("ilRisk"),
                "exposure": p.get("exposure"),
            }
        )
    out.sort(key=lambda x: -(x.get("apy") or 0))
    return out[:limit]
