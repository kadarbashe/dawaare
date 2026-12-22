import Link from "next/link";
import { Plus } from "lucide-react";
import PageBody from "@/components/PageBody";
import Topbar from "@/components/Topbar";
import { Button } from "@/components/ui/button";
import { is_admin } from "@/lib/auth-guard";
import { read_page, read_status, resolve_period } from "./filters";
import { get_sale, get_sales, get_sale_stats } from "./queries";
import SalesClient from "./_components/SalesClient";

export default async function SalesPage({
  searchParams,
}: {
  searchParams: Promise<{
    page?: string;
    filter?: string;
    start_date?: string;
    end_date?: string;
    status?: string;
    sale?: string;
  }>;
}) {
  const params = await searchParams;
  const period = resolve_period(params);
  const status = read_status(params.status);
  const linked_id = typeof params.sale === "string" ? params.sale : null;

  const [list, stats, linked_sale, can_void] = await Promise.all([
    get_sales(read_page(params.page), period.range, status),
    get_sale_stats(period.range),
    linked_id ? get_sale(linked_id) : null,
    is_admin(),
  ]);

  return (
    <>
      <Topbar page="Sales">
        <Button asChild>
          <Link href="/terminal">
            <Plus aria-hidden />
            New sale
          </Link>
        </Button>
      </Topbar>

      <PageBody>
        <SalesClient
          list={list}
          stats={stats}
          period={period}
          status={status}
          linked_sale={linked_sale}
          can_void={can_void}
        />
      </PageBody>
    </>
  );
}
