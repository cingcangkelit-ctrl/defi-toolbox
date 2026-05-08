import { Moon, Sun, Globe, RefreshCcw, Trash2 } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useSettings } from "@/lib/settings";

export default function Settings() {
  const { theme, toggleTheme, currency, setCurrency, refreshInterval, setRefreshInterval } = useSettings();

  const clearLocal = () => {
    ["w3dt:watchlist", "w3dt:portfolio", "w3dt:notes"].forEach((k) => localStorage.removeItem(k));
    window.location.reload();
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Settings" subtitle="Customize your DeFi Toolbox experience" />

      <Card className="glass">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {theme === "dark" ? <Moon className="size-4" /> : <Sun className="size-4" />}
            Appearance
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="dark-mode">Dark mode</Label>
              <p className="text-xs text-muted-foreground mt-1">Default dark theme cocok untuk crypto app.</p>
            </div>
            <Switch id="dark-mode" checked={theme === "dark"} onCheckedChange={() => toggleTheme()} />
          </div>
        </CardContent>
      </Card>

      <Card className="glass">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Globe className="size-4" /> Default currency</CardTitle>
        </CardHeader>
        <CardContent>
          <Select value={currency} onValueChange={(v) => setCurrency(v as typeof currency)}>
            <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="usd">USD ($)</SelectItem>
              <SelectItem value="eur">EUR (€)</SelectItem>
              <SelectItem value="idr">IDR (Rp)</SelectItem>
              <SelectItem value="gbp">GBP (£)</SelectItem>
              <SelectItem value="jpy">JPY (¥)</SelectItem>
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground mt-2">
            Konversi mata uang di halaman Converter dapat menggunakan currency ini.
          </p>
        </CardContent>
      </Card>

      <Card className="glass">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><RefreshCcw className="size-4" /> Refresh interval</CardTitle>
        </CardHeader>
        <CardContent>
          <Select value={String(refreshInterval)} onValueChange={(v) => setRefreshInterval(Number(v))}>
            <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="30">Every 30s</SelectItem>
              <SelectItem value="60">Every 1m</SelectItem>
              <SelectItem value="120">Every 2m</SelectItem>
              <SelectItem value="300">Every 5m</SelectItem>
              <SelectItem value="0">Manual</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      <Card className="glass">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Trash2 className="size-4" /> Local data</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Watchlist, portfolio, dan notes disimpan secara lokal di browser kamu.
          </p>
          <Button variant="destructive" className="mt-3" onClick={clearLocal}>
            Reset all local data
          </Button>
        </CardContent>
      </Card>

      <Card className="glass">
        <CardHeader>
          <CardTitle>About</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-1">
          <p>Web3 DeFi Toolbox — built with React, FastAPI, Tailwind & shadcn/ui.</p>
          <p>Data sources: CoinGecko, DefiLlama, Etherscan, CryptoCompare, Alternative.me Fear & Greed.</p>
        </CardContent>
      </Card>
    </div>
  );
}
