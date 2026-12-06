import type { MetadataRoute } from "next";

// Permite "Adicionar à tela inicial" no celular e abrir como app
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "EstoqueVivo",
    short_name: "EstoqueVivo",
    description: "Controle de estoque e validade com alertas automáticos.",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#171717",
    lang: "pt-BR",
    icons: [
      { src: "/icon", sizes: "512x512", type: "image/png" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
