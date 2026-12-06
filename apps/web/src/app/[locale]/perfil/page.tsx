import { ProfileScreen } from "@/components/ProfileScreen";
import { pageTitle } from "@/i18n/server";

export const generateMetadata = pageTitle((t) => t.titles.profile);

export default function Page() {
  return <ProfileScreen />;
}
