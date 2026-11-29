import { cn } from "@/utils/cn";

export interface ChartDatum {
  label: string;
  value: number;
  tone?: "primary" | "leaf" | "verified" | "pending" | "rejected";
  hint?: string;
}

const TONE_CLASS: Record<NonNullable<ChartDatum["tone"]>, string> = {
  primary: "bg-primary",
  leaf: "bg-accent",
  verified: "bg-verified",
  pending: "bg-pending",
  rejected: "bg-rejected",
};

/** Clean horizontal bar chart adhering strictly to the VATTARAM palette. */
export function HorizontalBarChart({
  data,
  emptyLabel,
}: {
  data: ChartDatum[];
  emptyLabel?: string;
}) {
  const maxVal = Math.max(...data.map((d) => d.value), 1);

  if (data.length === 0 && emptyLabel) {
    return <p className="text-sm text-muted-foreground">{emptyLabel}</p>;
  }

  return (
    <div className="space-y-3.5">
      {data.map((item) => {
        const widthPct = item.value === 0 ? 0 : Math.max((item.value / maxVal) * 100, 6);
        return (
          <div key={item.label} className="space-y-1.5">
            <div className="flex items-center justify-between text-xs sm:text-sm">
              <span className="font-medium text-foreground">{item.label}</span>
              <span className="font-mono text-muted-foreground">
                {item.value}
                {item.hint ? ` · ${item.hint}` : ""}
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-secondary">
              <div
                className={cn(
                  "h-full rounded-full transition-all duration-300",
                  TONE_CLASS[item.tone ?? "primary"],
                )}
                style={{ width: `${widthPct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** Minimal vertical bar trend chart for contribution timelines. */
export function VerticalTrendChart({ data }: { data: ChartDatum[] }) {
  const maxVal = Math.max(...data.map((d) => d.value), 1);

  return (
    <div className="flex h-40 items-end justify-between gap-3 pt-4">
      {data.map((item) => {
        const heightPct = item.value === 0 ? 4 : Math.max((item.value / maxVal) * 100, 12);
        return (
          <div
            key={item.label}
            className="flex flex-1 flex-col items-center gap-2"
          >
            <span className="font-mono text-xs text-muted-foreground">
              {item.value}
            </span>
            <div className="flex h-24 w-full max-w-[44px] items-end rounded-md bg-secondary/60 p-1">
              <div
                className="w-full rounded-sm bg-primary transition-all duration-300"
                style={{ height: `${heightPct}%` }}
              />
            </div>
            <span className="font-mono text-xs text-muted-foreground">
              {item.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}
