"use client";

import { useState } from "react";
import type { DateRange as CalendarRange } from "react-day-picker";
import { CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Segmented } from "@/components/ui/segmented";
import { format_date } from "@/lib/format";
import { cn } from "@/lib/utils";
import { period_days, type Period, type Preset } from "../filters";

const presets: { value: Preset; label: string }[] = [
  { value: "daily", label: "Today" },
  { value: "weekly", label: "7 days" },
  { value: "monthly", label: "30 days" },
  { value: "all", label: "All time" },
];

/** The period as dates, or null when the preset's name already says it. */
function range_label({ filter, range }: Period) {
  if (filter === "daily" || filter === "all") return null;
  const start = format_date(range.start);
  const end = format_date(range.end);
  return start === end ? start : `${start} to ${end}`;
}

export default function PeriodPicker({
  period,
  selected,
  onPreset,
  onRange,
}: {
  period: Period;
  /** What was just chosen, shown before the new sales have loaded. */
  selected: Period["filter"];
  onPreset: (preset: Preset) => void;
  /** First and last day as "YYYY-MM-DD". */
  onRange: (start_date: string, end_date: string) => void;
}) {
  const [is_open, setIsOpen] = useState(false);
  const is_custom = selected === "custom";
  const dates = range_label(period);

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <Segmented<string>
        label="Period"
        options={presets}
        value={selected}
        onChange={(value) => onPreset(value as Preset)}
      />

      <Popover open={is_open} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            className={cn(
              is_custom && "border-primary/40 text-primary-text",
            )}
          >
            <CalendarDays aria-hidden />
            {is_custom && period.filter === "custom" ? dates : "Custom"}
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-auto gap-0 p-0">
          <RangeCalendar
            period={period}
            onApply={(start_date, end_date) => {
              setIsOpen(false);
              onRange(start_date, end_date);
            }}
          />
        </PopoverContent>
      </Popover>

      {!is_custom && selected === period.filter && dates && (
        <p className="text-faint">{dates}</p>
      )}
    </div>
  );
}

// The calendar thinks in the browser's own dates. Only the day, month and year
// are carried over, so the browser's time zone never shifts the choice.
function to_calendar_date(day: string) {
  const [year, month, date] = day.split("-").map(Number);
  return new Date(year, month - 1, date);
}

function to_day_string(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function RangeCalendar({
  period,
  onApply,
}: {
  period: Period;
  onApply: (start_date: string, end_date: string) => void;
}) {
  const [range, setRange] = useState<CalendarRange | undefined>(() => {
    if (period.filter !== "custom") return undefined;
    const { start_date, end_date } = period_days(period);
    return { from: to_calendar_date(start_date), to: to_calendar_date(end_date) };
  });

  const today = to_calendar_date(period.today);
  const from = range?.from;
  // One day picked is a period of one day.
  const to = range?.to ?? from;

  return (
    <>
      <Calendar
        mode="range"
        autoFocus
        resetOnSelect
        selected={range}
        onSelect={setRange}
        defaultMonth={to ?? today}
        today={today}
        disabled={{ after: today }}
      />
      <div className="flex items-center justify-between gap-3 border-t border-border p-3">
        <p className="text-xs text-faint">
          {from ? "First day, then last day" : "Pick the first day"}
        </p>
        <Button
          size="sm"
          disabled={!from || !to}
          onClick={() => {
            if (from && to) onApply(to_day_string(from), to_day_string(to));
          }}
        >
          Show these days
        </Button>
      </div>
    </>
  );
}
