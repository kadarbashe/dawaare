"use client";

import { useEffect, useState } from "react";

type Answer<T> = { key: string; items: T[]; failed: boolean };

/**
 * Asks `${path}?query=` shortly after typing stops and drops answers that
 * arrive late. The last items stay in place while new ones load, so the list
 * doesn't jump.
 */
export function useSearch<T>(
  path: string,
  query: string,
  { when_empty = false }: { when_empty?: boolean } = {},
) {
  const term = query.trim();
  const active = term !== "" || when_empty;
  const [answer, setAnswer] = useState<Answer<T> | null>(null);

  useEffect(() => {
    if (!active) return;

    const controller = new AbortController();
    const timer = setTimeout(
      async () => {
        try {
          const response = await fetch(
            `${path}?query=${encodeURIComponent(term)}`,
            { signal: controller.signal },
          );
          if (!response.ok) throw new Error(`Search failed: ${response.status}`);
          setAnswer({ key: term, items: await response.json(), failed: false });
        } catch {
          if (!controller.signal.aborted) {
            setAnswer({ key: term, items: [], failed: true });
          }
        }
      },
      term === "" ? 0 : 180,
    );

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [path, term, active]);

  return {
    items: active ? (answer?.items ?? []) : [],
    loading: active && answer?.key !== term,
    failed: active && answer?.key === term && answer.failed,
  };
}
