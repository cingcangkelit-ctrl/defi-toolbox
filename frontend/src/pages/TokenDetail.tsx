import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Star, ExternalLink } from "lucide-react";
import { api, fmt } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import ChangeBadge from "@/components/ChangeBadge";
import PageHeader from "@/components/PageHeader";
import { isWatched, toggleWatchlist } from "@/lib/watchlist";

type Detail = {
  id: string;
  symbol: string;
  name: string;
  image: string;
  description: string;
  homepage: string;
  categories: string[];
  market_cap_rank: number;
  current_price: number;
  market_cap: number;
  total_volume: number;
  high_24h: number;
  low_24h: number;
  ath: number;
  ath_change_percentage: number;
  ath_date: string;
  atl: number;
  atl_change_percentage: number;
  atl_date: string;
  circulating_supply: number;
  total_supply: number;
  max_supply: number;
  price_change_24h: number;
  price_change_7d: number;
  price_change_30d: number;
  price_change_1y: number;
  tickers: {
    exchange: string;
    base: string;
    target: string;
    price_usd: number;
    volume_usd: number;
    trust_score?: string;
  }[];
};

type ChartData = { prices: [number, number][] };

const RANGES = [
  { v: "1", label: "24h" },
  { v: "7", label: "7d" },
  { v: "30", label: "30d" },
  { v: "90", label: "90d" },
  { v: "365", label: "1y" },
];

