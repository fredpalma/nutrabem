import { PrivacyScreen } from "@/components/PrivacyScreen";
import { pageTitle } from "@/i18n/server";

export const generateMetadata = pageTitle((t) => t.titles.privacy);

export default function Page() {
  return <PrivacyScreen />;
}
