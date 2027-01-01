import Link from "next/link";

import { Icon } from "@/components/icon/icon";
import type { PageHeaderProps } from "@/types/layout/layout.types";

export function PageHeader({ title, backHref, action }: PageHeaderProps) {
  return (
    <header className="flex min-h-11 items-center gap-1">
      {backHref ? (
        <Link
          href={backHref}
          aria-label="Back"
          className="-ml-3 flex size-11 items-center justify-center rounded-full hover:bg-muted"
        >
          <Icon name="back" />
        </Link>
      ) : null}
      <h1 className="min-w-0 flex-1 truncate text-[22px] font-semibold tracking-tight">
        {title}
      </h1>
      {action}
    </header>
  );
}
