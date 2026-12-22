"use client";

import { useId, useState } from "react";
import { Loader2, Plus, Search, X } from "lucide-react";
import CustomerDialog from "@/components/CustomerDialog";
import DialogModal from "@/components/DialogModel";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { format_money } from "@/lib/format";
import { useSearch } from "@/lib/use-search";
import { cn } from "@/lib/utils";
import type { CustomerHit } from "@/app/api/customers/route";
import { useTerminal } from "../_context/TerminalContext";

/** Who the sale is for. Nobody in particular until someone is chosen. */
export default function CustomerPicker() {
  const { customer, chooseCustomer } = useTerminal();
  const [dialog, setDialog] = useState<"pick" | "new" | null>(null);

  return (
    <>
      <div className="flex min-h-14 items-center gap-3 rounded-lg border border-border bg-card py-2 pr-2 pl-3">
        {customer ? (
          <>
            <Avatar name={customer.name} size={36} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{customer.name}</p>
              <p className="truncate text-xs text-faint tabular-nums">
                {customer.phone}
              </p>
              {customer.balance > 0 && (
                <p className="text-xs text-danger tabular-nums">
                  Already owes {format_money(customer.balance)}
                </p>
              )}
            </div>
            <div className="flex items-center">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setDialog("pick")}
              >
                Change
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={`Take ${customer.name} off this sale`}
                onClick={() => chooseCustomer(null)}
              >
                <X aria-hidden />
              </Button>
            </div>
          </>
        ) : (
          <>
            <p className="min-w-0 flex-1">Walk-in customer</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setDialog("pick")}
            >
              Choose customer
            </Button>
          </>
        )}
      </div>

      <DialogModal
        isOpen={dialog === "pick"}
        onClose={() => setDialog(null)}
        title="Choose customer"
        max_width="max-w-md"
        footer={
          <Button
            type="button"
            variant="outline"
            onClick={() => setDialog("new")}
          >
            <Plus aria-hidden />
            New customer
          </Button>
        }
      >
        <CustomerSearch
          onPick={(picked) => {
            chooseCustomer(picked);
            setDialog(null);
          }}
        />
      </DialogModal>

      <CustomerDialog
        isOpen={dialog === "new"}
        onClose={() => setDialog(null)}
        onCreated={({ id, name, phone }) =>
          chooseCustomer({ id, name, phone, balance: 0 })
        }
      />
    </>
  );
}

// Separate from the dialog so every search starts empty.
function CustomerSearch({
  onPick,
}: {
  onPick: (customer: CustomerHit) => void;
}) {
  const list_id = useId();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(0);
  const { items, loading, failed } = useSearch<CustomerHit>(
    "/api/customers",
    query,
    { when_empty: true },
  );

  const term = query.trim();
  const active = Math.min(selected, items.length - 1);
  const option_id = (index: number) => `${list_id}-${index}`;

  const move_to = (index: number) => {
    setSelected(index);
    document
      .getElementById(option_id(index))
      ?.scrollIntoView({ block: "nearest" });
  };

  const handle_key = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (items.length === 0) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      move_to((active + 1) % items.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      move_to((active - 1 + items.length) % items.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      // While loading, the rows still answer the previous search, and the
      // wrong person would end up with the debt.
      if (!loading) onPick(items[active]);
    }
  };

  return (
    <>
      <Input
        type="text"
        role="combobox"
        aria-label="Search customers by name or phone"
        aria-autocomplete="list"
        aria-expanded={items.length > 0}
        aria-controls={list_id}
        aria-activedescendant={
          items.length > 0 ? option_id(active) : undefined
        }
        placeholder="Name or phone"
        autoComplete="off"
        spellCheck={false}
        boxClassName="h-10"
        lead={
          loading ? (
            <Loader2 className="animate-spin" aria-hidden />
          ) : (
            <Search aria-hidden />
          )
        }
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setSelected(0);
        }}
        onKeyDown={handle_key}
      />

      {/* A fixed height, so the dialog holds still while results change. */}
      <div className="-mx-2 mt-3 h-72 overflow-y-auto">
        {items.length > 0 && term === "" && (
          <p className="px-2 pb-1 text-xs text-faint">Newest customers</p>
        )}
        <div
          id={list_id}
          role="listbox"
          aria-label="Customers"
          className={cn(
            "transition-opacity duration-150 ease-soft",
            loading && "opacity-60",
          )}
        >
          {items.map((customer, index) => (
            <div
              key={customer.id}
              id={option_id(index)}
              role="option"
              aria-selected={index === active}
              onClick={() => onPick(customer)}
              onMouseMove={() => setSelected(index)}
              className={cn(
                "flex min-h-14 cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5",
                index === active && "bg-muted",
              )}
            >
              <Avatar name={customer.name} size={36} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">
                  {customer.name}
                </span>
                <span className="block truncate text-xs text-faint tabular-nums">
                  {customer.phone}
                </span>
              </span>
              {customer.balance > 0 && (
                <span className="shrink-0 text-danger tabular-nums">
                  Owes {format_money(customer.balance)}
                </span>
              )}
            </div>
          ))}
        </div>
        {items.length === 0 && (
          <p
            role="status"
            className="px-4 py-16 text-center text-pretty text-muted-foreground"
          >
            {loading
              ? "Loading customers"
              : failed
                ? "The customer list didn't load. Check the connection and try again."
                : term === ""
                  ? "No customers yet. Add the first one with New customer."
                  : `Nobody matches "${term}". Check the spelling, or add them with New customer.`}
          </p>
        )}
      </div>
    </>
  );
}
