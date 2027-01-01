import { INTERFACE_ICONS, PICKER_ICONS } from "@/constants/icon/icon.constants";
import type { IconName, IconProps, IconShape } from "@/types/icon/icon.types";

const ICONS: Record<IconName, IconShape> = {
  ...PICKER_ICONS,
  ...INTERFACE_ICONS,
};

export function Icon({ name, className = "size-5" }: IconProps) {
  const { tint, line } = ICONS[name];

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      {tint ? <path d={tint} fill="currentColor" fillOpacity="0.2" /> : null}
      {line ? <path d={line} /> : null}
    </svg>
  );
}
