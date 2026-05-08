import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

type Theme = "dark" | "light";
type Currency = "usd" | "eur" | "idr" | "gbp" | "jpy";

type Settings = {
  theme: Theme;
  setTheme: (t: Theme) => void;
  toggleTheme: () => void;
  currency: Currency;
  setCurrency: (c: Currency) => void;
  refreshInterval: number;
  setRefreshInterval: (n: number) => void;
};

const SettingsCtx = createContext<Settings | null>(null);

const STORAGE_KEY = "w3dt:settings";

type Stored = Pick<Settings, "theme" | "currency" | "refreshInterval">;

function load(): Stored {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return { theme: "dark", currency: "usd", refreshInterval: 60, ...JSON.parse(raw) };
  } catch {
    /* ignore */
  }
  return { theme: "dark", currency: "usd", refreshInterval: 60 };
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const initial = load();
  const [theme, setTheme] = useState<Theme>(initial.theme);
  const [currency, setCurrency] = useState<Currency>(initial.currency);
  const [refreshInterval, setRefreshInterval] = useState<number>(initial.refreshInterval);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", theme === "dark");
  }, [theme]);

  useEffect(() => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ theme, currency, refreshInterval }),
    );
  }, [theme, currency, refreshInterval]);

  const value = useMemo<Settings>(
    () => ({
      theme,
      setTheme,
      toggleTheme: () => setTheme((t) => (t === "dark" ? "light" : "dark")),
      currency,
      setCurrency,
      refreshInterval,
      setRefreshInterval,
    }),
    [theme, currency, refreshInterval],
  );

  return <SettingsCtx.Provider value={value}>{children}</SettingsCtx.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useSettings() {
  const ctx = useContext(SettingsCtx);
  if (!ctx) throw new Error("useSettings must be used inside SettingsProvider");
  return ctx;
}
