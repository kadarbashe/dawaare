"use client";

import { useOptimistic, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Segmented, type SegmentedOption } from "@/components/ui/segmented";
import { cn } from "@/lib/utils";

export type SettingsTab = "shop" | "profile" | "sellers";

const options: SegmentedOption<SettingsTab>[] = [
  { value: "shop", label: "Shop" },
  { value: "profile", label: "Profile" },
  { value: "sellers", label: "Sellers" },
];

/** Switches between the sections of the settings page, kept in the URL. */
export default function SettingsTabs({
  tab,
  children,
}: {
  tab: SettingsTab;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [chosen, setChosen] = useOptimistic(tab);

  const go_to = (next: SettingsTab) => {
    startTransition(() => {
      setChosen(next);
      router.push(`/settings?tab=${next}`, { scroll: false });
    });
  };

  return (
    <>
      <Segmented
        label="Section"
        options={options}
        value={chosen}
        onChange={go_to}
        className="self-start"
      />
      <div
        className={cn(
          "transition-opacity duration-150 ease-soft",
          pending && "opacity-60",
        )}
        aria-busy={pending}
      >
        {children}
      </div>
    </>
  );
}
