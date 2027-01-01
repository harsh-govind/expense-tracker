"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type MouseEvent } from "react";

import { Logo } from "@/components/brand/logo";
import { Icon } from "@/components/icon/icon";
import { MoreMenu } from "@/components/layout/more-menu";
import { buttonClassName } from "@/components/ui/button";
import { APP_ROUTES } from "@/constants/app/app.constants";
import {
  MORE_ITEMS,
  SIDEBAR_ITEMS,
  TAB_ITEMS,
} from "@/constants/layout/layout.constants";
import { isFormPage } from "@/lib/layout/form-page";
import { joinClassNames } from "@/lib/styles/class-names";
import type { NavItem, PressedTab } from "@/types/layout/layout.types";

export function AppNav() {
  const pathname = usePathname();
  const [pressed, setPressed] = useState<PressedTab | null>(null);
  const shownPath = pressed?.href ?? pathname;

  if (pressed && pressed.from !== pathname) {
    setPressed(null);
  }

  function isActive(href: string) {
    return href === APP_ROUTES.home
      ? shownPath === href
      : shownPath.startsWith(href);
  }

  function handleTab(event: MouseEvent, href: string) {
    if (event.metaKey || event.ctrlKey || event.shiftKey) {
      return;
    }

    if (href === pathname) {
      event.preventDefault();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }

    setPressed({ href, from: pathname });
  }

  function renderTab({ label, href, icon }: NavItem) {
    return (
      <Link
        key={href}
        href={href}
        prefetch
        onClick={(event) => handleTab(event, href)}
        aria-current={isActive(href) ? "page" : undefined}
        className={joinClassNames(
          "flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium",
          isActive(href) ? "text-foreground" : "text-subtle",
        )}
      >
        <Icon name={icon} className="size-6" />
        {label}
      </Link>
    );
  }

  return (
    <>
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-6 border-r px-4 py-6 md:flex">
        <div className="px-2">
          <Logo />
        </div>
        <Link href={APP_ROUTES.add} className={buttonClassName()}>
          <Icon name="plus" />
          Add
        </Link>
        <nav aria-label="Main" className="grid gap-1">
          {SIDEBAR_ITEMS.map(({ label, href, icon }) => (
            <Link
              key={href}
              href={href}
              aria-current={isActive(href) ? "page" : undefined}
              className={joinClassNames(
                "flex min-h-10 items-center gap-3 rounded-xl px-3 text-[15px] font-medium transition-colors",
                isActive(href)
                  ? "bg-muted text-foreground"
                  : "text-secondary hover:bg-muted",
              )}
            >
              <Icon name={icon} />
              {label}
            </Link>
          ))}
        </nav>
      </aside>

      {isFormPage(pathname) ? null : (
        <nav
          aria-label="Main"
          className="fixed inset-x-0 bottom-0 z-10 grid touch-manipulation grid-cols-5 items-center border-t bg-surface pb-[env(safe-area-inset-bottom)] md:hidden"
        >
          {TAB_ITEMS.slice(0, 2).map(renderTab)}
          <Link
            href={APP_ROUTES.add}
            prefetch
            aria-label="Add"
            className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground transition active:scale-95"
          >
            <Icon name="plus" className="size-6" />
          </Link>
          {TAB_ITEMS.slice(2).map(renderTab)}
          <MoreMenu
            activeHref={
              MORE_ITEMS.find(({ href }) => isActive(href))?.href ?? null
            }
          />
        </nav>
      )}
    </>
  );
}
