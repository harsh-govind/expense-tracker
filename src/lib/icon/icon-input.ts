import { PICKER_ICONS } from "@/constants/icon/icon.constants";
import { TONES } from "@/constants/icon/tone.constants";
import type { PickerIconName } from "@/types/icon/icon.types";
import type { ToneName } from "@/types/icon/tone.types";

export const PICKER_ICON_NAMES = Object.keys(PICKER_ICONS) as PickerIconName[];

export function parseIcon(value: unknown): PickerIconName | null {
  return PICKER_ICON_NAMES.find((name) => name === value) ?? null;
}

export function parseTone(value: unknown): ToneName {
  return TONES.find((tone) => tone === value) ?? "gray";
}
