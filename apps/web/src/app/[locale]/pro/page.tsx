import { ProScreen } from "@/components/ProScreen";
import { pageTitle } from "@/i18n/server";

export const generateMetadata = pageTitle((t) => t.titles.pro);

export default function Page() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">NutraBem Pro</h1>
      <ProScreen />
    </div>
  );
}
