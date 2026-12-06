import { ReportsScreen } from "@/components/ReportsScreen";
import { pageTitle } from "@/i18n/server";

export const generateMetadata = pageTitle((t) => t.titles.reports);

export default function Page() {
  return <ReportsScreen />;
}
