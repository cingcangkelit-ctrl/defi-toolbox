import { useState, type ReactNode } from "react";
import { NavLink, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Coins,
  Layers,
  Fuel,
  Wallet,
  Image as ImageIcon,
  TrendingUp,
  ArrowLeftRight,
  Star,
  Newspaper,
  Network,
  Settings as SettingsIcon,
  Menu,
  X,
  Sparkles,
  Sun,
  Moon,
} from "lucide-react";
import { useSettings } from "@/lib/settings";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/tokens", label: "Tokens", icon: Coins },
  { to: "/defi", label: "DeFi Protocols", icon: Layers },
  { to: "/gas", label: "Gas Tracker", icon: Fuel },
  { to: "/wallet", label: "Wallet Tracker", icon: Wallet },
  { to: "/nft", label: "NFT Explorer", icon: ImageIcon },
  { to: "/yields", label: "Yield Finder", icon: TrendingUp },
  { to: "/converter", label: "Converter", icon: ArrowLeftRight },
  { to: "/watchlist", label: "Watchlist", icon: Star },
  { to: "/news", label: "News", icon: Newspaper },
  { to: "/chains", label: "Chains", icon: Network },
  { to: "/settings", label: "Settings", icon: SettingsIcon },
];

export default function Layout({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const { theme, toggleTheme } = useSettings();
  const location = useLocation();

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Mobile top bar */}
      <header className="lg:hidden sticky top-0 z-40 flex items-center justify-between px-4 h-14 border-b bg-background/80 backdrop-blur-md">
        <button
          className="p-2 rounded-md hover:bg-accent"
          onClick={() => setOpen((v) => !v)}
          aria-label="menu"
        >
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
        <div className="flex items-center gap-2 font-semibold">
          <Sparkles className="size-5 text-primary" />
          <span>DeFi Toolbox</span>
        </div>
        <Button size="icon" variant="ghost" onClick={toggleTheme}>
          {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
        </Button>
      </header>

      <div className="flex">
        {/* Sidebar */}
        <aside
          className={cn(
            "fixed lg:sticky inset-y-0 left-0 z-30 w-64 bg-card/40 backdrop-blur border-r transition-transform duration-200 lg:top-0 lg:h-screen",
            "lg:translate-x-0",
            open ? "translate-x-0" : "-translate-x-full lg:translate-x-0",
          )}
        >
          <div className="hidden lg:flex items-center gap-2 px-6 h-16 border-b">
            <div className="size-9 rounded-lg bg-gradient-to-br from-primary to-chart-2 flex items-center justify-center">
              <Sparkles className="size-5 text-primary-foreground" />
            </div>
            <div>
              <div className="font-semibold leading-none">DeFi Toolbox</div>
              <div className="text-xs text-muted-foreground mt-1">Web3 dashboard</div>
            </div>
          </div>
          <nav className="p-3 space-y-1 overflow-y-auto scrollbar-thin h-[calc(100vh-4rem)] mt-14 lg:mt-0">
            {NAV.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === "/"}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:bg-accent hover:text-foreground",
                  )
                }
              >
                <Icon className="size-4" />
                <span>{label}</span>
              </NavLink>
            ))}
            <div className="pt-4 px-3 text-xs text-muted-foreground">
              Data dari CoinGecko, DefiLlama, Etherscan, CryptoCompare.
            </div>
          </nav>
        </aside>

        {open && (
          <div
            className="fixed inset-0 z-20 bg-black/50 lg:hidden"
            onClick={() => setOpen(false)}
          />
        )}

        {/* Main */}
        <main className="flex-1 min-w-0">
          <div
            className="hidden lg:flex sticky top-0 z-20 h-16 items-center justify-between px-8 border-b bg-background/80 backdrop-blur"
            data-page={location.pathname}
          >
            <div className="text-sm text-muted-foreground">
              <span className="text-foreground font-medium">
                {NAV.find((n) => n.to === location.pathname || (n.to !== "/" && location.pathname.startsWith(n.to)))?.label || "Dashboard"}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Button size="icon" variant="ghost" onClick={toggleTheme} aria-label="toggle theme">
                {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
              </Button>
            </div>
          </div>
          <div className="p-4 lg:p-8 max-w-[1400px] mx-auto w-full">{children}</div>
        </main>
      </div>
    </div>
  );
}
