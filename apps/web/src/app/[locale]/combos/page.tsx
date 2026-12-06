import { CombosScreen } from "@/components/CombosScreen";
import { pageTitle } from "@/i18n/server";

export const generateMetadata = pageTitle((t) => t.titles.combos);

export default function Page() {
  return <CombosScreen />;
}
