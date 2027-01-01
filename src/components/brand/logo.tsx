import { APP_NAME } from "@/constants/app/app.constants";

export function Logo() {
  return (
    <span className="flex items-center gap-2.5 text-[15px] font-semibold">
      <svg viewBox="0 0 32 32" aria-hidden="true" className="size-7">
        <rect width="32" height="32" rx="9" className="fill-primary" />
        <path
          d="M10 9h12M10 14h12M12 9c8 0 8 9 0 9h-2l8 6"
          fill="none"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="stroke-primary-foreground"
        />
      </svg>
      {APP_NAME}
    </span>
  );
}
