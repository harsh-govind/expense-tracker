import type {
  INTERFACE_ICONS,
  PICKER_ICONS,
} from "@/constants/icon/icon.constants";
import type { ToneName } from "@/types/icon/tone.types";

export interface IconShape {
  tint?: string;
  line?: string;
}

export type PickerIconName = keyof typeof PICKER_ICONS;

export type IconName = PickerIconName | keyof typeof INTERFACE_ICONS;

export interface IconProps {
  name: IconName;
  className?: string;
}

export interface IconTileProps {
  name: IconName;
  tone: ToneName;
  size?: "sm" | "md";
}

export interface IconPickerProps {
  value: PickerIconName | null;
  tone: ToneName;
  onChange: (value: PickerIconName) => void;
}

export interface TonePickerProps {
  value: ToneName;
  onChange: (value: ToneName) => void;
}
