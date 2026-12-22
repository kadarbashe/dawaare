import AppShell from "@/components/AppShell";

export const metadata = {
  title: "Customers | Dawaare",
  description: "Customers and what they owe",
};

export default function CustomersLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AppShell>{children}</AppShell>;
}
