import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Precision HQ",
    short_name: "Precision HQ",
    description:
      "Trading education for Gold and FX - journal, dashboard and mentorship.",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#0A0800",
    theme_color: "#0A0800",
    icons: [
      {
        src: "/brand/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/brand/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
