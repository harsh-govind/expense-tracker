import type { ReactNode } from "react";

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
