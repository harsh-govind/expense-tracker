import type { ReactNode } from "react";

import type { IconName } from "@/types/icon/icon.types";

export interface AppLayoutProps {
  children: ReactNode;
}

export interface AppErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export interface PageHeaderProps {
  title: string;
  backHref?: string;
  action?: ReactNode;
}

export interface NavItem {
  label: string;
  href: string;
  icon: IconName;
}
