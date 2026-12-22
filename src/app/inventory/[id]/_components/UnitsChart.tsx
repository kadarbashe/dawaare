"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { plural } from "@/lib/format";

export type DayOfSales = {
  /** 12 Dec 2026 */
  date: string;
  units: number;
};

const axis_tick = { fill: "var(--faint)", fontSize: 12 };

function UnitsTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: readonly { payload?: DayOfSales }[];
}) {
  const day = payload?.[0]?.payload;
  if (!active || !day) return null;

  return (
    <div className="rounded-lg border border-border bg-popover px-3 py-2 text-sm shadow-panel">
      <p className="font-medium">{plural(day.units, "unit")}</p>
      <p className="text-xs text-faint">{day.date}</p>
    </div>
  );
}

/** Units of one product sold on each of the last 30 days. */
export default function UnitsChart({
  days,
  summary,
}: {
  days: DayOfSales[];
  /** One sentence that says what the chart shows, for screen readers. */
  summary: string;
}) {
  // One label a week, counted back from today.
  const labelled = days
    .filter((_, index) => (days.length - 1 - index) % 7 === 0)
    .map((day) => day.date);

  return (
    <div className="relative overflow-hidden px-2 pb-4 sm:px-3">
      <div className="h-65 w-full" role="img" aria-label={summary}>
        <ResponsiveContainer
          width="100%"
          height="100%"
          // Drawn at a likely size straight away, then fitted to the card.
          initialDimension={{ width: 640, height: 260 }}
        >
          <BarChart
            data={days}
            margin={{ top: 8, right: 20, bottom: 0, left: 0 }}
            accessibilityLayer={false}
          >
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis
              dataKey="date"
              ticks={labelled}
              interval={0}
              // The year is the same all along the axis; the tooltip has it.
              tickFormatter={(date: string) => date.replace(/ \d{4}$/, "")}
              axisLine={false}
              tickLine={false}
              tick={axis_tick}
              tickMargin={8}
            />
            <YAxis
              allowDecimals={false}
              axisLine={false}
              tickLine={false}
              tick={axis_tick}
              width={40}
            />
            <Tooltip
              content={<UnitsTooltip />}
              cursor={{ fill: "var(--muted)" }}
              isAnimationActive={false}
            />
            <Bar
              dataKey="units"
              fill="var(--chart-1)"
              maxBarSize={16}
              radius={[4, 4, 0, 0]}
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* The same numbers as text, for anyone who can't use the chart. */}
      <table className="sr-only">
        <caption>{summary}</caption>
        <thead>
          <tr>
            <th scope="col">Day</th>
            <th scope="col">Units sold</th>
          </tr>
        </thead>
        <tbody>
          {days.map((day) => (
            <tr key={day.date}>
              <th scope="row">{day.date}</th>
              <td>{day.units}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
