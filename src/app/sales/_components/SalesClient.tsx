"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useOptimistic, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, EmptyState, Stat, StatStrip } from "@/components/ui/card";
import { Segmented } from "@/components/ui/segmented";
import { Pager } from "@/components/ui/table";
import {
  format_count,
  format_date_time,
  format_money,
  plural,
} from "@/lib/format";
import { cn } from "@/lib/utils";
import { PAGE_SIZE } from "../constants";
import type { Period, Preset, StatusFilter } from "../filters";
import type { SaleRow, SalesPage, SaleStats } from "../queries";
import PeriodPicker from "./PeriodPicker";
import SaleDetails from "./SaleDetails";
import SalesTable from "./SalesTable";

const status_options: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "paid", label: "Paid" },
  { value: "partial", label: "Part paid" },
  { value: "unpaid", label: "Unpaid" },
];

/** The address with some of its params changed. Null takes a param out. */
function sales_url(
  current: URLSearchParams,
  changes: Record<string, string | null>,
) {
  const params = new URLSearchParams(current);
  for (const [key, value] of Object.entries(changes)) {
    if (value === null) params.delete(key);
    else params.set(key, value);
  }
  const query = params.toString();
  return query ? `/sales?${query}` : "/sales";
}

export default function SalesClient({
  list,
  stats,
  period,
  status,
  linked_sale,
  can_void,
}: {
  list: SalesPage;
  stats: SaleStats;
  period: Period;
  status: StatusFilter;
  /** The sale named in the address, which may be on another page. */
  linked_sale: SaleRow | null;
  can_void: boolean;
}) {
  const router = useRouter();
  const search_params = useSearchParams();
  const [pending, startTransition] = useTransition();
  // The buttons move at once, while the list behind them is still loading.
  const [shown_filter, setShownFilter] = useOptimistic(period.filter);
  const [shown_status, setShownStatus] = useOptimistic(status);

  // The open sale lives in the address, so it can be linked to and the back
  // button closes it. The address takes a moment to catch up after closing;
  // `closed_id` hides the dialog straight away.
  const [closed_id, setClosedId] = useState<string | null>(null);
  const address_id = search_params.get("sale");
  if (closed_id !== null && closed_id !== address_id) setClosedId(null);

  const open_id = address_id === closed_id ? null : address_id;
  const open_sale =
    list.sales.find((sale) => sale.id === open_id) ??
    (linked_sale?.id === open_id ? linked_sale : null);

  const load = (changes: Record<string, string | null>, now?: () => void) => {
    startTransition(() => {
      now?.();
      router.push(
        sales_url(search_params, { page: null, sale: null, ...changes }),
        { scroll: false },
      );
    });
  };

  // The rows are already here, so opening one only changes the address and
  // doesn't ask the server for the page again.
  const open = (sale_id: string) => {
    window.history.pushState(
      { opened_here: true },
      "",
      sales_url(search_params, { sale: sale_id }),
    );
  };

  const close = () => {
    setClosedId(address_id);
    if (window.history.state?.opened_here) {
      window.history.back();
    } else {
      window.history.replaceState(
        null,
        "",
        sales_url(search_params, { sale: null }),
      );
    }
  };

  const show_preset = (filter: Preset) =>
    load({ filter, start_date: null, end_date: null }, () =>
      setShownFilter(filter),
    );

  const show_status = (next: StatusFilter) =>
    load({ status: next === "all" ? null : next }, () => setShownStatus(next));

  return (
    <>
      <PeriodPicker
        period={period}
        selected={shown_filter}
        onPreset={show_preset}
        onRange={(start_date, end_date) =>
          load({ filter: null, start_date, end_date }, () =>
            setShownFilter("custom"),
          )
        }
      />

      {open_id && !open_sale && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <p role="status">
            That sale isn&apos;t here any more. It may have been voided.
          </p>
          <Button
            variant="link"
            size="xs"
            className="px-0 text-sm"
            onClick={close}
          >
            Dismiss
          </Button>
        </div>
      )}

      <div
        aria-busy={pending}
        className={cn(
          "flex flex-col gap-6 transition-opacity duration-150 ease-soft",
          pending && "opacity-60",
        )}
      >
        <StatStrip>
          <Stat
            label="Sales total"
            value={format_money(stats.total_revenue)}
            note={
              stats.last_sale_at
                ? `Last sale ${format_date_time(stats.last_sale_at)}`
                : undefined
            }
          />
          <Stat
            label="Number of sales"
            value={format_count(stats.total_sales_count)}
            note={
              stats.total_sales_count > 0
                ? `${format_money(stats.avg_order_value)} each on average`
                : undefined
            }
          />
          <Stat
            label="Collected so far"
            value={format_money(stats.collected)}
            note="On these sales"
          />
          <Stat
            label="Still owed"
            value={format_money(stats.still_owed)}
            note={
              stats.owing_count > 0
                ? `On ${plural(stats.owing_count, "sale")}`
                : "Nothing left to collect"
            }
            tone={stats.owing_count > 0 ? "bad" : "plain"}
          />
        </StatStrip>

        <Card>
          <CardHeader
            title={plural(list.total, "sale")}
            action={
              <Segmented
                label="Payment status"
                options={status_options}
                value={shown_status}
                onChange={show_status}
              />
            }
          />
          {list.sales.length === 0 ? (
            <NoSales
              period={period}
              status={status}
              onAllTime={() => show_preset("all")}
              onAllStatuses={() => show_status("all")}
            />
          ) : (
            <SalesTable
              sales={list.sales}
              day_totals={list.day_totals}
              onOpen={open}
            />
          )}
          <Pager
            page={list.page}
            page_size={PAGE_SIZE}
            total={list.total}
            pending={pending}
            onPage={(page) => load({ page: String(page) })}
          />
        </Card>
      </div>

      <SaleDetails sale={open_sale} can_void={can_void} onClose={close} />
    </>
  );
}

function NoSales({
  period,
  status,
  onAllTime,
  onAllStatuses,
}: {
  period: Period;
  status: StatusFilter;
  onAllTime: () => void;
  onAllStatuses: () => void;
}) {
  if (status !== "all") {
    const label = status_options.find(({ value }) => value === status)?.label;
    return (
      <EmptyState
        className="border-t border-border"
        title={`No ${label?.toLowerCase()} sales in this period`}
        action={
          <Button variant="outline" onClick={onAllStatuses}>
            Show all sales
          </Button>
        }
      />
    );
  }

  if (period.filter === "all") {
    return (
      <EmptyState
        className="border-t border-border"
        title="No sales yet"
        body="Every sale you ring up on the terminal is listed here."
        action={
          <Button variant="outline" asChild>
            <Link href="/terminal">Ring up a sale</Link>
          </Button>
        }
      />
    );
  }

  return (
    <EmptyState
      className="border-t border-border"
      title={
        period.filter === "daily"
          ? "No sales yet today"
          : "No sales in this period"
      }
      action={
        <Button variant="outline" onClick={onAllTime}>
          Show all time
        </Button>
      }
    />
  );
}
