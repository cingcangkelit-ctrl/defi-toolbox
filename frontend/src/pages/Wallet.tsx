import { useState } from "react";
import { Wallet as WalletIcon, ExternalLink } from "lucide-react";
import { api, fmt } from "@/lib/api";
import PageHeader from "@/components/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

type Balance = { address: string; balance_eth: number };
type Tx = {
  hash: string;
  from: string;
  to: string;
  value_eth: number;
  block: string;
  timestamp: number;
  is_error: boolean;
  method: string;
};
type TokenHolding = { contract: string; name: string; symbol: string; decimals: string };

const SAMPLE = "0x28C6c06298d514Db089934071355E5743bf21d60"; // Binance hot wallet

export default function Wallet() {
  const [address, setAddress] = useState("");
  const [balance, setBalance] = useState<Balance | null>(null);
  const [txs, setTxs] = useState<Tx[]>([]);
  const [tokens, setTokens] = useState<TokenHolding[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const lookup = async (addr: string) => {
    if (!addr) return;
    setLoading(true);
    setError(null);
    try {
      const [b, t, tk] = await Promise.all([
        api<Balance>(`/api/wallet/${addr}/balance`),
        api<Tx[]>(`/api/wallet/${addr}/txs`, { limit: 15 }),
        api<TokenHolding[]>(`/api/wallet/${addr}/tokens`),
      ]);
      setBalance(b);
      setTxs(t);
      setTokens(tk);
    } catch {
      setError("Gagal mengambil data. Pastikan alamat valid.");
      setBalance(null);
      setTxs([]);
      setTokens([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Wallet Tracker" subtitle="Lookup ETH wallet balance, holdings & transactions" />

      <Card className="glass">
        <CardContent className="p-5">
          <div className="flex flex-col sm:flex-row gap-3">
            <Input
              value={address}
              onChange={(e) => setAddress(e.target.value.trim())}
              placeholder="0x..."
              className="font-mono"
            />
            <Button onClick={() => lookup(address)} disabled={loading}>
              <WalletIcon className="size-4 mr-2" /> {loading ? "Loading..." : "Lookup"}
            </Button>
            <Button variant="outline" onClick={() => { setAddress(SAMPLE); lookup(SAMPLE); }}>
              Try sample
            </Button>
          </div>
          {error && <p className="text-sm text-rose-500 mt-3">{error}</p>}
        </CardContent>
      </Card>

      {balance && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="glass md:col-span-2">
            <CardHeader>
              <CardTitle>Balance</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{balance.balance_eth.toFixed(6)} ETH</div>
              <div className="text-sm text-muted-foreground mt-1 break-all font-mono">{balance.address}</div>
              <a
                href={`https://etherscan.io/address/${balance.address}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 mt-3 text-sm text-primary hover:underline"
              >
                View on Etherscan <ExternalLink className="size-3" />
              </a>
            </CardContent>
          </Card>
          <Card className="glass">
            <CardHeader>
              <CardTitle>Token Holdings (interacted)</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 max-h-56 overflow-y-auto scrollbar-thin">
                {tokens.length === 0 && <div className="text-sm text-muted-foreground">No token activity.</div>}
                {tokens.slice(0, 20).map((t) => (
                  <div key={t.contract} className="flex items-center gap-2 text-sm">
                    <Badge variant="secondary">{(t.symbol || "?").toUpperCase()}</Badge>
                    <span className="truncate">{t.name}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {txs.length > 0 && (
        <Card className="glass">
          <CardHeader>
            <CardTitle>Recent transactions</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b">
                  <tr className="text-left">
                    <th className="px-4 py-3">Hash</th>
                    <th className="px-4 py-3 hidden md:table-cell">From</th>
                    <th className="px-4 py-3 hidden md:table-cell">To</th>
                    <th className="px-4 py-3 text-right">Value</th>
                    <th className="px-4 py-3 hidden lg:table-cell">When</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {txs.map((tx) => (
                    <tr key={tx.hash} className="border-b last:border-0 hover:bg-accent/30">
                      <td className="px-4 py-3 font-mono text-xs">
                        <a href={`https://etherscan.io/tx/${tx.hash}`} target="_blank" rel="noreferrer" className="hover:text-primary">
                          {tx.hash.slice(0, 10)}…{tx.hash.slice(-6)}
                        </a>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs hidden md:table-cell">{tx.from.slice(0, 6)}…{tx.from.slice(-4)}</td>
                      <td className="px-4 py-3 font-mono text-xs hidden md:table-cell">{tx.to ? `${tx.to.slice(0, 6)}…${tx.to.slice(-4)}` : "—"}</td>
                      <td className="px-4 py-3 text-right">{fmt.num(tx.value_eth, { decimals: 4 })} ETH</td>
                      <td className="px-4 py-3 hidden lg:table-cell text-muted-foreground">{new Date(tx.timestamp * 1000).toLocaleString()}</td>
                      <td className="px-4 py-3">
                        {tx.is_error ? <Badge variant="destructive">Failed</Badge> : <Badge variant="secondary">Success</Badge>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
