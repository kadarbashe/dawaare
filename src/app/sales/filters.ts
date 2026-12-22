import {
  range_from_day_strings,
  resolve_range,
  shop_day_key,
  shop_now,
  type DateRange,
} from "@/lib/dates";

const PRESETS = ["daily", "weekly", "monthly", "all"] as const;
export type Preset = (typeof PRESETS)[number];

export type Period = {
  /** "custom" when the address has its own start and end dates. */
  filter: Preset | "custom";
  range: DateRange;
  /** Today on the shop's calendar, "YYYY-MM-DD". */
  today: string;
};

/**
 * Reads the period from the address: `start_date` and `end_date` for a range
 * someone picked, or `filter` for one of the presets. Without either it is the
 * last 30 days.
 */
export function resolve_period(params: {
  filter?: string;
  start_date?: string;
  end_date?: string;
}): Period {
  const today = shop_now().format("YYYY-MM-DD");
  const start = read_day(params.start_date);
  const end = read_day(params.end_date);

  if (start || end) {
    const from = start ?? end ?? today;
    const to = end ?? today;
    return {
      filter: "custom",
      range:
        from <= to
          ? range_from_day_strings(from, to)
          : range_from_day_strings(to, from),
      today,
    };
  }

  const filter = PRESETS.find((preset) => preset === params.filter) ?? "monthly";
  return { filter, range: resolve_range(filter).current, today };
}

function read_day(value: string | undefined) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  return Number.isNaN(Date.parse(value)) ? null : value;
}

/** First and last day of a period as "YYYY-MM-DD", for the calendar. */
export function period_days({ range }: Period) {
  return {
    start_date: shop_day_key(range.start),
    end_date: shop_day_key(range.end),
  };
}

const STATUSES = ["paid", "partial", "unpaid"] as const;
export type StatusFilter = (typeof STATUSES)[number] | "all";

export function read_status(value: string | undefined): StatusFilter {
  return STATUSES.find((status) => status === value) ?? "all";
}

/** Page numbers count from 1. Anything else in the address means page 1. */
export function read_page(value: string | undefined) {
  const page = Number(value);
  return Number.isSafeInteger(page) && page > 0 ? page : 1;
}
