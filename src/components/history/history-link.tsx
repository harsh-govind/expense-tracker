import Link from "next/link";

import { Icon } from "@/components/icon/icon";
import { buttonClassName } from "@/components/ui/button";
import { APP_ROUTES } from "@/constants/app/app.constants";
import type { HistoryLinkProps } from "@/types/history/history.types";

export function HistoryLink({ itemId }: HistoryLinkProps) {
  return (
    <Link
      href={`${APP_ROUTES.history}?item=${itemId}`}
      className={buttonClassName("ghost")}
    >
      <Icon name="history" />
      See every change
    </Link>
  );
}
