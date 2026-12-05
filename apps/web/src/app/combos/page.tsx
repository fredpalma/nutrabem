import type { Metadata } from "next";
import { CombosScreen } from "@/components/CombosScreen";

export const metadata: Metadata = { title: "Combos" };

export default function CombosPage() {
  return <CombosScreen />;
}
