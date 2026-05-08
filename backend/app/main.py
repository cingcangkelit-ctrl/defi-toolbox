from pathlib import Path

from fastapi import FastAPI, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from app.routers import (
    market,
    tokens,
    defi,
    gas,
    wallet,
    nft,
    converter,
    news,
    chains,
)

app = FastAPI(title="Web3 DeFi Toolbox API")

# Disable CORS. Do not remove this for full-stack development.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allows all origins
    allow_credentials=True,
    allow_methods=["*"],  # Allows all methods
    allow_headers=["*"],  # Allows all headers
)


@app.get("/healthz")
async def healthz():
    return {"status": "ok"}


app.include_router(market.router, prefix="/api/market", tags=["market"])
app.include_router(tokens.router, prefix="/api/tokens", tags=["tokens"])
app.include_router(defi.router, prefix="/api/defi", tags=["defi"])
app.include_router(gas.router, prefix="/api/gas", tags=["gas"])
app.include_router(wallet.router, prefix="/api/wallet", tags=["wallet"])
app.include_router(nft.router, prefix="/api/nft", tags=["nft"])
app.include_router(converter.router, prefix="/api/converter", tags=["converter"])
app.include_router(news.router, prefix="/api/news", tags=["news"])
app.include_router(chains.router, prefix="/api/chains", tags=["chains"])

STATIC_DIR = Path(__file__).resolve().parent / "static"
if (STATIC_DIR / "assets").is_dir():
    app.mount("/assets", StaticFiles(directory=STATIC_DIR / "assets"), name="assets")


@app.get("/{full_path:path}", include_in_schema=False)
async def spa_fallback(full_path: str) -> Response:
    if full_path.startswith("api/") or full_path.startswith("healthz"):
        return Response(status_code=404)
    if full_path:
        candidate = STATIC_DIR / full_path
        if candidate.is_file():
            return FileResponse(candidate)
    index = STATIC_DIR / "index.html"
    if index.is_file():
        return FileResponse(index)
    return Response(status_code=404)
