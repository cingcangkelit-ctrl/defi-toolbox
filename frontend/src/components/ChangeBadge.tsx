import { TrendingDown, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { fmt } from "@/lib/api";

export default function ChangeBadge({
  value,
  className,
  showIcon = true,
}: {
  value: number | null | undefined;
  className?: string;
  showIcon?: boolean;
}) {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return <span className={cn("text-muted-foreground", className)}>—</span>;
  }
  const positive = value >= 0;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 font-medium",
        positive ? "text-emerald-500" : "text-rose-500",
        className,
      )}
    >
      {showIcon && (positive ? <TrendingUp className="size-3" /> : <TrendingDown className="size-3" />)}
      {fmt.pct(value)}
    </span>
  );
}
