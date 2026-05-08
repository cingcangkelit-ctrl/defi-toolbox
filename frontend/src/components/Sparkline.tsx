import { Line, LineChart, ResponsiveContainer, YAxis } from "recharts";

export default function Sparkline({
  data,
  positive,
  height = 40,
}: {
  data: number[];
  positive?: boolean;
  height?: number;
}) {
  if (!data || data.length === 0) {
    return <div className="text-xs text-muted-foreground">—</div>;
  }
  const isUp = positive ?? data[data.length - 1] >= data[0];
  const series = data.map((v, i) => ({ i, v }));
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={series}>
        <YAxis hide domain={["dataMin", "dataMax"]} />
        <Line
          dataKey="v"
          stroke={isUp ? "hsl(var(--chart-2))" : "hsl(var(--destructive))"}
          strokeWidth={1.6}
          dot={false}
          isAnimationActive={false}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
