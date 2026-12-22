import AppShell from "@/components/AppShell";

export const metadata = {
  title: "Terminal | Dawaare",
  description: "Ring up a sale",
};

export default function TerminalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AppShell>{children}</AppShell>;
}
