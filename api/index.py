"""Vercel serverless function — pure Python stdlib, no pip deps."""
from __future__ import annotations
import json, os, re, time, urllib.request, urllib.parse
import xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime
from html import unescape
from http.server import BaseHTTPRequestHandler

COINGECKO = "https://api.coingecko.com/api/v3"
DEFILLAMA = "https://api.llama.fi"
DEFILLAMA_YIELDS = "https://yields.llama.fi"
CRYPTOCOMPARE = "https://min-api.cryptocompare.com/data"
ALTERNATIVE_ME = "https://api.alternative.me"
ETHERSCAN = "https://api.etherscan.io/v2/api"
ETHPLORER = "https://api.ethplorer.io"
COINTELEGRAPH_RSS = "https://cointelegraph.com/rss"
BITCOIN_MAGAZINE_RSS = "https://bitcoinmagazine.com/.rss/full/"
_cache: dict[str, tuple[float, object]] = {}
_gas_history: list[dict] = []

# Hardcoded news categories — CryptoCompare's categories endpoint now requires an API key.
_NEWS_CATEGORIES = [
    "BTC", "ETH", "Altcoin", "Trading", "Mining", "Regulation",
    "Exchange", "Technology", "Market", "Business", "ICO", "Blockchain",
    "Sponsored", "Fiat",
]


def _fetch(url, params=None, cache_ttl=30.0, timeout=20.0):
    qs = urllib.parse.urlencode(params or {})
    full = f"{url}?{qs}" if qs else url
    now = time.time()
    cached = _cache.get(full)
    if cached and now - cached[0] < cache_ttl:
        return cached[1]
    try:
        req = urllib.request.Request(full, headers={"User-Agent": "Web3DeFiToolbox/1.0", "Accept": "application/json"})
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            data = json.loads(resp.read())
            _cache[full] = (now, data)
            return data
    except Exception:
        return cached[1] if cached else None


def _qp(qs):
    return dict(urllib.parse.parse_qsl(qs))


def _is_addr(a):
    return isinstance(a, str) and a.startswith("0x") and len(a) == 42 and all(c in "0123456789abcdefABCDEF" for c in a[2:])


def _cost(g, u, e):
    eth = (g * u) / 1e9
    return {"eth": round(eth, 6), "usd": round(eth * e, 2)}


def _eth_price_usd():
    """Fetch ETH price in USD from CoinGecko, with fallback."""
    d = _fetch(f"{COINGECKO}/simple/price", params={"ids": "ethereum", "vs_currencies": "usd"}, cache_ttl=120)
    if isinstance(d, dict):
        eth = d.get("ethereum")
        if isinstance(eth, dict) and isinstance(eth.get("usd"), (int, float)):
            return float(eth["usd"])
    return 3000.0


def _etherscan_params(action_params):
    """Build Etherscan V2 API params with chainid + optional API key."""
    p = dict(action_params)
    p["chainid"] = "1"
    ak = os.getenv("ETHERSCAN_API_KEY", "")
    if ak:
        p["apikey"] = ak
    return p


def h_healthz(p):
    return {"health": "ok"}


def h_market_overview(p):
    gd = _fetch(f"{COINGECKO}/global", cache_ttl=60)
    fng = _fetch(f"{ALTERNATIVE_ME}/fng/", cache_ttl=300)
    g = (gd or {}).get("data", {}) if isinstance(gd, dict) else {}
    fv = {}
    if isinstance(fng, dict) and fng.get("data"):
        i = fng["data"][0]
        fv = {"value": int(i.get("value", 0)), "classification": i.get("value_classification", "Neutral")}
    return {
        "total_market_cap_usd": (g.get("total_market_cap") or {}).get("usd", 0),
        "total_volume_usd": (g.get("total_volume") or {}).get("usd", 0),
        "btc_dominance": (g.get("market_cap_percentage") or {}).get("btc", 0),
        "eth_dominance": (g.get("market_cap_percentage") or {}).get("eth", 0),
        "active_cryptocurrencies": g.get("active_cryptocurrencies", 0),
        "markets": g.get("markets", 0),
        "market_cap_change_24h": g.get("market_cap_change_percentage_24h_usd", 0),
        "fear_greed": fv,
    }


