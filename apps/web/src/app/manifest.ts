import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "NutraBem — diário alimentar e IQD",
    short_name: "NutraBem",
    description:
      "Diário alimentar e Índice de Qualidade da Dieta (IQD-R), com transparência e sem culpa.",
    lang: "pt-BR",
    start_url: "/diario",
    scope: "/",
    display: "standalone",
    background_color: "#fafaf9",
    theme_color: "#1f7a4d",
    icons: [
      { src: "/icones/icone-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icones/icone-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icones/icone-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
