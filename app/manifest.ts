import type { MetadataRoute } from "next";

// Lets students add KBU Canvas to their phone's home screen (needed on iPhones for notifications).
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "KBU Canvas",
    short_name: "KBU Canvas",
    description: "MEL at Khangchendzonga Buddhist University",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#fffdf5",
    theme_color: "#1e0e2a",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
