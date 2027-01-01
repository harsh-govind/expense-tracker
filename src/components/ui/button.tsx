import { PlainButton } from "@/components/ui/plain-button";
import { joinClassNames } from "@/lib/styles/class-names";
import type { ButtonProps, ButtonVariant } from "@/types/ui/ui.types";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: "bg-primary text-primary-foreground hover:opacity-90",
  secondary: "border bg-surface text-foreground hover:bg-muted",
  ghost: "text-secondary hover:bg-muted hover:text-foreground",
  danger: "text-negative hover:bg-muted",
  destructive: "bg-negative text-surface hover:opacity-90",
};

export function buttonClassName(variant: ButtonVariant = "primary") {
  return joinClassNames(
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-[15px] font-medium transition active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50",
    VARIANT_CLASSES[variant],
  );
}

export function Button({
  variant = "primary",
  isPending = false,
  type = "button",
  disabled,
  className,
  children,
  ...props
}: ButtonProps) {
  return (
    <PlainButton
      type={type}
      disabled={disabled || isPending}
      aria-busy={isPending}
      className={joinClassNames(buttonClassName(variant), className)}
      {...props}
    >
      {children}
    </PlainButton>
  );
}
