import { useEffect, useMemo, useState } from "react";
import { Newspaper, Clock } from "lucide-react";
import { api } from "@/lib/api";
import PageHeader from "@/components/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";

type NewsItem = {
  id: string;
  title: string;
  body: string;
  url: string;
  image: string;
  source: string;
  published_on: number;
  categories: string;
  tags: string;
};

const CATEGORY_OPTIONS = ["All", "BTC", "ETH", "Altcoin", "Trading", "Mining", "Regulation"];

export default function News() {
  const [items, setItems] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");

  useEffect(() => {
    setLoading(true);
    api<NewsItem[]>("/api/news", { limit: 60 }).then(setItems).finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    return items.filter((n) => {
      if (category !== "All" && !(n.categories || "").toUpperCase().includes(category.toUpperCase())) return false;
      if (query && !(n.title.toLowerCase().includes(query.toLowerCase()) || (n.body || "").toLowerCase().includes(query.toLowerCase()))) return false;
      return true;
    });
  }, [items, category, query]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="News & Signals"
        subtitle="Latest crypto news from CryptoCompare"
        actions={
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search headlines..." className="w-64" />
        }
      />

      <div className="flex flex-wrap gap-2">
        {CATEGORY_OPTIONS.map((c) => (
          <button
            key={c}
            onClick={() => setCategory(c)}
            className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
              category === c ? "bg-primary text-primary-foreground border-primary" : "border-border hover:bg-accent"
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading ? (
          Array.from({ length: 9 }).map((_, i) => <Skeleton key={i} className="h-64" />)
        ) : filtered.length === 0 ? (
          <Card className="glass md:col-span-3">
            <CardContent className="p-12 text-center text-muted-foreground">
              <Newspaper className="size-10 mx-auto mb-3 text-muted-foreground/50" />
              No news matching your filter.
            </CardContent>
          </Card>
        ) : (
          filtered.map((n) => (
            <a
              key={n.id}
              href={n.url}
              target="_blank"
              rel="noreferrer"
              className="group flex flex-col rounded-xl border bg-card/40 hover:bg-accent transition-colors overflow-hidden"
            >
              {n.image && (
                <img src={n.image} alt="" className="w-full h-40 object-cover" loading="lazy" />
              )}
              <div className="p-4 flex flex-col gap-2 flex-1">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Badge variant="outline" className="text-xs">{n.source}</Badge>
                  <Clock className="size-3" />
                  {new Date(n.published_on * 1000).toLocaleString()}
                </div>
                <h3 className="font-semibold leading-snug group-hover:text-primary line-clamp-2">{n.title}</h3>
                <p className="text-sm text-muted-foreground line-clamp-3">{n.body}</p>
                {n.categories && (
                  <div className="flex flex-wrap gap-1 mt-auto pt-2">
                    {n.categories.split("|").slice(0, 3).map((c) => (
                      <Badge key={c} variant="secondary" className="text-xs">{c}</Badge>
                    ))}
                  </div>
                )}
              </div>
            </a>
          ))
        )}
      </div>
    </div>
  );
}