def h_market_trending(p):
    d = _fetch(f"{COINGECKO}/search/trending", cache_ttl=120)
    coins = (d or {}).get("coins", []) if isinstance(d, dict) else []
    return {"coins": [{
        "id": c.get("item", {}).get("id"),
        "name": c.get("item", {}).get("name"),
        "symbol": c.get("item", {}).get("symbol"),
        "market_cap_rank": c.get("item", {}).get("market_cap_rank"),
        "thumb": c.get("item", {}).get("thumb"),
        "small": c.get("item", {}).get("small"),
        "price_btc": c.get("item", {}).get("price_btc"),
        "score": c.get("item", {}).get("score"),
    } for c in coins[:15]]}


def h_market_gl(p):
    d = _fetch(f"{COINGECKO}/coins/markets", params={"vs_currency": "usd", "order": "market_cap_desc", "per_page": 250, "page": 1, "price_change_percentage": "24h", "sparkline": "false"}, cache_ttl=60)
    items = [{
        "id": x.get("id"),
        "name": x.get("name"),
        "symbol": x.get("symbol"),
        "image": x.get("image"),
        "current_price": x.get("current_price"),
        "price_change_24h": x.get("price_change_percentage_24h", 0) or 0,
        "market_cap": x.get("market_cap"),
    } for x in (d if isinstance(d, list) else []) if x.get("price_change_percentage_24h") is not None]
    s = sorted(items, key=lambda x: x["price_change_24h"])
    return {"gainers": list(reversed(s[-10:])), "losers": s[:10]}


def h_market_top(p):
    d = _fetch(f"{COINGECKO}/coins/markets", params={"vs_currency": "usd", "order": "market_cap_desc", "per_page": 10, "page": 1, "sparkline": "true", "price_change_percentage": "24h"}, cache_ttl=60)
    if not isinstance(d, list):
        return []
    return [{
        "id": x.get("id"),
        "name": x.get("name"),
        "symbol": x.get("symbol"),
        "image": x.get("image"),
        "current_price": x.get("current_price"),
        "market_cap": x.get("market_cap"),
        "price_change_24h": x.get("price_change_percentage_24h", 0) or 0,
        "sparkline": (x.get("sparkline_in_7d") or {}).get("price", []),
    } for x in d]


def h_tokens(p):
    d = _fetch(f"{COINGECKO}/coins/markets", params={"vs_currency": p.get("vs_currency", "usd"), "order": p.get("order", "market_cap_desc"), "per_page": p.get("per_page", "50"), "page": p.get("page", "1"), "sparkline": "true", "price_change_percentage": "1h,24h,7d"}, cache_ttl=45)
    if not isinstance(d, list):
        return []
    return [{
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
        "price_change_24h": x.get("price_change_percentage_24h_in_currency") or x.get("price_change_percentage_24h"),
        "price_change_7d": x.get("price_change_percentage_7d_in_currency"),
        "circulating_supply": x.get("circulating_supply"),
        "total_supply": x.get("total_supply"),
        "ath": x.get("ath"),
        "atl": x.get("atl"),
        "sparkline": (x.get("sparkline_in_7d") or {}).get("price", []),
    } for x in d]


def h_search(p):
    q = p.get("q", "")
    if not q:
        return []
    d = _fetch(f"{COINGECKO}/search", params={"query": q}, cache_ttl=120)
    coins = (d or {}).get("coins", []) if isinstance(d, dict) else []
    return [{
        "id": c.get("id"),
        "name": c.get("name"),
        "symbol": c.get("symbol"),
        "thumb": c.get("thumb"),
        "market_cap_rank": c.get("market_cap_rank"),
    } for c in coins[:20]]


def h_token(p):
    tid = p["_tid"]
    d = _fetch(f"{COINGECKO}/coins/{tid}", params={"localization": "false", "tickers": "true", "market_data": "true", "community_data": "false", "developer_data": "false", "sparkline": "true"}, cache_ttl=60)
    if not isinstance(d, dict) or not d:
        return {}
    md = d.get("market_data", {}) or {}
    return {
        "id": d.get("id"),
        "symbol": d.get("symbol"),
        "name": d.get("name"),
        "image": (d.get("image") or {}).get("large"),
        "description": (d.get("description") or {}).get("en", "")[:1500],
        "homepage": ((d.get("links") or {}).get("homepage") or [""])[0],
        "categories": d.get("categories", []),
        "market_cap_rank": d.get("market_cap_rank"),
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
        "tickers": [{
            "exchange": (t.get("market") or {}).get("name"),
            "base": t.get("base"),
            "target": t.get("target"),
            "price_usd": t.get("converted_last", {}).get("usd"),
            "volume_usd": t.get("converted_volume", {}).get("usd"),
            "trust_score": t.get("trust_score"),
        } for t in (d.get("tickers") or [])[:15]],
    }


