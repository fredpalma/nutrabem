import { RecipesScreen } from "@/components/RecipesScreen";
import { pageTitle } from "@/i18n/server";

export const generateMetadata = pageTitle((t) => t.titles.recipes);

export default function Page() {
  return <RecipesScreen />;
}
