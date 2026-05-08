import { useEffect, useMemo, useState } from "react";
import { ArrowDownUp, ArrowLeftRight } from "lucide-react";
import { api, fmt } from "@/lib/api";
import PageHeader from "@/components/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import ChangeBadge from "@/components/ChangeBadge";

const POPULAR = [
  { id: "bitcoin", name: "Bitcoin", symbol: "BTC" },
  { id: "ethereum", name: "Ethereum", symbol: "ETH" },
  { id: "binancecoin", name: "BNB", symbol: "BNB" },
  { id: "solana", name: "Solana", symbol: "SOL" },
  { id: "ripple", name: "XRP", symbol: "XRP" },
  { id: "cardano", name: "Cardano", symbol: "ADA" },
  { id: "dogecoin", name: "Dogecoin", symbol: "DOGE" },
  { id: "tether", name: "Tether", symbol: "USDT" },
  { id: "usd-coin", name: "USD Coin", symbol: "USDC" },
  { id: "polkadot", name: "Polkadot", symbol: "DOT" },
];

const FIAT = ["usd", "eur", "idr", "gbp", "jpy", "btc", "eth"];

type PriceMap = Record<string, Record<string, number>>;

export default function Converter() {
  const [from, setFrom] = useState("ethereum");
  const [to, setTo] = useState("usd");
  const [amount, setAmount] = useState("1");
  const [prices, setPrices] = useState<PriceMap>({});

  useEffect(() => {
    const ids = POPULAR.map((p) => p.id).join(",");
    api<PriceMap>("/api/converter/price", { ids, vs_currencies: FIAT.concat(POPULAR.map((p) => p.id)).join(",") })
      .then(setPrices)
      .catch(() => undefined);
  }, []);

  const targetPrice = useMemo(() => {
    const fromPrices = prices[from];
    if (!fromPrices) return null;
    if (FIAT.includes(to.toLowerCase())) return fromPrices[to.toLowerCase()];
    if (POPULAR.find((p) => p.id === to)) {
      const usdFrom = fromPrices.usd;
      const usdTo = prices[to]?.usd;
      if (usdFrom && usdTo) return usdFrom / usdTo;
    }
    return null;
  }, [prices, from, to]);

  const result = (Number(amount) || 0) * (targetPrice || 0);
  const fromMeta = POPULAR.find((p) => p.id === from);

  const change = prices[from]?.usd_24h_change;

  return (
    <div className="space-y-6">
      <PageHeader title="Converter & Swap Simulator" subtitle="Convert crypto to fiat or other crypto with live rates" />

      <Card className="glass">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><ArrowLeftRight className="size-4" /> Convert</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-xs text-muted-foreground">From</label>
              <Select value={from} onValueChange={setFrom}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {POPULAR.map((p) => (
                    <SelectItem key={p.id} value={p.id}>{p.name} ({p.symbol})</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input value={amount} onChange={(e) => setAmount(e.target.value)} type="number" />
            </div>
            <div className="space-y-2">
              <label className="text-xs text-muted-foreground">To</label>
              <Select value={to} onValueChange={setTo}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {FIAT.map((f) => (
                    <SelectItem key={f} value={f}>{f.toUpperCase()}</SelectItem>
                  ))}
                  {POPULAR.filter((p) => p.id !== from).map((p) => (
                    <SelectItem key={p.id} value={p.id}>{p.symbol}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input
                value={result ? result.toFixed(6) : "0"}
                readOnly
              />
            </div>
          </div>
          <div className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
            <ArrowDownUp className="size-4" />
            1 {fromMeta?.symbol} ≈ {targetPrice ? targetPrice.toFixed(6) : "—"} {to.toUpperCase()}
            {change !== undefined && <span className="ml-2"><ChangeBadge value={change} /></span>}
          </div>
        </CardContent>
      </Card>

      <Card className="glass">
        <CardHeader>
          <CardTitle>Swap Simulator</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-muted-foreground">
          <p>
            Estimasi pertukaran ke USD untuk top 10 token. Tidak ada slippage atau biaya jaringan; gunakan sebagai referensi.
          </p>
          <SwapTable prices={prices} amount={Number(amount) || 0} from={from} />
        </CardContent>
      </Card>

      <Card className="glass">
        <CardHeader>
          <CardTitle>Quick rates (1 unit → USD)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {POPULAR.map((p) => {
              const usd = prices[p.id]?.usd;
              const ch = prices[p.id]?.usd_24h_change;
              return (
                <Button
                  key={p.id}
                  variant={from === p.id ? "default" : "outline"}
                  className="h-auto flex flex-col items-start py-3"
                  onClick={() => setFrom(p.id)}
                >
                  <div className="text-xs">{p.symbol}</div>
                  <div className="font-bold">{usd ? fmt.usd(usd) : "—"}</div>
                  {ch !== undefined && <ChangeBadge value={ch} className="text-[10px]" />}
                </Button>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function SwapTable({ prices, amount, from }: { prices: PriceMap; amount: number; from: string }) {
  const fromUsd = prices[from]?.usd || 0;
  const valueUsd = amount * fromUsd;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="border-b">
          <tr className="text-left">
            <th className="px-3 py-2">Token</th>
            <th className="px-3 py-2 text-right">Price (USD)</th>
            <th className="px-3 py-2 text-right">You receive</th>
            <th className="px-3 py-2 text-right">24h</th>
          </tr>
        </thead>
        <tbody>
          {POPULAR.filter((p) => p.id !== from).map((p) => {
            const usd = prices[p.id]?.usd || 0;
            const got = usd ? valueUsd / usd : 0;
            return (
              <tr key={p.id} className="border-b last:border-0">
                <td className="px-3 py-2 font-medium">{p.symbol}</td>
                <td className="px-3 py-2 text-right">{fmt.usd(usd)}</td>
                <td className="px-3 py-2 text-right">{got ? got.toFixed(6) : "—"}</td>
                <td className="px-3 py-2 text-right"><ChangeBadge value={prices[p.id]?.usd_24h_change} /></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
