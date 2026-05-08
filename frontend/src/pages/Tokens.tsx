import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Search, ChevronUp, ChevronDown } from "lucide-react";
import { api, fmt } from "@/lib/api";
import PageHeader from "@/components/PageHeader";
import ChangeBadge from "@/components/ChangeBadge";
import Sparkline from "@/components/Sparkline";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { TableSkeleton } from "@/components/LoadingState";

type Token = {
  id: string;
  symbol: string;
  name: string;
  image: string;
  current_price: number;
  market_cap: number;
  market_cap_rank: number;
  total_volume: number;
  price_change_1h: number;
  price_change_24h: number;
  price_change_7d: number;
  sparkline: number[];
};

type SortKey = "rank" | "price" | "1h" | "24h" | "7d" | "marketcap" | "volume";

export default function Tokens() {
  const [page, setPage] = useState(1);
  const [tokens, setTokens] = useState<Token[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortKey>("rank");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api<Token[]>("/api/tokens", { page, per_page: 100 })
      .then((d) => {
        if (!cancelled) setTokens(d);
      })
      .catch(() => undefined)
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [page]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = tokens;
    if (q) {
      list = list.filter(
        (t) =>
          t.name.toLowerCase().includes(q) ||
          t.symbol.toLowerCase().includes(q),
      );
    }
    const dir = sortDir === "asc" ? 1 : -1;
    const key: keyof Token =
      sortBy === "rank"
        ? "market_cap_rank"
        : sortBy === "price"
        ? "current_price"
        : sortBy === "1h"
        ? "price_change_1h"
        : sortBy === "24h"
        ? "price_change_24h"
        : sortBy === "7d"
        ? "price_change_7d"
        : sortBy === "marketcap"
        ? "market_cap"
        : "total_volume";
    return [...list].sort((a, b) => {
      const av = (a[key] ?? 0) as number;
      const bv = (b[key] ?? 0) as number;
      return (av - bv) * dir;
    });
  }, [tokens, query, sortBy, sortDir]);

  const toggleSort = (k: SortKey) => {
    if (k === sortBy) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortBy(k);
      setSortDir(k === "rank" ? "asc" : "desc");
    }
  };

  const Th = ({ k, label, className }: { k: SortKey; label: string; className?: string }) => (
    <button
      onClick={() => toggleSort(k)}
      className={`flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground ${className || ""}`}
    >
      {label}
      {sortBy === k &&
        (sortDir === "asc" ? <ChevronUp className="size-3" /> : <ChevronDown className="size-3" />)}
    </button>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Token Explorer"
        subtitle="Browse cryptocurrencies by market cap, volume and 7-day trend"
        actions={
          <div className="relative">
            <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search token..."
              className="pl-9 w-64"
            />
          </div>
        }
      />

      <Card className="glass">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b">
                <tr className="text-left">
                  <th className="px-4 py-3"><Th k="rank" label="#" /></th>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3 text-right"><Th k="price" label="Price" className="ml-auto" /></th>
                  <th className="px-4 py-3 text-right hidden md:table-cell"><Th k="1h" label="1h%" className="ml-auto" /></th>
                  <th className="px-4 py-3 text-right"><Th k="24h" label="24h%" className="ml-auto" /></th>
                  <th className="px-4 py-3 text-right hidden md:table-cell"><Th k="7d" label="7d%" className="ml-auto" /></th>
                  <th className="px-4 py-3 text-right hidden lg:table-cell"><Th k="marketcap" label="Market Cap" className="ml-auto" /></th>
                  <th className="px-4 py-3 text-right hidden lg:table-cell"><Th k="volume" label="Volume" className="ml-auto" /></th>
                  <th className="px-4 py-3 text-right hidden xl:table-cell">7d</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={9} className="p-4"><TableSkeleton rows={10} /></td></tr>
                ) : filtered.length === 0 ? (
                  <tr><td colSpan={9} className="p-8 text-center text-muted-foreground">No tokens found</td></tr>
                ) : (
                  filtered.map((t) => (
                    <tr key={t.id} className="border-b last:border-0 hover:bg-accent/40">
                      <td className="px-4 py-3 text-muted-foreground">{t.market_cap_rank ?? "—"}</td>
                      <td className="px-4 py-3">
                        <Link to={`/token/${t.id}`} className="flex items-center gap-3 hover:text-primary">
                          <img src={t.image} alt={t.symbol} className="size-7 rounded-full" />
                          <div className="min-w-0">
                            <div className="font-medium truncate">{t.name}</div>
                            <div className="text-xs text-muted-foreground uppercase">{t.symbol}</div>
                          </div>
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-right font-medium">{fmt.usd(t.current_price)}</td>
                      <td className="px-4 py-3 text-right hidden md:table-cell"><ChangeBadge value={t.price_change_1h} showIcon={false} /></td>
                      <td className="px-4 py-3 text-right"><ChangeBadge value={t.price_change_24h} showIcon={false} /></td>
                      <td className="px-4 py-3 text-right hidden md:table-cell"><ChangeBadge value={t.price_change_7d} showIcon={false} /></td>
                      <td className="px-4 py-3 text-right hidden lg:table-cell">{fmt.usd(t.market_cap, { compact: true })}</td>
                      <td className="px-4 py-3 text-right hidden lg:table-cell">{fmt.usd(t.total_volume, { compact: true })}</td>
                      <td className="px-4 py-3 hidden xl:table-cell">
                        <div className="w-32 h-10 ml-auto">
                          <Sparkline data={t.sparkline} positive={(t.price_change_7d ?? 0) >= 0} height={40} />
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between p-4 border-t">
            <div className="text-xs text-muted-foreground">Page {page}</div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
                Previous
              </Button>
              <Button variant="outline" size="sm" onClick={() => setPage((p) => p + 1)}>
                Next
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