def h_chart(p):
    tid = p["_tid"]
    days = p.get("days", "7")
    vs = p.get("vs_currency", "usd")
    url = f"{COINGECKO}/coins/{tid}/market_chart"
    params = {"vs_currency": vs, "days": days}
    # Try once; on empty/non-dict response, retry once after a tiny gap to avoid transient rate limits.
    d = _fetch(url, params=params, cache_ttl=120)
    if not isinstance(d, dict) or not d.get("prices"):
        full = f"{url}?{urllib.parse.urlencode(params)}"
        _cache.pop(full, None)
        time.sleep(0.4)
        d = _fetch(url, params=params, cache_ttl=120)
    if not isinstance(d, dict):
        return {"prices": [], "market_caps": [], "volumes": []}
    return {"prices": d.get("prices", []), "market_caps": d.get("market_caps", []), "volumes": d.get("total_volumes", [])}


def h_defi_protocols(p):
    d = _fetch(f"{DEFILLAMA}/protocols", cache_ttl=300)
    if not isinstance(d, list):
        return []
    ch, cat, lim = p.get("chain"), p.get("category"), int(p.get("limit", "100"))
    out = []
    for pr in d:
        if ch and ch.lower() not in [c.lower() for c in pr.get("chains") or []]:
            continue
        if cat and (pr.get("category") or "").lower() != cat.lower():
            continue
        out.append({
            "id": pr.get("id"),
            "name": pr.get("name"),
            "slug": pr.get("slug"),
            "logo": pr.get("logo"),
            "url": pr.get("url"),
            "category": pr.get("category"),
            "chains": pr.get("chains") or [],
            "tvl": pr.get("tvl"),
            "change_1d": pr.get("change_1d"),
            "change_7d": pr.get("change_7d"),
            "mcap": pr.get("mcap"),
        })
        if len(out) >= lim:
            break
    return out


def h_defi_cats(p):
    d = _fetch(f"{DEFILLAMA}/protocols", cache_ttl=600)
    if not isinstance(d, list):
        return []
    seen = {}
    for pr in d:
        c = pr.get("category")
        if c:
            seen[c] = seen.get(c, 0) + 1
    return sorted([{"name": k, "count": v} for k, v in seen.items()], key=lambda x: -x["count"])


def h_defi_chains(p):
    d = _fetch(f"{DEFILLAMA}/v2/chains", cache_ttl=300)
    if not isinstance(d, list):
        return []
    return sorted([{
        "name": c.get("name"),
        "tvl": c.get("tvl"),
        "tokenSymbol": c.get("tokenSymbol"),
        "gecko_id": c.get("gecko_id"),
        "cmcId": c.get("cmcId"),
        "chainId": c.get("chainId"),
    } for c in d], key=lambda x: -(x["tvl"] or 0))


def h_defi_yields(p):
    d = _fetch(f"{DEFILLAMA_YIELDS}/pools", cache_ttl=300)
    pools = (d or {}).get("data", []) if isinstance(d, dict) else []
    if not isinstance(pools, list):
        pools = []
    ch, proj, mlim = p.get("chain"), p.get("project"), float(p.get("min_tvl", "1000000"))
    lim = int(p.get("limit", "150"))
    out = []
    for pr in pools:
        if (pr.get("tvlUsd") or 0) < mlim:
            continue
        if ch and (pr.get("chain") or "").lower() != ch.lower():
            continue
        if proj and proj.lower() not in (pr.get("project") or "").lower():
            continue
        out.append({
            "pool": pr.get("pool"),
            "project": pr.get("project"),
            "chain": pr.get("chain"),
            "symbol": pr.get("symbol"),
            "tvlUsd": pr.get("tvlUsd"),
            "apy": pr.get("apy"),
            "apyBase": pr.get("apyBase"),
            "apyReward": pr.get("apyReward"),
            "stablecoin": pr.get("stablecoin"),
            "ilRisk": pr.get("ilRisk"),
            "exposure": pr.get("exposure"),
        })
    out.sort(key=lambda x: -(x.get("apy") or 0))
    return out[:lim]


