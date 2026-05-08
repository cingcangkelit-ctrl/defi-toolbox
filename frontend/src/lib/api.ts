const RAW_BASE = (import.meta.env.VITE_API_URL ?? "").trim();
const BASE = RAW_BASE.replace(/\/$/, "");

function buildUrl(path: string): string {
  if (path.startsWith("http")) return path;
  if (BASE) return `${BASE}${path}`;
  // Same-origin: resolve relative path against current location
  return new URL(path, window.location.origin).toString();
}

export async function api<T = unknown>(path: string, params?: Record<string, string | number>): Promise<T> {
  const url = new URL(buildUrl(path));
  if (params) {
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, String(v));
    });
  }
  const res = await fetch(url.toString(), { credentials: "same-origin" });
  if (!res.ok) throw new Error(`API ${res.status}: ${res.statusText}`);
  return (await res.json()) as T;
}

export const fmt = {
  usd(n: number | null | undefined, opts: { compact?: boolean; decimals?: number } = {}) {
    if (n === null || n === undefined || Number.isNaN(n)) return "—";
    const decimals = opts.decimals ?? (n >= 1 ? 2 : n >= 0.01 ? 4 : 6);
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      notation: opts.compact ? "compact" : "standard",
      maximumFractionDigits: decimals,
      minimumFractionDigits: opts.compact ? 0 : Math.min(2, decimals),
    }).format(n);
  },
  num(n: number | null | undefined, opts: { compact?: boolean; decimals?: number } = {}) {
    if (n === null || n === undefined || Number.isNaN(n)) return "—";
    return new Intl.NumberFormat("en-US", {
      notation: opts.compact ? "compact" : "standard",
      maximumFractionDigits: opts.decimals ?? 2,
    }).format(n);
  },
  pct(n: number | null | undefined, decimals = 2) {
    if (n === null || n === undefined || Number.isNaN(n)) return "—";
    const v = n.toFixed(decimals);
    return `${n >= 0 ? "+" : ""}${v}%`;
  },
};
