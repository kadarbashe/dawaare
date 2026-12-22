import { prisma } from "@/lib/db";
import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { round_money } from "@/lib/sale-rules";
import type { Prisma } from "@prisma/client";

export type CustomerHit = {
  id: string;
  name: string;
  phone: string;
  /** What the customer still owes across all their sales. */
  balance: number;
};

/** Finds customers by name or phone. Without a query it lists the newest. */
async function GET(req: NextRequest) {
  try {
    const session = await auth.api.getSession({ headers: req.headers });
    if (!session) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const query = req.nextUrl.searchParams.get("query")?.trim() ?? "";

    const customers = await prisma.customer.findMany({
      where: query ? { OR: name_or_phone(query) } : undefined,
      select: {
        id: true,
        name: true,
        phone: true,
        sales: {
          where: { remaining: { gt: 0 } },
          select: { remaining: true },
        },
      },
      orderBy: query ? { name: "asc" } : { created_at: "desc" },
      take: 8,
    });

    const hits: CustomerHit[] = customers.map(({ sales, ...customer }) => ({
      ...customer,
      balance: round_money(sales.reduce((sum, sale) => sum + sale.remaining, 0)),
    }));

    return Response.json(hits);
  } catch (error) {
    console.error(error);
    return Response.json(
      { error: "Failed to fetch customers" },
      { status: 500 },
    );
  }
}

// Phones are saved as "+252 63 1234567" or "+252 631234567". People type
// "063...", "63..." or paste the full number, so the digits are tried with
// and without the space after the first two.
function name_or_phone(query: string): Prisma.CustomerWhereInput[] {
  const matches: Prisma.CustomerWhereInput[] = [
    { name: { contains: query, mode: "insensitive" } },
  ];

  const digits = query.replace(/\D/g, "").replace(/^(252|0)/, "");
  if (digits && /^[\d\s+()-]+$/.test(query)) {
    matches.push({ phone: { contains: digits } });
    if (digits.length > 2) {
      matches.push({
        phone: { contains: `${digits.slice(0, 2)} ${digits.slice(2)}` },
      });
    }
  }

  return matches;
}

export { GET };
