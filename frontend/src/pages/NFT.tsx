import { useEffect, useState } from "react";
import { ImageIcon } from "lucide-react";
import { api, fmt } from "@/lib/api";
import PageHeader from "@/components/PageHeader";
import ChangeBadge from "@/components/ChangeBadge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

type NFTItem = {
  id: string;
  name: string;
  symbol: string;
  image: string;
  asset_platform_id: string;
  floor_price: number;
  floor_price_native: number;
  native_currency_symbol: string;
  h24_volume: number;
  market_cap: number;
  h24_volume_change: number;
  floor_price_change: number;
  total_supply: number;
};

export default function NFT() {
  const [items, setItems] = useState<NFTItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api<NFTItem[]>("/api/nft/trending").then(setItems).finally(() => setLoading(false));
  }, []);

  const totalVolume = items.reduce((sum, i) => sum + (i.h24_volume || 0), 0);
  const totalMarketCap = items.reduce((sum, i) => sum + (i.market_cap || 0), 0);

  return (
    <div className="space-y-6">
      <PageHeader title="NFT Explorer" subtitle="Trending NFT collections by 24h volume" />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="glass">
          <CardContent className="p-5">
            <div className="text-xs uppercase tracking-wide text-muted-foreground">Collections tracked</div>
            <div className="mt-2 text-2xl font-bold">{items.length}</div>
          </CardContent>
        </Card>
        <Card className="glass">
          <CardContent className="p-5">
            <div className="text-xs uppercase tracking-wide text-muted-foreground">24h volume (USD)</div>
            <div className="mt-2 text-2xl font-bold">{fmt.usd(totalVolume, { compact: true })}</div>
          </CardContent>
        </Card>
        <Card className="glass">
          <CardContent className="p-5">
            <div className="text-xs uppercase tracking-wide text-muted-foreground">Combined market cap</div>
            <div className="mt-2 text-2xl font-bold">{fmt.usd(totalMarketCap, { compact: true })}</div>
          </CardContent>
        </Card>
      </div>

      <Card className="glass">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><ImageIcon className="size-4" /> Trending collections</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {(loading ? Array.from({ length: 8 }) : items.slice(0, 30)).map((it, i) => {
              if (loading || !it) return <Skeleton key={i} className="h-44" />;
              const item = it as NFTItem;
              return (
                <div key={item.id} className="rounded-xl border bg-card/40 p-4 flex flex-col gap-3">
                  <div className="flex items-center gap-3">
                    {item.image ? (
                      <img src={item.image} alt={item.name} className="size-12 rounded-lg" />
                    ) : (
                      <div className="size-12 rounded-lg bg-muted flex items-center justify-center"><ImageIcon className="size-5 text-muted-foreground" /></div>
                    )}
                    <div className="min-w-0">
                      <div className="font-semibold truncate">{item.name}</div>
                      <div className="text-xs text-muted-foreground truncate">{(item.symbol || "").toUpperCase()}</div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <Cell label="Floor" value={fmt.usd(item.floor_price)} change={item.floor_price_change} />
                    <Cell label="Volume 24h" value={fmt.usd(item.h24_volume, { compact: true })} change={item.h24_volume_change} />
                  </div>
                  <div className="flex flex-wrap gap-1 mt-auto pt-1">
                    {item.asset_platform_id && <Badge variant="secondary">{item.asset_platform_id}</Badge>}
                    {item.total_supply && <Badge variant="outline">{fmt.num(item.total_supply, { compact: true })} items</Badge>}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function Cell({ label, value, change }: { label: string; value: string; change?: number }) {
  return (
    <div className="rounded-lg border bg-background/40 p-2">
      <div className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="text-sm font-medium">{value}</div>
      {change !== undefined && <ChangeBadge value={change} showIcon={false} className="text-[11px]" />}
    </div>
  );
}
