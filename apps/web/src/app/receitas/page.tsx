import type { Metadata } from "next";
import { RecipesScreen } from "@/components/RecipesScreen";

export const metadata: Metadata = { title: "Receitas" };

export default function ReceitasPage() {
  return <RecipesScreen />;
}
