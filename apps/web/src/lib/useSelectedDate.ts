"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";
import { todayLocal } from "@/application/diary";
import type { IsoDate } from "@/application/types";

const ISO = /^\d{4}-\d{2}-\d{2}$/;

/** Data selecionada na URL (?data=AAAA-MM-DD), compartilhável entre Diário e IQD. */
export function useSelectedDate(): [IsoDate, (d: IsoDate) => void] {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const raw = params.get("data");
  const date = useMemo(() => (raw && ISO.test(raw) ? raw : todayLocal(new Date())), [raw]);
  const setDate = useCallback(
    (d: IsoDate) => router.replace(`${pathname}?data=${d}`, { scroll: false }),
    [router, pathname],
  );
  return [date, setDate];
}
