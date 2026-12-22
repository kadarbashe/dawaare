"use client";

import { useRef } from "react";

/**
 * Radix only gives focus back to its own Trigger, and our dialogs are opened
 * from anywhere. These two handlers remember what had focus and return to it.
 */
export function useReturnFocus() {
  const opener = useRef<HTMLElement | null>(null);

  const remember = () => {
    opener.current = document.activeElement as HTMLElement | null;
  };

  const give_back = (event: Event) => {
    event.preventDefault();
    opener.current?.focus();
  };

  return { remember, give_back };
}
