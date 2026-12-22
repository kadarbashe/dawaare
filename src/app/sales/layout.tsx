import AppShell from "@/components/AppShell";

export const metadata = {
  title: "Sales | Dawaare",
  description: "Every sale and what is still owed",
};

export default function SalesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AppShell>{children}</AppShell>;
}
