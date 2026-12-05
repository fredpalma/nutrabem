"use client";

import { useMemo } from "react";
import { DEMO_FOODS } from "@/data/demo-foods";
import { buildCatalog } from "./catalog";
import type { Catalog } from "./catalog";
import { useAppStore } from "./store";

export function useCatalog(): Catalog {
  const { state } = useAppStore();
  return useMemo(() => buildCatalog(DEMO_FOODS, state.recipes), [state.recipes]);
}
