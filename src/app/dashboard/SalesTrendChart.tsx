"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { format_money } from "@/lib/format";
import type { SalesTrend, TrendPoint } from "./server";

const axis_tick = { fill: "var(--faint)", fontSize: 12 };

function axis_money(value: number) {
  return value >= 10_000 ? `$${value / 1000}K` : `$${value.toLocaleString("en-US")}`;
}

function TrendTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: readonly { payload?: TrendPoint }[];
}) {
  const point = payload?.[0]?.payload;
  if (!active || !point) return null;

  return (
    <div className="flex flex-col gap-1.5 rounded-lg border border-border bg-popover px-3 py-2 text-sm shadow-panel">
      <div>
        <p className="font-medium">{format_money(point.total)}</p>
        <p className="flex items-center gap-2 text-xs text-faint">
          <span className="h-0.5 w-3 rounded-full bg-chart-1" />
          {point.title}
        </p>
      </div>
      {point.before !== null && (
        <div>
          <p className="font-medium">{format_money(point.before)}</p>
          <p className="flex items-center gap-2 text-xs text-faint">
            <span className="h-0.5 w-3 rounded-full bg-chart-2" />
            {point.before_title}
          </p>
        </div>
      )}
    </div>
  );
}

export function SalesTrendChart({
  trend,
  summary,
}: {
  trend: SalesTrend;
  /** One sentence that says what the chart shows, for screen readers. */
  summary: string;
}) {
  const { points, highlight, unit } = trend;
  const has_before = points.some((point) => point.before !== null);
  const last = points.length - 1;

  return (
    // Until it is measured the chart may be wider than a phone.
    <div className="relative overflow-hidden px-2 pb-4 sm:px-3">
      <div className="h-72 w-full lg:h-80" role="img" aria-label={summary}>
        <ResponsiveContainer
          width="100%"
          height="100%"
          // Drawn at a likely size straight away, then fitted to the card.
          initialDimension={{ width: 640, height: 320 }}
        >
          <BarChart
            data={points}
            margin={{ top: 8, right: 12, bottom: 0, left: 0 }}
            accessibilityLayer={false}
            barGap={2}
            barCategoryGap="22%"
          >
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis
              dataKey="label"
              axisLine={false}
              tickLine={false}
              tick={axis_tick}
              tickMargin={8}
              minTickGap={24}
              interval="equidistantPreserveStart"
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={axis_tick}
              tickFormatter={axis_money}
              tickCount={5}
              width={56}
            />
            <Tooltip
              content={<TrendTooltip />}
              cursor={{ fill: "var(--muted)" }}
              isAnimationActive={false}
            />
            {has_before && (
              <Bar
                dataKey="before"
                fill="var(--chart-2)"
                maxBarSize={24}
                radius={[4, 4, 0, 0]}
                isAnimationActive={false}
              />
            )}
            <Bar
              dataKey="total"
              fill="var(--chart-1)"
              maxBarSize={24}
              radius={[4, 4, 0, 0]}
              isAnimationActive={false}
            >
              {highlight === "today" &&
                points.map((point, index) => (
                  <Cell
                    key={point.title}
                    fill={index === last ? "var(--chart-1)" : "var(--chart-2)"}
                  />
                ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* The same numbers as text, for anyone who can't use the chart. */}
      <table className="sr-only">
        <caption>{summary}</caption>
        <thead>
          <tr>
            <th scope="col">{unit === "month" ? "Month" : "Day"}</th>
            <th scope="col">Sales</th>
            {has_before && <th scope="col">Same day, the period before</th>}
          </tr>
        </thead>
        <tbody>
          {points.map((point) => (
            <tr key={point.title}>
              <th scope="row">{point.title}</th>
              <td>{format_money(point.total)}</td>
              {point.before !== null && <td>{format_money(point.before)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