def h_gas(p):
    d = _fetch(ETHERSCAN, params=_etherscan_params({"module": "gastracker", "action": "gasoracle"}), cache_ttl=15)
    r = (d or {}).get("result") if isinstance(d, dict) else None
    if isinstance(r, dict) and r.get("SafeGasPrice"):
        try:
            s = float(r.get("SafeGasPrice", 0))
            a = float(r.get("ProposeGasPrice", 0))
            f = float(r.get("FastGasPrice", 0))
            b = float(r.get("suggestBaseFee", 0))
            lb = r.get("LastBlock", "")
        except (TypeError, ValueError):
            s, a, f, b, lb = 12.0, 18.0, 25.0, 12.0, ""
    else:
        s, a, f, b, lb = 12.0, 18.0, 25.0, 12.0, ""
    ep2 = _eth_price_usd()
    snap = {"ts": int(time.time()), "safe": s, "average": a, "fast": f, "base_fee": b}
    if not _gas_history or _gas_history[-1]["ts"] != snap["ts"]:
        _gas_history.append(snap)
        if len(_gas_history) > 240:
            del _gas_history[: len(_gas_history) - 240]
    return {
        "safe": s, "average": a, "fast": f, "base_fee": b,
        "last_block": str(lb), "eth_price_usd": ep2,
        "estimates": {
            "transfer": _cost(a, 21000, ep2),
            "erc20_transfer": _cost(a, 65000, ep2),
            "swap": _cost(a, 184000, ep2),
            "nft_mint": _cost(a, 200000, ep2),
            "contract_deploy": _cost(a, 500000, ep2),
        },
    }


def h_gas_hist(p):
    return _gas_history


def _ethplorer_addr_info(a):
    """Fetch wallet info from Ethplorer (free key) as fallback when Etherscan API key is missing."""
    return _fetch(f"{ETHPLORER}/getAddressInfo/{a}", params={"apiKey": "freekey"}, cache_ttl=30)


def h_wal_bal(p):
    a = p["_a"]
    if not _is_addr(a):
        return {"error": "Invalid address", "status": 400}
    d = _fetch(ETHERSCAN, params=_etherscan_params({"module": "account", "action": "balance", "address": a, "tag": "latest"}), cache_ttl=30)
    r = (d or {}).get("result") if isinstance(d, dict) else None
    msg = (d or {}).get("message", "") if isinstance(d, dict) else ""
    # Etherscan V2 needs an API key; without one it returns NOTOK. Fall back to Ethplorer.
    if msg == "NOTOK" or not isinstance(r, str) or not (r or "").lstrip("-").isdigit():
        ep = _ethplorer_addr_info(a)
        if isinstance(ep, dict) and isinstance(ep.get("ETH"), dict):
            try:
                w = int(ep["ETH"].get("rawBalance", "0"))
            except (TypeError, ValueError):
                try:
                    w = int(float(ep["ETH"].get("balance") or 0) * 1e18)
                except (TypeError, ValueError):
                    w = 0
            return {"address": a, "balance_wei": str(w), "balance_eth": w / 1e18}
        return {"address": a, "balance_wei": "0", "balance_eth": 0.0}
    try:
        w = int(r or "0")
    except (TypeError, ValueError):
        w = 0
    return {"address": a, "balance_wei": str(w), "balance_eth": w / 1e18}


