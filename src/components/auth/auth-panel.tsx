import { Logo } from "@/components/brand/logo";
import type { AuthPanelProps } from "@/types/auth/auth.types";

export function AuthPanel({ title, description, children }: AuthPanelProps) {
  return (
    <div className="w-full max-w-sm">
      <Logo />
      <h1 className="mt-10 text-[28px] font-semibold tracking-tight">
        {title}
      </h1>
      <p className="mt-1 text-[15px] text-secondary">{description}</p>
      {children}
    </div>
  );
}
