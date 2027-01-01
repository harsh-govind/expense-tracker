import { Icon } from "@/components/icon/icon";
import { joinClassNames } from "@/lib/styles/class-names";
import type {
  FieldProps,
  InputProps,
  SelectProps,
  TextareaProps,
} from "@/types/ui/ui.types";

const CONTROL_CLASSES =
  "min-h-11 w-full min-w-0 rounded-xl border bg-surface px-3.5 text-base text-foreground placeholder:text-subtle disabled:opacity-50";

export function Field({ label, hint, children }: FieldProps) {
  return (
    <label className="grid min-w-0 content-start gap-1.5">
      <span className="text-[13px] font-medium text-secondary">{label}</span>
      {children}
      {hint ? <span className="text-[13px] text-subtle">{hint}</span> : null}
    </label>
  );
}

export function Input({ className, ...props }: InputProps) {
  return (
    <input className={joinClassNames(CONTROL_CLASSES, className)} {...props} />
  );
}

export function Select({ className, ...props }: SelectProps) {
  return (
    <span className={joinClassNames("relative block min-w-0", className)}>
      <select
        className={joinClassNames(
          CONTROL_CLASSES,
          "appearance-none truncate pr-9",
        )}
        {...props}
      />
      <Icon
        name="next"
        className="pointer-events-none absolute top-3.5 right-3 size-4 rotate-90 text-subtle"
      />
    </span>
  );
}

export function Textarea({ className, ...props }: TextareaProps) {
  return (
    <textarea
      className={joinClassNames(CONTROL_CLASSES, "py-2.5", className)}
      {...props}
    />
  );
}
