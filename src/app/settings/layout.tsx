import AppShell from "@/components/AppShell";

export const metadata = {
  title: "Settings | Dawaare",
  description: "Shop, profile and sellers",
};

export default function SettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AppShell>{children}</AppShell>;
}