def h_wal_txs(p):
    a = p["_a"]
    if not _is_addr(a):
        return {"error": "Invalid address", "status": 400}
    lim = int(p.get("limit", "10"))
    d = _fetch(ETHERSCAN, params=_etherscan_params({
        "module": "account", "action": "txlist", "address": a,
        "startblock": 0, "endblock": 99999999, "page": 1, "offset": lim, "sort": "desc",
    }), cache_ttl=30)
    r = (d or {}).get("result") if isinstance(d, dict) else None
    msg = (d or {}).get("message", "") if isinstance(d, dict) else ""
    # Fallback to Ethplorer transactions when Etherscan refuses without API key.
    if msg == "NOTOK" or not isinstance(r, list):
        ep = _fetch(f"{ETHPLORER}/getAddressTransactions/{a}", params={"apiKey": "freekey", "limit": lim}, cache_ttl=30)
        if not isinstance(ep, list):
            return []
        out = []
        for tx in ep[:lim]:
            try:
                v = float(tx.get("value", 0) or 0)
            except (TypeError, ValueError):
                v = 0.0
            out.append({
                "hash": tx.get("hash"),
                "from": tx.get("from"),
                "to": tx.get("to"),
                "value_eth": v,
                "block": "",
                "timestamp": int(tx.get("timestamp", 0) or 0),
                "gas_used": "",
                "gas_price": "",
                "is_error": not tx.get("success", True),
                "method": (tx.get("input") or "")[:10],
            })
        return out
    out = []
    for tx in r[:lim]:
        try:
            v = int(tx.get("value", "0")) / 1e18
        except (TypeError, ValueError):
            v = 0.0
        out.append({
            "hash": tx.get("hash"),
            "from": tx.get("from"),
            "to": tx.get("to"),
            "value_eth": v,
            "block": tx.get("blockNumber"),
            "timestamp": int(tx.get("timeStamp", 0) or 0),
            "gas_used": tx.get("gasUsed"),
            "gas_price": tx.get("gasPrice"),
            "is_error": tx.get("isError") == "1",
            "method": tx.get("functionName") or tx.get("methodId") or "",
        })
    return out


def h_wal_tok(p):
    a = p["_a"]
    if not _is_addr(a):
        return {"error": "Invalid address", "status": 400}
    d = _fetch(ETHERSCAN, params=_etherscan_params({
        "module": "account", "action": "tokentx", "address": a,
        "page": 1, "offset": 100, "sort": "desc",
    }), cache_ttl=60)
    r = (d or {}).get("result") if isinstance(d, dict) else None
    msg = (d or {}).get("message", "") if isinstance(d, dict) else ""
    # Fallback to Ethplorer's token list when Etherscan refuses without API key.
    if msg == "NOTOK" or not isinstance(r, list):
        ep = _ethplorer_addr_info(a)
        toks = (ep or {}).get("tokens", []) if isinstance(ep, dict) else []
        if not isinstance(toks, list):
            return []
        out = []
        for t in toks[:50]:
            info = t.get("tokenInfo") or {}
            out.append({
                "contract": info.get("address"),
                "name": info.get("name") or "",
                "symbol": info.get("symbol") or "",
                "decimals": str(info.get("decimals") or "18"),
            })
        return out
    seen = {}
    for tx in r:
        c = tx.get("contractAddress")
        if not c or c in seen:
            continue
        seen[c] = {
            "contract": c,
            "name": tx.get("tokenName"),
            "symbol": tx.get("tokenSymbol"),
            "decimals": tx.get("tokenDecimal"),
        }
    return list(seen.values())[:50]


def h_nft(p):
    """Trending NFT collections — uses /search/trending (free) since /nfts/markets is now Pro-only."""
    d = _fetch(f"{COINGECKO}/search/trending", cache_ttl=180)
    nfts = (d or {}).get("nfts", []) if isinstance(d, dict) else []
    if not isinstance(nfts, list):
        return []
    eth_usd = _eth_price_usd()
    out = []
    for x in nfts:
        native = x.get("floor_price_in_native_currency")
        native_sym = (x.get("native_currency_symbol") or "eth").lower()
        floor_usd = None
        if isinstance(native, (int, float)) and native_sym == "eth":
            floor_usd = native * eth_usd
        data = x.get("data") or {}
        h24_native = None
        h24_str = data.get("h24_volume") or ""
        try:
            h24_native = float(str(h24_str).split(" ")[0].replace(",", ""))
        except (TypeError, ValueError):
            h24_native = None
        h24_usd = h24_native * eth_usd if (h24_native is not None and native_sym == "eth") else None
        try:
            raw_change = data.get("floor_price_in_usd_24h_percentage_change")
            floor_change = float(raw_change) if raw_change not in (None, "") else x.get("floor_price_24h_percentage_change")
        except (TypeError, ValueError):
            floor_change = x.get("floor_price_24h_percentage_change")
        out.append({
            "id": x.get("id"),
            "name": x.get("name"),
            "symbol": (x.get("symbol") or "").lower(),
            "image": x.get("thumb"),
            "asset_platform_id": "ethereum" if native_sym == "eth" else native_sym,
            "floor_price": floor_usd,
            "floor_price_native": native,
            "native_currency_symbol": native_sym,
            "h24_volume": h24_usd,
            "market_cap": None,
            "h24_volume_change": None,
            "floor_price_change": floor_change,
            "total_supply": None,
        })
    return out


