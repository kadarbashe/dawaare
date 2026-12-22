"use client";

import Link from "next/link";
import { useState } from "react";
import { Search } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { format_count, format_date, format_money, plural } from "@/lib/format";
import { round_money } from "@/lib/sale-rules";
import { cn } from "@/lib/utils";
import type { CustomerListItem } from "../queries";

type Tab = "all" | "owing";

// Phones are saved as "+252 63 1234567" or "+252631234567" but typed as "063…",
// "63…" or in full, so only the digits after the country code are compared.
function local_digits(phone: string) {
  return phone.replace(/\D/g, "").replace(/^(252|0)/, "");
}

function matches(customer: CustomerListItem, term: string) {
  if (customer.name.toLowerCase().includes(term)) return true;
  if (!/^[\d\s+()-]+$/.test(term)) return false;
  const digits = local_digits(term);
  return digits !== "" && local_digits(customer.phone).includes(digits);
}

export default function CustomersList({
  customers,
  selected_id,
  onAdd,
}: {
  /** Sorted by name. */
  customers: CustomerListItem[];
  selected_id: string | undefined;
  onAdd: () => void;
}) {
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<Tab>("all");

  const owing = customers
    .filter((customer) => customer.balance > 0)
    .sort((a, b) => b.balance - a.balance);
  const owed = round_money(owing.reduce((sum, c) => sum + c.balance, 0));

  const term = query.trim().toLowerCase();
  const in_tab = tab === "owing" ? owing : customers;
  const shown = term
    ? in_tab.filter((customer) => matches(customer, term))
    : in_tab;

  if (customers.length === 0) {
    return (
      <EmptyState
        title="No customers yet"
        body="Add the people who buy on credit, so you can see what each of them owes."
        action={
          <Button variant="outline" onClick={onAdd}>
            Add a customer
          </Button>
        }
      />
    );
  }

  return (
    <>
      <div className="flex shrink-0 flex-col gap-3 border-b border-border p-4">
        <Input
          type="search"
          lead={<Search aria-hidden />}
          placeholder="Name or phone"
          aria-label="Search customers by name or phone"
          autoComplete="off"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <Segmented
          label="Which customers"
          stretch
          value={tab}
          onChange={setTab}
          options={[
            {
              value: "all",
              label: <TabLabel name="Everyone" count={customers.length} />,
            },
            {
              value: "owing",
              label: <TabLabel name="Owing" count={owing.length} />,
            },
          ]}
        />
        {owing.length > 0 && (
          <p className="text-muted-foreground lg:hidden">
            Owed{" "}
            <span className="font-medium text-foreground tabular-nums">
              {format_money(owed)}
            </span>{" "}
            by {plural(owing.length, "customer")}
          </p>
        )}
      </div>

      {shown.length === 0 ? (
        <EmptyState
          title={
            term
              ? `No match for "${query.trim()}"`
              : "Nobody owes anything"
          }
          body={
            term
              ? tab === "owing"
                ? "Only customers who owe money are searched here."
                : "Try part of the name, or the phone number without +252."
              : "Sales on credit show up here until they are paid off."
          }
          action={
            term ? (
              <Button
                variant="outline"
                onClick={() => {
                  setQuery("");
                  setTab("all");
                }}
              >
                Show everyone
              </Button>
            ) : undefined
          }
        />
      ) : (
        <ul className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto p-2">
          {shown.map((customer) => (
            <li key={customer.id}>
              <CustomerRow
                customer={customer}
                active={customer.id === selected_id}
              />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function TabLabel({ name, count }: { name: string; count: number }) {
  return (
    <>
      {name}
      <span className="font-normal text-faint tabular-nums">
        {format_count(count)}
      </span>
    </>
  );
}

function CustomerRow({
  customer,
  active,
}: {
  customer: CustomerListItem;
  active: boolean;
}) {
  return (
    <Link
      href={`/customers/${customer.id}`}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex min-h-15 items-center gap-3 rounded-lg px-2 py-2 transition-colors duration-150 ease-soft focus-visible:-outline-offset-2",
        active ? "bg-primary/9 dark:bg-primary/14" : "hover:bg-muted",
      )}
    >
      <Avatar name={customer.name} size={36} />
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-3">
          <span className="truncate font-medium">{customer.name}</span>
          {customer.balance > 0 && (
            <span className="shrink-0 text-danger tabular-nums">
              {format_money(customer.balance)}
              <span className="sr-only"> owed</span>
            </span>
          )}
        </span>
        <span className="flex items-baseline justify-between gap-3 text-xs text-muted-foreground">
          <span className="truncate tabular-nums">{customer.phone}</span>
          <span className="shrink-0">
            {customer.last_sale_at
              ? `Bought ${format_date(customer.last_sale_at)}`
              : "No sales yet"}
          </span>
        </span>
      </span>
    </Link>
  );
}
