"use client";

import Link from "next/link";
import { useState } from "react";

import { Icon } from "@/components/icon/icon";
import { PlainButton } from "@/components/ui/plain-button";
import { Sheet } from "@/components/ui/sheet";
import { MORE_ITEMS } from "@/constants/layout/layout.constants";
import { joinClassNames } from "@/lib/styles/class-names";
import type { MoreMenuProps } from "@/types/layout/layout.types";

export function MoreMenu({ activeHref }: MoreMenuProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <PlainButton
        aria-haspopup="dialog"
        onClick={() => setIsOpen(true)}
        className={joinClassNames(
          "flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium",
          activeHref ? "text-foreground" : "text-subtle",
        )}
      >
        <Icon name="menu" className="size-6" />
        More
      </PlainButton>
      <Sheet title="More" isOpen={isOpen} onClose={() => setIsOpen(false)}>
        <ul className="grid grid-cols-3 gap-2">
          {MORE_ITEMS.map(({ label, href, icon }) => (
            <li key={href}>
              <Link
                href={href}
                aria-current={href === activeHref ? "page" : undefined}
                onClick={() => setIsOpen(false)}
                className={joinClassNames(
                  "flex min-h-20 flex-col items-center justify-center gap-1.5 rounded-2xl text-[13px] font-medium",
                  href === activeHref ? "bg-muted" : "hover:bg-muted",
                )}
              >
                <Icon name={icon} className="size-6" />
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </Sheet>
    </>
  );
}
