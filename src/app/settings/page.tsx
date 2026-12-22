import { headers } from "next/headers";
import PageBody from "@/components/PageBody";
import Topbar from "@/components/Topbar";
import { Card, EmptyState } from "@/components/ui/card";
import { auth } from "@/lib/auth";
import { is_admin } from "@/lib/auth-guard";
import { prisma } from "@/lib/db";
import AddSeller from "./_components/AddSeller";
import Categories from "./_components/Categories";
import ExchangeRate from "./_components/ExchangeRate";
import Profile from "./_components/Profile";
import SellersList from "./_components/SellersList";
import SettingsTabs, { type SettingsTab } from "./_components/SettingsTabs";

const tabs: SettingsTab[] = ["shop", "profile", "sellers"];

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string | string[] }>;
}) {
  const { tab: asked } = await searchParams;

  // Sellers only get their own profile, whatever the address says. The shop
  // settings and the list of staff aren't loaded for them at all.
  if (!(await is_admin())) {
    return (
      <>
        <Topbar page="Settings" />
        <PageBody>
          <ProfileSection />
        </PageBody>
      </>
    );
  }

  const tab = tabs.find((name) => name === asked) ?? "shop";

  return (
    <>
      <Topbar page="Settings">{tab === "sellers" && <AddSeller />}</Topbar>
      <PageBody>
        <SettingsTabs tab={tab}>
          {tab === "shop" ? (
            <ShopSection />
          ) : tab === "sellers" ? (
            <SellersSection />
          ) : (
            <ProfileSection />
          )}
        </SettingsTabs>
      </PageBody>
    </>
  );
}

async function ShopSection() {
  // Counted from the products themselves; the stored count can drift.
  const product_groups = prisma.product.groupBy({
    by: ["category"],
    _count: { _all: true },
  });
  const [rate, categories, groups] = await Promise.all([
    prisma.exchangeRate.findUnique({
      where: { currency: "SLSH" },
      select: { rate: true, updated_at: true },
    }),
    prisma.itemsCategory.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    product_groups,
  ]);
  const counts = new Map(
    groups.map((group) => [group.category, group._count._all]),
  );

  return (
    <div className="flex w-full max-w-3xl flex-col gap-6">
      <ExchangeRate saved={rate} />
      <Categories
        categories={categories.map((category) => ({
          ...category,
          product_count: counts.get(category.name) ?? 0,
        }))}
      />
    </div>
  );
}

async function ProfileSection() {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    return (
      <Card className="w-full max-w-3xl">
        <EmptyState
          title="You're signed out"
          body="Sign in again to see your profile."
        />
      </Card>
    );
  }

  const { user } = session;
  return (
    <div className="flex w-full max-w-3xl flex-col gap-6">
      <Profile
        user={{
          name: user.name,
          email: user.email,
          number: user.number ?? "",
          image: user.image ?? "",
          role: user.role,
        }}
      />
    </div>
  );
}

async function SellersSection() {
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
      emailVerified: true,
      image: true,
      number: true,
      role: true,
      createdAt: true,
    },
  });

  return (
    <div className="w-full max-w-3xl">
      <SellersList users={users} />
    </div>
  );
}
