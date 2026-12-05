"use client";

import { useMemo } from "react";
import { TACO_FOODS } from "@/data/taco";
import { buildCatalog } from "./catalog";
import type { Catalog } from "./catalog";
import { useAppStore } from "./store";

export function useCatalog(): Catalog {
  const { state } = useAppStore();
  return useMemo(() => buildCatalog(TACO_FOODS, state.recipes), [state.recipes]);
}
