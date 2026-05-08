import { useEffect, useState } from "react";
import { Network } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api, fmt } from "@/lib/api";
import PageHeader from "@/components/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

type Chain = {
  name: string;
  tvl: number;
  tokenSymbol: string;
  gecko_id: string;
  chainId: number;
  protocol_count: number;
};

export default function Chains() {
  const [chains, setChains] = useState<Chain[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api<Chain[]>("/api/chains").then(setChains).finally(() => setLoading(false));
  }, []);

  const totalTvl = chains.reduce((s, c) => s + (c.tvl || 0), 0);
  const top10 = chains.slice(0, 10);

  return (
    <div className="space-y-6">
      <PageHeader title="Chain Comparison" subtitle="Compare blockchain networks by TVL & ecosystem size" />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="glass">
          <CardContent className="p-5">
            <div className="text-xs uppercase tracking-wide text-muted-foreground">Total TVL</div>
            <div className="mt-2 text-2xl font-bold">{fmt.usd(totalTvl, { compact: true })}</div>
          </CardContent>
        </Card>
        <Card className="glass">
          <CardContent className="p-5">
            <div className="text-xs uppercase tracking-wide text-muted-foreground">Chains tracked</div>
            <div className="mt-2 text-2xl font-bold">{chains.length}</div>
          </CardContent>
        </Card>
        <Card className="glass">
          <CardContent className="p-5">
            <div className="text-xs uppercase tracking-wide text-muted-foreground">Total protocols</div>
            <div className="mt-2 text-2xl font-bold">{chains.reduce((s, c) => s + c.protocol_count, 0)}</div>
          </CardContent>
        </Card>
      </div>

      <Card className="glass">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Network className="size-4" /> Top 10 chains by TVL</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-72">
            {loading ? (
              <Skeleton className="h-full w-full" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={top10}>
                  <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} stroke="hsl(var(--border))" />
                  <YAxis
                    tickFormatter={(v) => fmt.usd(v as number, { compact: true })}
                    tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                    stroke="hsl(var(--border))"
                    width={70}
                  />
                  <Tooltip
                    contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }}
                    formatter={(v: number) => fmt.usd(v, { compact: true })}
                  />
                  <Bar dataKey="tvl" fill="hsl(var(--chart-2))" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </CardContent>
      </Card>

      <Card className="glass">
        <CardHeader>
          <CardTitle>All chains</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b">
                <tr className="text-left">
                  <th className="px-4 py-3">#</th>
                  <th className="px-4 py-3">Chain</th>
                  <th className="px-4 py-3">Token</th>
                  <th className="px-4 py-3 text-right">TVL</th>
                  <th className="px-4 py-3 text-right">Protocols</th>
                  <th className="px-4 py-3 text-right hidden md:table-cell">% share</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  Array.from({ length: 10 }).map((_, i) => (
                    <tr key={i}><td colSpan={6} className="p-3"><Skeleton className="h-8" /></td></tr>
                  ))
                ) : (
                  chains.map((c, i) => (
                    <tr key={c.name} className="border-b last:border-0 hover:bg-accent/30">
                      <td className="px-4 py-3 text-muted-foreground">{i + 1}</td>
                      <td className="px-4 py-3 font-medium">{c.name}</td>
                      <td className="px-4 py-3"><Badge variant="outline">{c.tokenSymbol || "—"}</Badge></td>
                      <td className="px-4 py-3 text-right font-medium">{fmt.usd(c.tvl, { compact: true })}</td>
                      <td className="px-4 py-3 text-right">{c.protocol_count}</td>
                      <td className="px-4 py-3 text-right hidden md:table-cell">{totalTvl ? ((c.tvl / totalTvl) * 100).toFixed(2) : "0"}%</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
