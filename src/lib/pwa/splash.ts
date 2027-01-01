import { SPLASH_SCREENS, SPLASH_THEMES } from "@/constants/pwa/pwa.constants";

export const splashImages = SPLASH_SCREENS.flatMap(({ width, height, ratio }) =>
  SPLASH_THEMES.map((theme) => ({
    name: `${width}x${height}x${ratio}-${theme}`,
    theme,
    width: width * ratio,
    height: height * ratio,
    media: `(prefers-color-scheme: ${theme}) and (device-width: ${width}px) and (device-height: ${height}px) and (-webkit-device-pixel-ratio: ${ratio}) and (orientation: portrait)`,
  })),
);