def h_conv(p):
    ids = p.get("ids", "")
    if not ids:
        return {}
    d = _fetch(f"{COINGECKO}/simple/price", params={
        "ids": ids,
        "vs_currencies": p.get("vs_currencies", "usd,eur,idr,gbp,jpy,btc,eth"),
        "include_24hr_change": "true",
    }, cache_ttl=30)
    return d if isinstance(d, dict) else {}


def h_conv_sup(p):
    d = _fetch(f"{COINGECKO}/simple/supported_vs_currencies", cache_ttl=86400)
    return d if isinstance(d, list) else []


_HTML_TAG_RE = re.compile(r"<[^>]+>")
_RSS_NS = {
    "media": "http://search.yahoo.com/mrss/",
    "content": "http://purl.org/rss/1.0/modules/content/",
    "dc": "http://purl.org/dc/elements/1.1/",
}


def _strip_html(s):
    return unescape(_HTML_TAG_RE.sub("", s or "")).strip()


def _fetch_text(url, cache_ttl=180.0, timeout=15.0):
    """Fetch raw text body (used for RSS feeds)."""
    now = time.time()
    cached = _cache.get(url)
    if cached and now - cached[0] < cache_ttl:
        return cached[1]
    try:
        req = urllib.request.Request(url, headers={
            "User-Agent": "Mozilla/5.0 (compatible; Web3DeFiToolbox/1.0)",
            "Accept": "application/rss+xml, application/xml, text/xml, */*",
        })
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            data = resp.read()
            _cache[url] = (now, data)
            return data
    except Exception:
        return cached[1] if cached else None


def _rss_items(url, source_name):
    """Parse an RSS feed into a list of news dicts. Best-effort, returns []."""
    raw = _fetch_text(url)
    if not raw:
        return []
    try:
        root = ET.fromstring(raw)
    except ET.ParseError:
        return []
    out = []
    for it in root.findall(".//item"):
        title = (it.findtext("title") or "").strip()
        link = (it.findtext("link") or "").strip()
        if not title or not link:
            continue
        desc_html = it.findtext("description") or ""
        body = _strip_html(desc_html)[:240]
        pub = it.findtext("pubDate") or ""
        try:
            published_on = int(parsedate_to_datetime(pub).timestamp()) if pub else 0
        except (TypeError, ValueError):
            published_on = 0
        # Image: try media:content / media:thumbnail / enclosure
        image = ""
        for mtag in ("media:content", "media:thumbnail"):
            m = it.find(mtag, _RSS_NS)
            if m is not None and m.attrib.get("url"):
                image = m.attrib["url"]
                break
        if not image:
            enc = it.find("enclosure")
            if enc is not None and enc.attrib.get("url"):
                image = enc.attrib["url"]
        if not image:
            # try to extract first <img src=...> from description
            m = re.search(r'<img[^>]+src="([^"]+)"', desc_html)
            if m:
                image = m.group(1)
        cats = [c.text.strip() for c in it.findall("category") if c.text]
        out.append({
            "id": link,
            "title": title,
            "body": body,
            "url": link,
            "image": image,
            "source": source_name,
            "published_on": published_on,
            "categories": "|".join(cats),
            "tags": "",
        })
    return out


def h_news(p):
    """News feed — primary CryptoCompare (requires key); falls back to free RSS feeds."""
    pr = {"lang": "EN"}
    if p.get("categories"):
        pr["categories"] = p["categories"]
    d = _fetch(f"{CRYPTOCOMPARE}/v2/news/", params=pr, cache_ttl=180)
    raw = (d or {}).get("Data") if isinstance(d, dict) else None
    # CryptoCompare returns Data as a dict (instead of a list) when rate-limited or on error.
    items = raw if isinstance(raw, list) else []
    try:
        limit = int(p.get("limit", "40"))
    except (TypeError, ValueError):
        limit = 40
    if items:
        return [{
            "id": str(n.get("id", "")),
            "title": n.get("title", ""),
            "body": (n.get("body") or "")[:240],
            "url": n.get("url", ""),
            "image": n.get("imageurl", ""),
            "source": (n.get("source_info") or {}).get("name") or n.get("source") or "",
            "published_on": n.get("published_on", 0),
            "categories": n.get("categories", "") or "",
            "tags": n.get("tags", "") or "",
        } for n in items[:limit]]
    # Fallback: aggregate from free RSS feeds.
    feed_items = []
    feed_items.extend(_rss_items(COINTELEGRAPH_RSS, "CoinTelegraph"))
    feed_items.extend(_rss_items(BITCOIN_MAGAZINE_RSS, "Bitcoin Magazine"))
    feed_items.sort(key=lambda x: -(x.get("published_on") or 0))
    return feed_items[:limit]


