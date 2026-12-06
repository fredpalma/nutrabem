import { HistoryScreen } from "@/components/HistoryScreen";
import { pageTitle } from "@/i18n/server";

export const generateMetadata = pageTitle((t) => t.titles.history);

export default function Page() {
  return <HistoryScreen />;
}