export default function TokenDetail() {
  const { id = "" } = useParams();
  const [detail, setDetail] = useState<Detail | null>(null);
  const [chart, setChart] = useState<ChartData | null>(null);
  const [range, setRange] = useState("7");
  const [amount, setAmount] = useState("1");
  const [watched, setWatched] = useState(false);

  useEffect(() => {
    setDetail(null);
    api<Detail>(`/api/tokens/${id}`).then(setDetail).catch(() => undefined);
    setWatched(isWatched(id));
  }, [id]);

  useEffect(() => {
    api<ChartData>(`/api/tokens/${id}/chart`, { days: range })
      .then(setChart)
      .catch(() => undefined);
  }, [id, range]);

  const chartData = (chart?.prices || []).map(([t, p]) => ({
    time: t,
    price: p,
  }));

  const numAmount = Number(amount) || 0;
  const usd = numAmount * (detail?.current_price || 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title={detail ? `${detail.name} (${detail.symbol.toUpperCase()})` : "Loading..."}
        subtitle={detail ? `Rank #${detail.market_cap_rank ?? "—"}` : ""}
        actions={
          detail ? (
            <Button
              variant={watched ? "default" : "outline"}
              size="sm"
              onClick={() => {
                toggleWatchlist({ id: detail.id, name: detail.name, symbol: detail.symbol, image: detail.image });
                setWatched((w) => !w);
              }}
            >
              <Star className={`size-4 mr-1 ${watched ? "fill-current" : ""}`} />
              {watched ? "Watching" : "Add to Watchlist"}
            </Button>
          ) : null
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="glass lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {detail?.image && <img src={detail.image} alt="" className="size-10 rounded-full" />}
              <div>
                <div className="text-2xl font-bold">{detail ? fmt.usd(detail.current_price) : <Skeleton className="h-7 w-32" />}</div>
                <div className="flex gap-3 text-sm">
                  <ChangeBadge value={detail?.price_change_24h} />
                  <span className="text-muted-foreground">24h</span>
                </div>
              </div>
            </div>
            <Tabs value={range} onValueChange={setRange}>
              <TabsList>
                {RANGES.map((r) => (
                  <TabsTrigger key={r.v} value={r.v}>{r.label}</TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          </CardHeader>
          <CardContent>
            <div className="h-72">
              {chartData.length === 0 ? (
                <Skeleton className="h-full w-full" />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData}>
                    <defs>
                      <linearGradient id="priceGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="hsl(var(--chart-1))" stopOpacity={0.4} />
                        <stop offset="100%" stopColor="hsl(var(--chart-1))" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 3" vertical={false} />
                    <XAxis
                      dataKey="time"
                      tickFormatter={(v) => new Date(v).toLocaleDateString()}
                      tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                      stroke="hsl(var(--border))"
                      minTickGap={40}
                    />
                    <YAxis
                      domain={["auto", "auto"]}
                      tickFormatter={(v) => fmt.usd(v as number, { decimals: 2 })}
                      tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                      stroke="hsl(var(--border))"
                      width={70}
                    />
                    <Tooltip
                      contentStyle={{
                        background: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: 8,
                      }}
                      formatter={(v: number) => [fmt.usd(v), "Price"]}
                      labelFormatter={(v) => new Date(v as number).toLocaleString()}
                    />
                    <Area
                      type="monotone"
                      dataKey="price"
                      stroke="hsl(var(--chart-1))"
                      strokeWidth={2}
                      fill="url(#priceGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="glass">
          <CardHeader>
            <CardTitle>Quick Stats</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <Row label="Market Cap" value={detail ? fmt.usd(detail.market_cap, { compact: true }) : "—"} />
            <Row label="24h Volume" value={detail ? fmt.usd(detail.total_volume, { compact: true }) : "—"} />
            <Row label="24h High" value={detail ? fmt.usd(detail.high_24h) : "—"} />
            <Row label="24h Low" value={detail ? fmt.usd(detail.low_24h) : "—"} />
            <Row label="ATH" value={detail ? fmt.usd(detail.ath) : "—"} extra={<ChangeBadge value={detail?.ath_change_percentage} />} />
            <Row label="ATL" value={detail ? fmt.usd(detail.atl) : "—"} extra={<ChangeBadge value={detail?.atl_change_percentage} />} />
            <Row label="Circulating" value={detail ? fmt.num(detail.circulating_supply, { compact: true }) : "—"} />
            <Row label="Total Supply" value={detail ? fmt.num(detail.total_supply, { compact: true }) : "—"} />
            <Row label="Max Supply" value={detail?.max_supply ? fmt.num(detail.max_supply, { compact: true }) : "—"} />
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="glass">
          <CardHeader>
            <CardTitle>Price Converter</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3 items-end">
              <div>
                <label className="text-xs text-muted-foreground">{detail?.symbol.toUpperCase() ?? "Token"}</label>
                <Input value={amount} onChange={(e) => setAmount(e.target.value)} type="number" />
              </div>
              <div>
                <label className="text-xs text-muted-foreground">USD</label>
                <Input value={usd ? usd.toFixed(2) : "0"} readOnly />
              </div>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
              {[1, 10, 100].map((n) => (
                <Button key={n} variant="outline" size="sm" onClick={() => setAmount(String(n))}>
                  {n} {detail?.symbol.toUpperCase()}
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="glass">
          <CardHeader>
            <CardTitle>Performance</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-3 text-sm">
            <PerfRow label="24h" value={detail?.price_change_24h} />
            <PerfRow label="7d" value={detail?.price_change_7d} />
            <PerfRow label="30d" value={detail?.price_change_30d} />
            <PerfRow label="1y" value={detail?.price_change_1y} />
          </CardContent>
        </Card>
      </div>

      <Card className="glass">
        <CardHeader>
          <CardTitle>About {detail?.name}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {detail ? (
            <>
              <p
                className="text-sm text-muted-foreground leading-relaxed"
                dangerouslySetInnerHTML={{ __html: detail.description || "No description available." }}
              />
              <div className="flex flex-wrap gap-2">
                {(detail.categories || []).slice(0, 6).map((c) => (
                  <Badge key={c} variant="secondary">{c}</Badge>
                ))}
              </div>
              {detail.homepage && (
                <a
                  href={detail.homepage}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-sm text-primary hover:underline"
                >
                  Visit website <ExternalLink className="size-3" />
                </a>
              )}
            </>
          ) : (
            <Skeleton className="h-24" />
          )}
        </CardContent>
      </Card>

      <Card className="glass">
        <CardHeader>
          <CardTitle>Top Markets</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b">
                <tr className="text-left">
                  <th className="px-4 py-3">Exchange</th>
                  <th className="px-4 py-3">Pair</th>
                  <th className="px-4 py-3 text-right">Price (USD)</th>
                  <th className="px-4 py-3 text-right">Volume (USD)</th>
                </tr>
              </thead>
              <tbody>
                {(detail?.tickers || []).map((t, i) => (
                  <tr key={i} className="border-b last:border-0 hover:bg-accent/30">
                    <td className="px-4 py-3 font-medium">{t.exchange}</td>
                    <td className="px-4 py-3 text-muted-foreground">{t.base}/{t.target}</td>
                    <td className="px-4 py-3 text-right">{fmt.usd(t.price_usd)}</td>
                    <td className="px-4 py-3 text-right">{fmt.usd(t.volume_usd, { compact: true })}</td>
                  </tr>
                ))}
                {!detail && (
                  <tr><td colSpan={4} className="p-6"><Skeleton className="h-20" /></td></tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function Row({ label, value, extra }: { label: string; value: string; extra?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2 border-b last:border-0 pb-2 last:pb-0">
      <span className="text-muted-foreground">{label}</span>
      <span className="flex items-center gap-2 font-medium">{value} {extra}</span>
    </div>
  );
}

function PerfRow({ label, value }: { label: string; value: number | undefined }) {
  return (
    <div className="rounded-lg border p-3 bg-card/30">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-1"><ChangeBadge value={value} /></div>
    </div>
  );
}