def h_news_cat(p):
    """News categories — endpoint requires API key, return a static list."""
    return [{"name": c, "id": c} for c in _NEWS_CATEGORIES]


def h_chains(p):
    cd = _fetch(f"{DEFILLAMA}/v2/chains", cache_ttl=600)
    pr = _fetch(f"{DEFILLAMA}/protocols", cache_ttl=600)
    pc = {}
    if isinstance(pr, list):
        for x in pr:
            for c in x.get("chains") or []:
                pc[c] = pc.get(c, 0) + 1
    if not isinstance(cd, list):
        return []
    out = [{
        "name": c.get("name", ""),
        "tvl": c.get("tvl") or 0,
        "tokenSymbol": c.get("tokenSymbol"),
        "gecko_id": c.get("gecko_id"),
        "chainId": c.get("chainId"),
        "protocol_count": pc.get(c.get("name", ""), 0),
    } for c in cd]
    out.sort(key=lambda x: -(x["tvl"] or 0))
    return out[:60]


_ROUTES = [
    (r"^/healthz$", h_healthz, []),
    (r"^/api/market/overview$", h_market_overview, []),
    (r"^/api/market/trending$", h_market_trending, []),
    (r"^/api/market/gainers-losers$", h_market_gl, []),
    (r"^/api/market/top-coins$", h_market_top, []),
    (r"^/api/tokens/search$", h_search, []),
    (r"^/api/tokens/([^/]+)/chart$", h_chart, [("_tid",)]),
    (r"^/api/tokens/([^/]+)$", h_token, [("_tid",)]),
    (r"^/api/tokens$", h_tokens, []),
    (r"^/api/defi/protocols$", h_defi_protocols, []),
    (r"^/api/defi/categories$", h_defi_cats, []),
    (r"^/api/defi/chains$", h_defi_chains, []),
    (r"^/api/defi/yields$", h_defi_yields, []),
    (r"^/api/gas/current$", h_gas, []),
    (r"^/api/gas/history$", h_gas_hist, []),
    (r"^/api/wallet/([^/]+)/balance$", h_wal_bal, [("_a",)]),
    (r"^/api/wallet/([^/]+)/txs$", h_wal_txs, [("_a",)]),
    (r"^/api/wallet/([^/]+)/tokens$", h_wal_tok, [("_a",)]),
    (r"^/api/nft/trending$", h_nft, []),
    (r"^/api/converter/price$", h_conv, []),
    (r"^/api/converter/supported-currencies$", h_conv_sup, []),
    (r"^/api/news/categories$", h_news_cat, []),
    (r"^/api/news$", h_news, []),
    (r"^/api/chains$", h_chains, []),
]


def _route(path, qs):
    params = _qp(qs)
    for pat, hdl, gn in _ROUTES:
        m = re.match(pat, path)
        if m:
            for i, n in enumerate(gn):
                params[n[0]] = m.group(i + 1)
            return hdl, params
    return None, params


class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        path, _, qs = self.path.partition("?")
        fn, params = _route(path, qs)
        if not fn:
            self.send_response(404)
            self.send_header("Content-Type", "application/json")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            self.wfile.write(json.dumps({"error": "Not found"}).encode())
            return
        try:
            result = fn(params)
            st = 200
            if isinstance(result, dict) and isinstance(result.get("status"), int):
                st = result.pop("status")
            self.send_response(st)
        except Exception as e:
            result = {"error": str(e) or e.__class__.__name__}
            self.send_response(500)
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Cache-Control", "s-maxage=60, stale-while-revalidate=30")
        self.end_headers()
        self.wfile.write(json.dumps(result).encode())

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()
