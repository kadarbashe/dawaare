"use client";

import { createContext, useContext } from "react";

type Shell = {
  open_nav: () => void;
  open_search: () => void;
};

export const ShellContext = createContext<Shell>({
  open_nav: () => {},
  open_search: () => {},
});

/** Lets any page header open the menu and the search. */
export function useShell() {
  return useContext(ShellContext);
}
