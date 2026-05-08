import { useEffect, useState } from "react";
import { Fuel, Zap, Coins, Image as ImageIcon, FileCode, ArrowLeftRight } from "lucide-react";
import { api, fmt } from "@/lib/api";
import PageHeader from "@/components/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type Gas = {
  safe: number;
  average: number;
  fast: number;
  base_fee: number;
  last_block: string;
  eth_price_usd: number;
  estimates: Record<string, { eth: number; usd: number }>;
};

type GasHist = { ts: number; safe: number; average: number; fast: number }[];

const TX_TYPES = [
  { key: "transfer", label: "ETH Transfer", icon: ArrowLeftRight },
  { key: "erc20_transfer", label: "ERC-20 Transfer", icon: Coins },
  { key: "swap", label: "Token Swap", icon: ArrowLeftRight },
  { key: "nft_mint", label: "NFT Mint", icon: ImageIcon },
  { key: "contract_deploy", label: "Contract Deploy", icon: FileCode },
];

export default function Gas() {
  const [gas, setGas] = useState<Gas | null>(null);
  const [history, setHistory] = useState<GasHist>([]);

  useEffect(() => {
    const tick = () => {
      api<Gas>("/api/gas/current").then(setGas).catch(() => undefined);
      api<GasHist>("/api/gas/history").then(setHistory).catch(() => undefined);
    };
    tick();
    const i = setInterval(tick, 15000);
    return () => clearInterval(i);
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader title="Gas Tracker" subtitle="Live Ethereum gas price & transaction cost estimator" />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <GasBox label="Slow" value={gas?.safe} subtitle="Safe / cheap" color="text-emerald-500" icon={Fuel} />
        <GasBox label="Average" value={gas?.average} subtitle="Recommended" color="text-amber-500" icon={Fuel} />
        <GasBox label="Fast" value={gas?.fast} subtitle="Priority" color="text-rose-500" icon={Zap} />
      </div>

      <Card className="glass">
        <CardHeader>
          <CardTitle>Gas Trend</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={history.map((h) => ({ ...h, t: new Date(h.ts * 1000).toLocaleTimeString() }))}>
                <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="t" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} stroke="hsl(var(--border))" minTickGap={40} />
                <YAxis
                  tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                  stroke="hsl(var(--border))"
                  width={50}
                  tickFormatter={(v) => `${v} gwei`}
                />
                <Tooltip
                  contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }}
                />
                <Line type="monotone" dataKey="safe" stroke="hsl(var(--chart-2))" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="average" stroke="hsl(var(--chart-3))" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="fast" stroke="hsl(var(--destructive))" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 text-xs text-muted-foreground flex flex-wrap gap-4">
            <span className="flex items-center gap-2"><span className="size-2 rounded-full bg-[hsl(var(--chart-2))]" /> Slow</span>
            <span className="flex items-center gap-2"><span className="size-2 rounded-full bg-[hsl(var(--chart-3))]" /> Avg</span>
            <span className="flex items-center gap-2"><span className="size-2 rounded-full bg-[hsl(var(--destructive))]" /> Fast</span>
          </div>
        </CardContent>
      </Card>

      <Card className="glass">
        <CardHeader>
          <CardTitle>Cost Estimates (Average gas price)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {TX_TYPES.map((t) => {
              const est = gas?.estimates?.[t.key];
              const Icon = t.icon;
              return (
                <div key={t.key} className="rounded-xl border bg-card/40 p-4">
                  <Icon className="size-4 text-muted-foreground" />
                  <div className="mt-2 text-sm font-medium">{t.label}</div>
                  <div className="text-xl font-bold mt-2">{est ? `${est.eth.toFixed(4)} ETH` : "—"}</div>
                  <div className="text-xs text-muted-foreground">{est ? fmt.usd(est.usd) : "—"}</div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <Card className="glass">
        <CardHeader>
          <CardTitle>Tips</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2">
          <p>• Gas paling murah biasanya pada akhir pekan dan jam tenang (UTC 00:00–06:00).</p>
          <p>• Gunakan opsi "Slow" untuk transaksi yang tidak terburu-buru, "Fast" untuk arbitrase atau mint NFT yang sensitif waktu.</p>
          <p>• Layer-2 seperti Arbitrum/Optimism/Base bisa memangkas biaya hingga 90% untuk transfer ERC-20.</p>
        </CardContent>
      </Card>
    </div>
  );
}

function GasBox({
  label,
  value,
  subtitle,
  color,
  icon: Icon,
}: {
  label: string;
  value?: number | null;
  subtitle: string;
  color: string;
  icon: React.ComponentType<{ className?: string }>;
}) {
  return (
    <Card className="glass">
      <CardContent className="p-5">
        <div className="flex items-center justify-between">
          <div className="text-xs uppercase tracking-wide text-muted-foreground">{label}</div>
          <Icon className={`size-4 ${color}`} />
        </div>
        <div className={`mt-3 text-3xl font-bold ${color}`}>{value !== null && value !== undefined ? value.toFixed(1) : "—"}</div>
        <div className="text-xs text-muted-foreground">gwei • {subtitle}</div>
      </CardContent>
    </Card>
  );
}
