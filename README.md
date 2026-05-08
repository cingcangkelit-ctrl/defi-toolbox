# Web3 DeFi Toolbox

A Web3 / DeFi dashboard that surfaces realtime crypto market data, DeFi protocols, gas tracking, wallet lookup, NFT trends, yield finder, news, and a personal watchlist — all powered by free APIs that require no API key.

## Features

13 SPA pages:

- **Dashboard** — total market cap, 24h volume, BTC/ETH dominance, Fear & Greed Index, top coins (7-day sparklines), top gainers/losers, trending coins.
- **Tokens** — token explorer with rank, price, 1h/24h/7d % change, market cap, volume, sparkline. Sortable + searchable.
- **Token Detail** — price chart (1d/7d/30d/90d/1y), quick stats (ATH/ATL, supply), price converter, performance metrics, top markets.
- **DeFi Protocols** — TVL by chain bar chart (top 10), protocol table with chain/category/search filters and TVL/1d/7d columns.
- **Gas Tracker** — Slow/Average/Fast gas (gwei), trend chart, cost estimates for 5 transaction types (transfer, ERC-20, swap, NFT mint, contract deploy).
- **Wallet Tracker** — lookup ETH balance, recent transactions, and token holdings for any address.
- **NFT Explorer** — trending NFT collections (floor price, 24h volume, change).
- **Yield Finder** — DeFi pools with chain/type/min-TVL filters, risk badges, high-APY warning.
- **Converter** — crypto ↔ fiat conversion (10 popular tokens × 7 fiat) and a swap simulator.
- **Watchlist** — favorite tokens with portfolio amount, total value, and per-token notes. Persisted in localStorage. JSON export.
- **News** — crypto news feed with category filters (BTC, ETH, Altcoin, Trading, Mining, Regulation) and search.
- **Chains** — blockchain comparison with a top-10 TVL chart and a TVL + protocol-count table.
- **Settings** — dark/light mode toggle, currency, refresh interval, clear local data.

## Tech Stack

**Backend** — FastAPI, Poetry, async httpx client with TTL caching. Modular routers per domain.

**Frontend** — Vite + React + TypeScript, Tailwind CSS with CSS variables (dark mode), shadcn/ui components, Recharts for visualizations, Lucide icons, React Router.

**Data sources (all free, no API key required):**
- CoinGecko — market data, token info, charts
- DeFi Llama — TVL, protocols, yield pools, chains
- Etherscan (free endpoints) — gas, wallet
- CryptoCompare — news
- Blockchain.com — fallback ETH stats
- Alternative.me — Fear & Greed Index

## Project Structure

```
web3-defi-toolbox/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI app + CORS + routers
│   │   ├── clients.py           # async httpx + TTL cache
│   │   └── routers/             # market, tokens, defi, gas, wallet, nft, converter, news, chains
│   ├── pyproject.toml
│   └── poetry.lock
└── frontend/
    ├── src/
    │   ├── App.tsx              # routes
    │   ├── main.tsx
    │   ├── components/          # Layout, PageHeader, ChangeBadge, Sparkline, StatCard, ui/*
    │   ├── lib/                 # api client, settings context, watchlist storage
    │   └── pages/               # 13 page components
    ├── package.json
    └── vite.config.ts
```

## Running Locally

### Backend

```bash
cd backend
poetry install
poetry run uvicorn app.main:app --reload --port 8000
```

API runs at `http://localhost:8000`. Healthcheck: `GET /healthz`. All product endpoints are under `/api/...`.

### Frontend

```bash
cd frontend
npm install
echo 'VITE_API_URL=http://localhost:8000' > .env
npm run dev
```

App runs at `http://localhost:5173`.

### Production Build

```bash
cd frontend && npm run build      # output: dist/
```

For single-origin deployment (FastAPI serves the static bundle), copy `frontend/dist/*` into `backend/app/static/`. FastAPI automatically handles SPA fallback and asset serving.

## API Endpoints

| Prefix | Examples |
|---|---|
| `/api/market/*` | overview, top-coins, trending, gainers-losers |
| `/api/tokens/*` | list, search, `{id}`, `{id}/chart` |
| `/api/defi/*` | protocols, chains, yields |
| `/api/gas/*` | current, history |
| `/api/wallet/{addr}/*` | balance, txs, tokens |
| `/api/nft/*` | trending |
| `/api/converter/*` | price |
| `/api/news` | category-filtered news |
| `/api/chains` | chain TVL list |

## License

MIT.
