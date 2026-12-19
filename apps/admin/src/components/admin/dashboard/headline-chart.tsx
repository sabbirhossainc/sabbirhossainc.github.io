import type { DayPoint } from "@/server/admin/dashboard";
import { dayLabel } from "@/server/admin/dashboard";

const W = 640;
const H = 160;
const PAD = 6;

/**
 * The headline's daily chart as a static SVG (design D9): a line with a soft
 * area fill, 0.5px gridlines, and labels for the first day, the middle and
 * today. The text alternative lives in the paragraph `summaryId` names.
 */
export function HeadlineChart({
  series,
  summaryId,
  days,
}: {
  series: DayPoint[];
  summaryId: string;
  days: number;
}) {
  const max = Math.max(1, ...series.map((p) => p.visitors));
  const step = series.length > 1 ? W / (series.length - 1) : 0;
  const y = (v: number) => PAD + (H - 2 * PAD) * (1 - v / max);
  const pts = series.map((p, i) => [i * step, y(p.visitors)] as const);
  const line = pts.map(([x, py], i) => `${i ? "L" : "M"}${x.toFixed(1)},${py.toFixed(1)}`).join("");
  const area = pts.length ? `${line}L${W},${H}L0,${H}Z` : "";
  const middle = series[Math.floor((series.length - 1) / 2)];
  return (
    <figure className="grid gap-2">
      <svg
        role="img"
        aria-label={`Daily visitors, last ${days} days`}
        aria-describedby={summaryId}
        data-days={days}
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        className="h-40 w-full overflow-visible"
      >
        {[0.25, 0.5, 0.75, 1].map((f) => (
          <line
            key={f}
            x1={0}
            x2={W}
            y1={PAD + (H - 2 * PAD) * (1 - f)}
            y2={PAD + (H - 2 * PAD) * (1 - f)}
            className="stroke-line"
            strokeWidth={0.5}
            vectorEffect="non-scaling-stroke"
          />
        ))}
        <line
          x1={0}
          x2={W}
          y1={H - PAD}
          y2={H - PAD}
          className="stroke-line-strong"
          strokeWidth={0.5}
          vectorEffect="non-scaling-stroke"
        />
        {area && <path d={area} className="fill-chart-1 opacity-10" />}
        {line && (
          <path
            d={line}
            fill="none"
            className="stroke-chart-1"
            strokeWidth={1.5}
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        )}
      </svg>
      <figcaption
        aria-hidden="true"
        className="flex justify-between text-[11px] font-medium tracking-wide text-faint uppercase"
      >
        <span>{series[0] ? dayLabel(series[0].t) : ""}</span>
        <span>{middle && series.length > 2 ? dayLabel(middle.t) : ""}</span>
        <span>Today</span>
      </figcaption>
    </figure>
  );
}
