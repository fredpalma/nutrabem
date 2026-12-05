import type { Metadata } from "next";
import { ProfileScreen } from "@/components/ProfileScreen";

export const metadata: Metadata = { title: "Perfil e metas" };

export default function PerfilPage() {
  return <ProfileScreen />;
}
