import { redirect } from "next/navigation";

// next.config.ts already sends "/" to the sales page. This covers any client
// navigation that skips that rule.
export default function Home() {
  redirect("/sales");
}
