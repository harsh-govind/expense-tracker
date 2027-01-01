"use client";

import { usePathname, useRouter } from "next/navigation";
import { useCallback, useLayoutEffect, useRef, useTransition } from "react";

import { Icon } from "@/components/icon/icon";
import { PULL_TRIGGER } from "@/constants/layout/layout.constants";
import { usePullToRefresh } from "@/hooks/layout/use-pull-to-refresh";
import { useRefreshOnReturn } from "@/hooks/layout/use-refresh-on-return";
import { isFormPage } from "@/lib/layout/form-page";
import { joinClassNames } from "@/lib/styles/class-names";
import type { AppLayoutProps } from "@/types/layout/layout.types";

export function PageContent({ children }: AppLayoutProps) {
  const router = useRouter();
  const pathname = usePathname();
  const main = useRef<HTMLElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const shownPath = useRef(pathname);
  const [isRefreshing, startRefresh] = useTransition();
  const refresh = useCallback(
    () => startRefresh(() => router.refresh()),
    [router],
  );
  const distance = usePullToRefresh(main, !isFormPage(pathname), refresh);
  const offset = isRefreshing ? PULL_TRIGGER : distance;

  useRefreshOnReturn(refresh);

  useLayoutEffect(() => {
    if (shownPath.current === pathname) {
      return;
    }

    shownPath.current = pathname;

    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      content.current?.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 180,
        easing: "ease-out",
      });
    }
  }, [pathname]);

  return (
    <main
      ref={main}
      className="min-w-0 flex-1 px-4 pt-[calc(env(safe-area-inset-top)+1rem)] pb-[calc(env(safe-area-inset-bottom)+6rem)] md:px-8 md:pt-8 md:pb-12"
    >
      <div
        role="status"
        style={{
          transform: `translateY(${offset}px)`,
          opacity: offset / PULL_TRIGGER,
        }}
        className={joinClassNames(
          "pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)-3rem)] z-20 mx-auto flex size-10 items-center justify-center rounded-full border bg-surface shadow-lg",
          distance ? "" : "transition duration-200 ease-out",
        )}
      >
        <span
          style={
            isRefreshing ? undefined : { transform: `rotate(${offset * 4}deg)` }
          }
          className={isRefreshing ? "animate-spin" : undefined}
        >
          <Icon name="repeat" className="size-5" />
        </span>
        {isRefreshing ? <span className="sr-only">Refreshing</span> : null}
      </div>
      <div ref={content} className="mx-auto grid max-w-3xl grid-cols-1 gap-4">
        {children}
      </div>
    </main>
  );
}
