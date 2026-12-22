"use client";

import { useState } from "react";
import dayjs from "dayjs";
import { CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { range_from_day_strings, shop_day_key, shop_now } from "@/lib/dates";
import { format_date } from "@/lib/format";

const DAY = "YYYY-MM-DD";

/** Midnight at the shop, so the day stays the same wherever it is read. */
const shop_day = (day: string) => range_from_day_strings(day, day).start;

/** The day a customer promises to pay by, from a calendar. */
export function RepaymentDate({
  id,
  value,
  onChange,
}: {
  id: string;
  value: Date | null;
  onChange: (date: Date) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          aria-label={
            value ? `Pay the rest by ${format_date(value)}` : undefined
          }
          className="w-full justify-between px-3 font-normal"
        >
          {value ? (
            format_date(value)
          ) : (
            <span className="text-faint">Choose a date</span>
          )}
          <CalendarDays className="text-faint" aria-hidden />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="end">
        <DayPick
          value={value}
          onPick={(date) => {
            onChange(date);
            setOpen(false);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}

// Mounts each time the calendar opens, so "today" is right even when the till
// was left open overnight.
function DayPick({
  value,
  onPick,
}: {
  value: Date | null;
  onPick: (date: Date) => void;
}) {
  const [today] = useState(() => dayjs(shop_day_key(new Date())).toDate());
  // The calendar works in the browser's own time zone, the sale in the shop's.
  const selected = value ? dayjs(shop_day_key(value)).toDate() : undefined;

  return (
    <Calendar
      mode="single"
      selected={selected}
      defaultMonth={selected ?? today}
      disabled={{ before: today }}
      onSelect={(date: Date | undefined) => {
        // Pressing the chosen day again reports nothing. It stays chosen.
        const day = date ?? selected;
        if (day) onPick(shop_day(dayjs(day).format(DAY)));
      }}
    />
  );
}

/** The usual promises, one press each. */
export function RepaymentShortcuts({
  onChange,
}: {
  onChange: (date: Date) => void;
}) {
  return (
    <div className="flex gap-2">
      {[7, 14, 30].map((days) => (
        <Button
          key={days}
          type="button"
          variant="secondary"
          size="sm"
          className="flex-1"
          aria-label={`Pay the rest in ${days} days`}
          onClick={() => onChange(shop_day(shop_now().add(days, "day").format(DAY)))}
        >
          {days} days
        </Button>
      ))}
    </div>
  );
}
