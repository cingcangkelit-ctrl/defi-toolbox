import type { LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import ChangeBadge from "./ChangeBadge";

export default function StatCard({
  label,
  value,
  change,
  icon: Icon,
  loading,
  hint,
}: {
  label: string;
  value: string | number | null | undefined;
  change?: number | null;
  icon?: LucideIcon;
  loading?: boolean;
  hint?: string;
}) {
  return (
    <Card className="glass">
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-2">
          <div className="text-xs uppercase tracking-wide text-muted-foreground">{label}</div>
          {Icon && <Icon className="size-4 text-muted-foreground" />}
        </div>
        <div className="mt-3 text-2xl font-bold">
          {loading ? <Skeleton className="h-7 w-32" /> : value ?? "—"}
        </div>
        <div className="mt-2 flex items-center gap-2 text-xs">
          {change !== undefined && change !== null && <ChangeBadge value={change} />}
          {hint && <span className="text-muted-foreground">{hint}</span>}
        </div>
      </CardContent>
    </Card>
  );
}
