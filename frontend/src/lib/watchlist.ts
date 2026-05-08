const KEY = "w3dt:watchlist";
const PORT_KEY = "w3dt:portfolio";
const NOTES_KEY = "w3dt:notes";

export type WatchItem = {
  id: string;
  name: string;
  symbol: string;
  image?: string;
};

export function getWatchlist(): WatchItem[] {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as WatchItem[]) : [];
  } catch {
    return [];
  }
}

export function saveWatchlist(items: WatchItem[]) {
  localStorage.setItem(KEY, JSON.stringify(items));
}

export function toggleWatchlist(item: WatchItem): WatchItem[] {
  const list = getWatchlist();
  const exists = list.find((x) => x.id === item.id);
  const next = exists ? list.filter((x) => x.id !== item.id) : [...list, item];
  saveWatchlist(next);
  return next;
}

export function isWatched(id: string): boolean {
  return getWatchlist().some((x) => x.id === id);
}

export function getPortfolio(): Record<string, number> {
  try {
    const raw = localStorage.getItem(PORT_KEY);
    return raw ? (JSON.parse(raw) as Record<string, number>) : {};
  } catch {
    return {};
  }
}

export function setPortfolioAmount(id: string, amount: number) {
  const p = getPortfolio();
  if (amount > 0) p[id] = amount;
  else delete p[id];
  localStorage.setItem(PORT_KEY, JSON.stringify(p));
}

export function getNotes(): Record<string, string> {
  try {
    const raw = localStorage.getItem(NOTES_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

export function setNote(id: string, note: string) {
  const n = getNotes();
  if (note.trim()) n[id] = note;
  else delete n[id];
  localStorage.setItem(NOTES_KEY, JSON.stringify(n));
}
