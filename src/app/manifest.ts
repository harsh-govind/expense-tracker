import type { MetadataRoute } from "next";

import {
  APP_COLORS,
  APP_DESCRIPTION,
  APP_ICON_SIZES,
  APP_NAME,
  APP_ROUTES,
  APP_SHORT_NAME,
} from "@/constants/app/app.constants";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: APP_NAME,
    short_name: APP_SHORT_NAME,
    description: APP_DESCRIPTION,
    id: APP_ROUTES.home,
    start_url: APP_ROUTES.home,
    scope: "/",
    display: "standalone",
    background_color: APP_COLORS.light,
    theme_color: APP_COLORS.light,
    categories: ["finance"],
    shortcuts: [{ name: "Add expense", url: APP_ROUTES.add }],
    icons: APP_ICON_SIZES.slice(1).flatMap((size) =>
      (["any", "maskable"] as const).map((purpose) => ({
        src: `/icon/${size}`,
        sizes: `${size}x${size}`,
        type: "image/png",
        purpose,
      })),
    ),
  };
}
