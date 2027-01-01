import { ImageResponse } from "next/og";

import { AppIconArt } from "@/components/brand/app-icon-art";
import { APP_ICON_SIZES } from "@/constants/app/app.constants";
import type { AppIconProps } from "@/types/pwa/pwa.types";

const contentType = "image/png";

export function generateImageMetadata() {
  return APP_ICON_SIZES.map((size) => ({
    id: String(size),
    size: { width: size, height: size },
    contentType,
  }));
}

export default async function Icon({ id }: AppIconProps) {
  const size = Number(await id);

  return new ImageResponse(<AppIconArt size={size} />, {
    width: size,
    height: size,
  });
}
