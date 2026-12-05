import type { Metadata } from "next";
import { PrivacyScreen } from "@/components/PrivacyScreen";

export const metadata: Metadata = { title: "Meus dados" };

export default function PrivacidadePage() {
  return <PrivacyScreen />;
}
