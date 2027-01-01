import type { CSSProperties } from "react";

import { Icon } from "@/components/icon/icon";
import { joinClassNames } from "@/lib/styles/class-names";
import type { IconTileProps } from "@/types/icon/icon.types";

export function IconTile({ name, tone, size = "md" }: IconTileProps) {
  return (
    <span
      style={{ "--tone": `var(--tone-${tone})` } as CSSProperties}
      className={joinClassNames(
        "tone-tile flex shrink-0 items-center justify-center",
        size === "md" ? "size-11 rounded-xl" : "size-9 rounded-[10px]",
      )}
    >
      <Icon name={name} className={size === "md" ? "size-5.5" : "size-4.5"} />
    </span>
  );
}
