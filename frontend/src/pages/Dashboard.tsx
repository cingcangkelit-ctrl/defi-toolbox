import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bitcoin, DollarSign, Globe, Activity, Sparkles, Flame, Coins } from "lucide-react";
import { api, fmt } from "@/lib/api";
import PageHeader from "@/components/PageHeader";
import StatCard from "@/components/StatCard";
import ChangeBadge from "@/components/ChangeBadge";
import Sparkline from "@/components/Sparkline";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

type Overview = {
  total_market_cap_usd: number;
  total_volume_usd: number;
  btc_dominance: number;
  eth_dominance: number;
  active_cryptocurrencies: number;
  markets: number;
  market_cap_change_24h: number;
  fear_greed: { value: number; classification: string };
};

type TopCoin = {
  id: string;
  name: string;
  symbol: string;
  image: string;
  current_price: number;
  market_cap: number;
  price_change_24h: number;
  sparkline: number[];
};

type TrendingCoin = {
  id: string;
  name: string;
  symbol: string;
  small: string;
  market_cap_rank?: number;
};

type GLItem = {
  id: string;
  name: string;
  symbol: string;
  image: string;
  current_price: number;
  price_change_24h: number;
};

export default function Dashboard() {
  const [overview, setOverview] = useState<Overview | null>(null);
  const [top, setTop] = useState<TopCoin[]>([]);
  const [trending, setTrending] = useState<TrendingCoin[]>([]);
  const [gl, setGl] = useState<{ gainers: GLItem[]; losers: GLItem[] }>({ gainers: [], losers: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.all([
      api<Overview>("/api/market/overview"),
      api<TopCoin[]>("/api/market/top-coins"),
      api<{ coins: TrendingCoin[] }>("/api/market/trending"),
      api<{ gainers: GLItem[]; losers: GLItem[] }>("/api/market/gainers-losers"),
    ])
      .then(([ov, tp, tr, glr]) => {
        if (cancelled) return;
        setOverview(ov);
        setTop(tp);
        setTrending(tr.coins || []);
        setGl(glr);
      })
      .catch(() => undefined)
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, []);

  const fng = overview?.fear_greed;
  const fngColor =
    !fng ? "" :
    fng.value < 25 ? "text-rose-500" :
    fng.value < 45 ? "text-amber-500" :
    fng.value < 55 ? "text-yellow-500" :
    fng.value < 75 ? "text-emerald-500" : "text-emerald-400";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Market Dashboard"
        subtitle="Realtime crypto & DeFi snapshot"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Market Cap"
          value={overview ? fmt.usd(overview.total_market_cap_usd, { compact: true }) : null}
          change={overview?.market_cap_change_24h}
          icon={Globe}
          loading={loading}
        />
        <StatCard
          label="24h Volume"
          value={overview ? fmt.usd(overview.total_volume_usd, { compact: true }) : null}
          icon={Activity}
          loading={loading}
        />
        <StatCard
          label="BTC Dominance"
          value={overview ? `${overview.btc_dominance.toFixed(2)}%` : null}
          hint={overview ? `ETH ${overview.eth_dominance.toFixed(1)}%` : ""}
          icon={Bitcoin}
          loading={loading}
        />
        <Card className="glass">
          <CardContent className="p-5">
            <div className="flex items-start justify-between gap-2">
              <div className="text-xs uppercase tracking-wide text-muted-foreground">Fear & Greed</div>
              <Sparkles className="size-4 text-muted-foreground" />
            </div>
            {loading ? (
              <Skeleton className="mt-3 h-7 w-24" />
            ) : (
              <>
                <div className={`mt-3 text-2xl font-bold ${fngColor}`}>{fng?.value ?? "—"}</div>
                <div className="text-xs text-muted-foreground mt-1">{fng?.classification ?? "—"}</div>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="glass">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2"><Coins className="size-4" /> Top Coins</CardTitle>
          <Link to="/tokens" className="text-xs text-primary hover:underline">View all</Link>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {(loading ? Array.from({ length: 6 }) : top.slice(0, 9)).map((c, i) => {
              if (loading || !c) return <Skeleton key={i} className="h-20" />;
              const coin = c as TopCoin;
              return (
                <Link
                  key={coin.id}
                  to={`/token/${coin.id}`}
                  className="flex items-center gap-3 rounded-xl border bg-card/40 hover:bg-accent transition-colors p-3"
                >
                  <img src={coin.image} alt={coin.symbol} className="size-9 rounded-full" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold truncate">{coin.symbol.toUpperCase()}</span>
                      <span className="text-xs text-muted-foreground truncate">{coin.name}</span>
                    </div>
                    <div className="flex items-center gap-3 text-sm">
                      <span>{fmt.usd(coin.current_price)}</span>
                      <ChangeBadge value={coin.price_change_24h} />
                    </div>
                  </div>
                  <div className="w-24 h-10 hidden sm:block">
                    <Sparkline data={coin.sparkline} positive={coin.price_change_24h >= 0} height={40} />
                  </div>
                </Link>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <GLList title="Top Gainers (24h)" items={gl.gainers} loading={loading} icon={Flame} />
        <GLList title="Top Losers (24h)" items={gl.losers} loading={loading} icon={DollarSign} />
      </div>

      <Card className="glass">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Sparkles className="size-4" /> Trending</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-3 overflow-x-auto scrollbar-thin pb-2">
            {(loading ? Array.from({ length: 8 }) : trending).map((c, i) => {
              if (loading || !c) return <Skeleton key={i} className="h-24 w-44 shrink-0" />;
              const coin = c as TrendingCoin;
              return (
                <Link
                  key={coin.id}
                  to={`/token/${coin.id}`}
                  className="shrink-0 w-44 rounded-xl border bg-card/40 hover:bg-accent transition-colors p-3"
                >
                  <div className="flex items-center gap-2">
                    <img src={coin.small} alt="" className="size-7 rounded-full" />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold truncate">{coin.symbol.toUpperCase()}</div>
                      <div className="text-xs text-muted-foreground truncate">{coin.name}</div>
                    </div>
                  </div>
                  {coin.market_cap_rank && (
                    <Badge variant="secondary" className="mt-3 text-xs">#{coin.market_cap_rank}</Badge>
                  )}
                </Link>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function GLList({
  title,
  items,
  loading,
  icon: Icon,
}: {
  title: string;
  items: GLItem[];
  loading: boolean;
  icon: React.ComponentType<{ className?: string }>;
}) {
  return (
    <Card className="glass">
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Icon className="size-4" /> {title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {(loading ? Array.from({ length: 5 }) : items.slice(0, 8)).map((item, i) => {
            if (loading || !item) return <Skeleton key={i} className="h-10" />;
            const it = item as GLItem;
            return (
              <Link
                key={it.id}
                to={`/token/${it.id}`}
                className="flex items-center gap-3 rounded-lg p-2 hover:bg-accent transition-colors"
              >
                <img src={it.image} alt="" className="size-7 rounded-full" />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate">{it.name}</div>
                  <div className="text-xs text-muted-foreground">{it.symbol.toUpperCase()}</div>
                </div>
                <div className="text-sm font-medium">{fmt.usd(it.current_price)}</div>
                <ChangeBadge value={it.price_change_24h} className="w-24 justify-end" />
              </Link>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
