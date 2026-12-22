import AppShell from "@/components/AppShell";

export const metadata = {
  title: "Dashboard | Dawaare",
  description: "Today's takings, stock and debts",
};

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AppShell>{children}</AppShell>;
}
