"use client";

import { useRouter, useSelectedLayoutSegments } from "next/navigation";
import { useState } from "react";
import toast from "react-hot-toast";
import { Plus } from "lucide-react";
import CustomerDialog from "@/components/CustomerDialog";
import Topbar from "@/components/Topbar";
import { Button } from "@/components/ui/button";
import { receipt_number } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { CustomerListItem } from "../queries";
import CustomersList from "./CustomersList";

/**
 * The list on the left and the open customer on the right. On small screens
 * only one of the two shows, and an open customer gets a way back to the list.
 */
export default function CustomersFrame({
  customers,
  children,
}: {
  customers: CustomerListItem[];
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [is_adding, setIsAdding] = useState(false);

  // [customer id, sale id], as far as the address goes.
  const segments = useSelectedLayoutSegments();
  const customer_id = segments.at(0);
  const sale_id = segments.at(1);
  const customer_name =
    customers.find((customer) => customer.id === customer_id)?.name ??
    "Customer";

  return (
    <>
      <div className={cn("shrink-0", customer_id && "max-lg:hidden")}>
        <Topbar page="Customers">
          <Button onClick={() => setIsAdding(true)}>
            <Plus aria-hidden />
            New customer
          </Button>
        </Topbar>
      </div>
      {customer_id && (
        <div className="shrink-0 lg:hidden">
          <Topbar
            page={sale_id ? `Sale ${receipt_number(sale_id)}` : customer_name}
            back={
              sale_id
                ? {
                    href: `/customers/${customer_id}`,
                    label: `Back to ${customer_name}`,
                  }
                : { href: "/customers", label: "Back to all customers" }
            }
          />
        </div>
      )}

      <div className="flex min-h-0 flex-1">
        <div
          className={cn(
            "flex min-h-0 w-full flex-col border-border lg:w-85 lg:shrink-0 lg:border-r",
            customer_id && "max-lg:hidden",
          )}
        >
          <CustomersList
            customers={customers}
            selected_id={customer_id}
            onAdd={() => setIsAdding(true)}
          />
        </div>
        {/* Content on this side sizes itself to the pane, not the screen. */}
        <div
          className={cn(
            "@container flex min-h-0 min-w-0 flex-1 flex-col",
            !customer_id && "max-lg:hidden",
          )}
        >
          {children}
        </div>
      </div>

      <CustomerDialog
        isOpen={is_adding}
        onClose={() => setIsAdding(false)}
        onCreated={(customer) => {
          toast.success("Customer saved");
          router.push(`/customers/${customer.id}`);
        }}
      />
    </>
  );
}
