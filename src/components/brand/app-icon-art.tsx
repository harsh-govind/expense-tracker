import { APP_COLORS } from "@/constants/app/app.constants";
import type { AppIconArtProps } from "@/types/pwa/pwa.types";

export function AppIconArt({ size }: AppIconArtProps) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: APP_COLORS.ink,
      }}
    >
      <svg width={size} height={size} viewBox="0 0 32 32">
        <path
          d="M10 9h12M10 14h12M12 9c8 0 8 9 0 9h-2l8 6"
          fill="none"
          stroke="#ffffff"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}
