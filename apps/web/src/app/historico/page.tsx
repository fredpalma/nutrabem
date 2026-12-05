import type { Metadata } from "next";
import { HistoryScreen } from "@/components/HistoryScreen";

export const metadata: Metadata = { title: "Histórico" };

export default function HistoricoPage() {
  return <HistoryScreen />;
}
