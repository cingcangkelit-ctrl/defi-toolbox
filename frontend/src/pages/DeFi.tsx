import { useEffect, useMemo, useState } from "react";
import { Layers, ExternalLink } from "lucide-react";
import { api, fmt } from "@/lib/api";
import PageHeader from "@/components/PageHeader";
import ChangeBadge from "@/components/ChangeBadge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type Protocol = {
  id: string;
  name: string;
  slug: string;
  logo: string;
  url: string;
  category: string;
  chains: string[];
  tvl: number;
  change_1d: number;
  change_7d: number;
  mcap?: number;
};

type Chain = { name: string; tvl: number; tokenSymbol: string };

export default function DeFi() {
  const [protocols, setProtocols] = useState<Protocol[]>([]);
  const [chains, setChains] = useState<Chain[]>([]);
  const [chain, setChain] = useState<string>("all");
  const [category, setCategory] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      api<Protocol[]>("/api/defi/protocols", { limit: 200 }),
      api<Chain[]>("/api/defi/chains"),
    ])
      .then(([p, c]) => {
        setProtocols(p);
        setChains(c.slice(0, 10));
      })
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    return protocols.filter((p) => {
      if (chain !== "all" && !(p.chains || []).map((x) => x.toLowerCase()).includes(chain.toLowerCase())) return false;
      if (category !== "all" && (p.category || "").toLowerCase() !== category.toLowerCase()) return false;
      if (query && !p.name.toLowerCase().includes(query.toLowerCase())) return false;
      return true;
    });
  }, [protocols, chain, category, query]);

  const allChains = useMemo(() => {
    const s = new Set<string>();
    protocols.forEach((p) => (p.chains || []).forEach((c) => s.add(c)));
    return Array.from(s).sort();
  }, [protocols]);

  const allCategories = useMemo(() => {
    const s = new Set<string>();
    protocols.forEach((p) => p.category && s.add(p.category));
    return Array.from(s).sort();
  }, [protocols]);

  return (
    <div className="space-y-6">
      <PageHeader title="DeFi Protocols" subtitle="Explore protocols ranked by Total Value Locked" />

      <Card className="glass">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Layers className="size-4" /> TVL by chain (Top 10)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-64">
            {loading ? (
              <Skeleton className="h-full w-full" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chains}>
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
                  <Bar dataKey="tvl" fill="hsl(var(--chart-1))" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </CardContent>
      </Card>

      <Card className="glass">
        <CardHeader className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <CardTitle>Protocols</CardTitle>
          <div className="flex flex-wrap gap-2">
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search..."
              className="w-44"
            />
            <Select value={chain} onValueChange={setChain}>
              <SelectTrigger className="w-40"><SelectValue placeholder="Chain" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All chains</SelectItem>
                {allChains.slice(0, 30).map((c) => (
                  <SelectItem key={c} value={c}>{c}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="w-40"><SelectValue placeholder="Category" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All categories</SelectItem>
                {allCategories.slice(0, 30).map((c) => (
                  <SelectItem key={c} value={c}>{c}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b">
                <tr className="text-left">
                  <th className="px-4 py-3">#</th>
                  <th className="px-4 py-3">Protocol</th>
                  <th className="px-4 py-3 hidden md:table-cell">Category</th>
                  <th className="px-4 py-3 hidden lg:table-cell">Chains</th>
                  <th className="px-4 py-3 text-right">TVL</th>
                  <th className="px-4 py-3 text-right hidden md:table-cell">1d</th>
                  <th className="px-4 py-3 text-right hidden md:table-cell">7d</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  Array.from({ length: 10 }).map((_, i) => (
                    <tr key={i}><td colSpan={7} className="p-3"><Skeleton className="h-8" /></td></tr>
                  ))
                ) : (
                  filtered.slice(0, 100).map((p, idx) => (
                    <tr key={p.id} className="border-b last:border-0 hover:bg-accent/30">
                      <td className="px-4 py-3 text-muted-foreground">{idx + 1}</td>
                      <td className="px-4 py-3">
                        <a href={p.url} target="_blank" rel="noreferrer" className="flex items-center gap-3 hover:text-primary">
                          {p.logo && <img src={p.logo} alt="" className="size-7 rounded-full" />}
                          <div>
                            <div className="font-medium flex items-center gap-1">{p.name} <ExternalLink className="size-3 opacity-60" /></div>
                          </div>
                        </a>
                      </td>
                      <td className="px-4 py-3 hidden md:table-cell">{p.category && <Badge variant="secondary">{p.category}</Badge>}</td>
                      <td className="px-4 py-3 hidden lg:table-cell">
                        <div className="flex flex-wrap gap-1">
                          {(p.chains || []).slice(0, 3).map((c) => (
                            <Badge key={c} variant="outline" className="text-xs">{c}</Badge>
                          ))}
                          {(p.chains?.length ?? 0) > 3 && (
                            <Badge variant="outline" className="text-xs">+{p.chains.length - 3}</Badge>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-medium">{fmt.usd(p.tvl, { compact: true })}</td>
                      <td className="px-4 py-3 text-right hidden md:table-cell"><ChangeBadge value={p.change_1d} showIcon={false} /></td>
                      <td className="px-4 py-3 text-right hidden md:table-cell"><ChangeBadge value={p.change_7d} showIcon={false} /></td>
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
