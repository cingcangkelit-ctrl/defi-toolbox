import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Star, Trash2, Download, Search } from "lucide-react";
import { api, fmt } from "@/lib/api";
import PageHeader from "@/components/PageHeader";
import ChangeBadge from "@/components/ChangeBadge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  getWatchlist,
  saveWatchlist,
  toggleWatchlist,
  setPortfolioAmount,
  getPortfolio,
  setNote,
  getNotes,
  type WatchItem,
} from "@/lib/watchlist";

type SearchHit = { id: string; name: string; symbol: string; thumb: string };

type PriceMap = Record<string, { usd: number; usd_24h_change: number }>;

export default function Watchlist() {
  const [items, setItems] = useState<WatchItem[]>(getWatchlist());
  const [prices, setPrices] = useState<PriceMap>({});
  const [portfolio, setPortfolio] = useState<Record<string, number>>(getPortfolio());
  const [notes, setNotes] = useState<Record<string, string>>(getNotes());
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchHit[]>([]);

  useEffect(() => {
    if (items.length === 0) {
      setPrices({});
      return;
    }
    const ids = items.map((i) => i.id).join(",");
    api<PriceMap>("/api/converter/price", { ids, vs_currencies: "usd" })
      .then(setPrices)
      .catch(() => undefined);
  }, [items]);

  useEffect(() => {
    if (query.trim().length < 2) {
      setSearchResults([]);
      return;
    }
    const t = setTimeout(() => {
      api<SearchHit[]>("/api/tokens/search", { q: query }).then(setSearchResults).catch(() => undefined);
    }, 300);
    return () => clearTimeout(t);
  }, [query]);

  const remove = (id: string) => {
    const item = items.find((i) => i.id === id);
    if (!item) return;
    const next = toggleWatchlist(item);
    setItems(next);
  };

  const add = (hit: SearchHit) => {
    const next = toggleWatchlist({ id: hit.id, name: hit.name, symbol: hit.symbol, image: hit.thumb });
    setItems(next);
    setQuery("");
    setSearchResults([]);
  };

  const totalValue = useMemo(() => {
    return items.reduce((sum, i) => {
      const price = prices[i.id]?.usd || 0;
      const amount = portfolio[i.id] || 0;
      return sum + price * amount;
    }, 0);
  }, [items, prices, portfolio]);

  const exportData = () => {
    const data = items.map((i) => ({
      id: i.id,
      name: i.name,
      symbol: i.symbol,
      amount: portfolio[i.id] || 0,
      price_usd: prices[i.id]?.usd || 0,
      value_usd: (portfolio[i.id] || 0) * (prices[i.id]?.usd || 0),
      note: notes[i.id] || "",
    }));
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "watchlist.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Watchlist & Portfolio"
        subtitle="Track favorit tokens, simpan jumlah holdings, dan ekspor data"
        actions={
          <Button variant="outline" size="sm" onClick={exportData} disabled={items.length === 0}>
            <Download className="size-4 mr-1" /> Export
          </Button>
        }
      />

      <Card className="glass">
        <CardHeader>
          <CardTitle>Add token</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="relative">
            <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search tokens to add..."
              className="pl-9"
            />
          </div>
          {searchResults.length > 0 && (
            <div className="mt-2 rounded-lg border bg-card max-h-64 overflow-y-auto scrollbar-thin">
              {searchResults.slice(0, 10).map((s) => (
                <button
                  key={s.id}
                  onClick={() => add(s)}
                  className="flex items-center gap-3 w-full text-left p-2 hover:bg-accent text-sm"
                >
                  {s.thumb && <img src={s.thumb} alt="" className="size-6 rounded-full" />}
                  <span className="flex-1">{s.name} <span className="text-muted-foreground">({s.symbol.toUpperCase()})</span></span>
                </button>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="glass">
        <CardContent className="p-5">
          <div className="text-xs uppercase tracking-wide text-muted-foreground">Portfolio value</div>
          <div className="mt-2 text-3xl font-bold">{fmt.usd(totalValue, { compact: false, decimals: 2 })}</div>
          <div className="text-xs text-muted-foreground mt-1">{items.length} tokens watched</div>
        </CardContent>
      </Card>

      {items.length === 0 ? (
        <Card className="glass">
          <CardContent className="p-12 text-center text-muted-foreground">
            <Star className="size-10 mx-auto mb-3 text-muted-foreground/50" />
            <p>Watchlist kosong. Cari & tambahkan token di atas.</p>
          </CardContent>
        </Card>
      ) : (
        <Card className="glass">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b">
                  <tr className="text-left">
                    <th className="px-4 py-3">Token</th>
                    <th className="px-4 py-3 text-right">Price</th>
                    <th className="px-4 py-3 text-right">24h</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3 text-right">Value</th>
                    <th className="px-4 py-3">Note</th>
                    <th className="px-4 py-3"></th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((it) => {
                    const price = prices[it.id]?.usd || 0;
                    const ch = prices[it.id]?.usd_24h_change;
                    const amount = portfolio[it.id] || 0;
                    const value = price * amount;
                    return (
                      <tr key={it.id} className="border-b last:border-0">
                        <td className="px-4 py-3">
                          <Link to={`/token/${it.id}`} className="flex items-center gap-2 hover:text-primary">
                            {it.image && <img src={it.image} alt="" className="size-7 rounded-full" />}
                            <div>
                              <div className="font-medium">{it.name}</div>
                              <div className="text-xs text-muted-foreground">{it.symbol.toUpperCase()}</div>
                            </div>
                          </Link>
                        </td>
                        <td className="px-4 py-3 text-right">{fmt.usd(price)}</td>
                        <td className="px-4 py-3 text-right"><ChangeBadge value={ch} showIcon={false} /></td>
                        <td className="px-4 py-3">
                          <Input
                            value={amount || ""}
                            onChange={(e) => {
                              const n = Number(e.target.value) || 0;
                              setPortfolioAmount(it.id, n);
                              setPortfolio({ ...portfolio, [it.id]: n });
                            }}
                            type="number"
                            placeholder="0"
                            className="w-24 h-8"
                          />
                        </td>
                        <td className="px-4 py-3 text-right font-medium">{value > 0 ? fmt.usd(value) : "—"}</td>
                        <td className="px-4 py-3">
                          <Input
                            value={notes[it.id] || ""}
                            onChange={(e) => {
                              setNote(it.id, e.target.value);
                              setNotes({ ...notes, [it.id]: e.target.value });
                            }}
                            placeholder="Add note..."
                            className="h-8"
                          />
                        </td>
                        <td className="px-4 py-3">
                          <Button variant="ghost" size="icon" onClick={() => remove(it.id)} aria-label="Remove">
                            <Trash2 className="size-4 text-rose-500" />
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      <ResetButton onReset={() => { saveWatchlist([]); setItems([]); }} />
    </div>
  );
}

function ResetButton({ onReset }: { onReset: () => void }) {
  const [confirm, setConfirm] = useState(false);
  return (
    <div className="text-right">
      {confirm ? (
        <div className="inline-flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Reset all?</span>
          <Button size="sm" variant="destructive" onClick={() => { onReset(); setConfirm(false); }}>Confirm</Button>
          <Button size="sm" variant="outline" onClick={() => setConfirm(false)}>Cancel</Button>
        </div>
      ) : (
        <Button size="sm" variant="ghost" className="text-muted-foreground" onClick={() => setConfirm(true)}>
          Clear watchlist
        </Button>
      )}
    </div>
  );
}
