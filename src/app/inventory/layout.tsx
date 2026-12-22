import AppShell from "@/components/AppShell";

export const metadata = {
  title: "Inventory | Dawaare",
  description: "Products, prices and stock",
};

export default function InventoryLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AppShell>{children}</AppShell>;
}
