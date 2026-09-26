import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Victory Design & Construction (VDCBD)",
    short_name: "VDCBD",
    description:
      "Premier architectural design, structural engineering consultancy, interior design, and professional engineering training in Bangladesh.",
    start_url: "/",
    display: "standalone",
    background_color: "#09090b",
    theme_color: "#09090b",
    orientation: "portrait-primary",
    icons: [
      {
        src: "/logo.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/logo.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/logo-transparent.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
    categories: ["business", "engineering", "architecture", "education"],
    lang: "en",
    dir: "ltr",
  };
}
