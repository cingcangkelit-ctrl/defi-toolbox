import { useEffect, useMemo, useState } from "react";
import { TrendingUp, ShieldAlert } from "lucide-react";
import { api, fmt } from "@/lib/api";
import PageHeader from "@/components/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type Pool = {
  pool: string;
  project: string;
  chain: string;
  symbol: string;
  tvlUsd: number;
  apy: number;
  apyBase?: number;
  apyReward?: number;
  stablecoin: boolean;
  ilRisk?: string;
  exposure?: string;
};

export default function Yields() {
  const [pools, setPools] = useState<Pool[]>([]);
  const [loading, setLoading] = useState(true);
  const [chain, setChain] = useState("all");
  const [stable, setStable] = useState("all");
  const [query, setQuery] = useState("");
  const [minTvl, setMinTvl] = useState("1000000");

  useEffect(() => {
    setLoading(true);
    api<Pool[]>("/api/defi/yields", { limit: 200 })
      .then(setPools)
      .finally(() => setLoading(false));
  }, []);

  const chains = useMemo(() => {
    const s = new Set<string>();
    pools.forEach((p) => p.chain && s.add(p.chain));
    return Array.from(s).sort();
  }, [pools]);

  const filtered = useMemo(() => {
    const tvl = Number(minTvl) || 0;
    return pools.filter((p) => {
      if (chain !== "all" && p.chain !== chain) return false;
      if (stable === "stable" && !p.stablecoin) return false;
      if (stable === "non" && p.stablecoin) return false;
      if (query && !`${p.project} ${p.symbol}`.toLowerCase().includes(query.toLowerCase())) return false;
      if ((p.tvlUsd || 0) < tvl) return false;
      return true;
    });
  }, [pools, chain, stable, query, minTvl]);

  const riskBadge = (p: Pool) => {
    if (p.ilRisk === "yes") return <Badge variant="destructive" className="text-xs">IL Risk</Badge>;
    if (p.stablecoin) return <Badge variant="secondary" className="text-xs">Stable</Badge>;
    return <Badge variant="outline" className="text-xs">Standard</Badge>;
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Yield Finder" subtitle="Top DeFi pools by APY across chains" />

      <Card className="glass">
        <CardHeader className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <CardTitle className="flex items-center gap-2"><TrendingUp className="size-4" /> Yields</CardTitle>
          <div className="flex flex-wrap gap-2">
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Project / token" className="w-48" />
            <Select value={chain} onValueChange={setChain}>
              <SelectTrigger className="w-36"><SelectValue placeholder="Chain" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All chains</SelectItem>
                {chains.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={stable} onValueChange={setStable}>
              <SelectTrigger className="w-36"><SelectValue placeholder="Type" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All types</SelectItem>
                <SelectItem value="stable">Stablecoin</SelectItem>
                <SelectItem value="non">Non-stable</SelectItem>
              </SelectContent>
            </Select>
            <Select value={minTvl} onValueChange={setMinTvl}>
              <SelectTrigger className="w-36"><SelectValue placeholder="Min TVL" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="0">Any TVL</SelectItem>
                <SelectItem value="1000000">$1M+</SelectItem>
                <SelectItem value="10000000">$10M+</SelectItem>
                <SelectItem value="100000000">$100M+</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b">
                <tr className="text-left">
                  <th className="px-4 py-3">Project</th>
                  <th className="px-4 py-3">Pool</th>
                  <th className="px-4 py-3">Chain</th>
                  <th className="px-4 py-3 text-right">APY</th>
                  <th className="px-4 py-3 text-right hidden lg:table-cell">Base</th>
                  <th className="px-4 py-3 text-right hidden lg:table-cell">Reward</th>
                  <th className="px-4 py-3 text-right">TVL</th>
                  <th className="px-4 py-3">Risk</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  Array.from({ length: 10 }).map((_, i) => (
                    <tr key={i}><td colSpan={8} className="p-3"><Skeleton className="h-8" /></td></tr>
                  ))
                ) : filtered.length === 0 ? (
                  <tr><td colSpan={8} className="p-8 text-center text-muted-foreground">No pools matching filters.</td></tr>
                ) : (
                  filtered.slice(0, 100).map((p) => (
                    <tr key={p.pool} className="border-b last:border-0 hover:bg-accent/30">
                      <td className="px-4 py-3 font-medium capitalize">{p.project}</td>
                      <td className="px-4 py-3 text-muted-foreground">{p.symbol}</td>
                      <td className="px-4 py-3"><Badge variant="outline">{p.chain}</Badge></td>
                      <td className="px-4 py-3 text-right font-bold text-emerald-500">{(p.apy || 0).toFixed(2)}%</td>
                      <td className="px-4 py-3 text-right hidden lg:table-cell">{p.apyBase != null ? `${p.apyBase.toFixed(2)}%` : "—"}</td>
                      <td className="px-4 py-3 text-right hidden lg:table-cell">{p.apyReward != null ? `${p.apyReward.toFixed(2)}%` : "—"}</td>
                      <td className="px-4 py-3 text-right">{fmt.usd(p.tvlUsd, { compact: true })}</td>
                      <td className="px-4 py-3 flex items-center gap-1">
                        {riskBadge(p)}
                        {(p.apy || 0) > 100 && <ShieldAlert className="size-3 text-amber-500" aria-label="Very high APY" />}
                      </td>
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
