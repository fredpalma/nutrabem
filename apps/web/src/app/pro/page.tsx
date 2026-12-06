import type { Metadata } from "next";
import { ProScreen } from "@/components/ProScreen";

export const metadata: Metadata = { title: "NutraBem Pro" };

export default function ProPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">NutraBem Pro</h1>
      <ProScreen />
    </div>
  );
}
