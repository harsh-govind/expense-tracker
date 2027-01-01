import type { CSSProperties } from "react";

import { joinClassNames } from "@/lib/styles/class-names";
import type { PersonAvatarProps } from "@/types/person/person.types";

export function PersonAvatar({ name, tone, size = "md" }: PersonAvatarProps) {
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => Array.from(word)[0] ?? "")
    .join("")
    .toUpperCase();

  return (
    <span
      aria-hidden="true"
      style={{ "--tone": `var(--tone-${tone})` } as CSSProperties}
      className={joinClassNames(
        "tone-tile flex shrink-0 items-center justify-center rounded-full font-semibold",
        size === "md" ? "size-11 text-sm" : "size-7 text-[11px]",
      )}
    >
      {initials}
    </span>
  );
}
