import { joinClassNames } from "@/lib/styles/class-names";
import type { CardProps, EmptyStateProps } from "@/types/ui/ui.types";

export function Card({ title, action, className, children }: CardProps) {
  return (
    <section
      className={joinClassNames("rounded-2xl border bg-surface p-4", className)}
    >
      {title || action ? (
        <div className="mb-3 flex min-h-7 items-center justify-between gap-3">
          <h2 className="text-[15px] font-semibold">{title}</h2>
          {action}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="grid justify-items-center gap-1 px-4 py-10 text-center">
      <p className="text-[15px] font-semibold">{title}</p>
      <p className="max-w-xs text-sm text-secondary">{description}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
