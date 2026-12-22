import CustomersFrame from "../_components/CustomersFrame";
import { get_customer_list } from "../queries";

// Balances and "days late" change from one visit to the next, so these pages
// are never built ahead of time.
export const dynamic = "force-dynamic";

/**
 * Keeps the customer list, its search and its scroll position in place while
 * the page beside it changes. It is a group of its own so that the loading
 * screen one level up covers the list as well.
 */
export default async function BookLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <CustomersFrame customers={await get_customer_list()}>
      {children}
    </CustomersFrame>
  );
}
