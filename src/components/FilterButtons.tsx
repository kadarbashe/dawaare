"use client";

import { useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Segmented } from "./ui/segmented";

const periods = [
  { value: "daily", label: "Today" },
  { value: "weekly", label: "7 days" },
  { value: "monthly", label: "30 days" },
  { value: "all", label: "All time" },
];

/** Sets the period for the whole page, kept in the address bar. */
export default function FilterButtons() {
  const router = useRouter();
  const search_params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const current = search_params.get("filter") ?? "daily";

  const set_period = (period: string) => {
    const params = new URLSearchParams(search_params.toString());
    params.set("filter", period);
    startTransition(() => {
      router.push(`?${params.toString()}`, { scroll: false });
    });
  };

  return (
    <Segmented
      label="Period"
      options={periods}
      value={current}
      onChange={set_period}
      className={pending ? "opacity-60" : undefined}
    />
  );
}
