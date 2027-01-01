import type { ReactNode } from "react";

export type AuthMode = "sign-in" | "sign-up";

export interface AuthFormProps {
  mode: AuthMode;
  googleEnabled: boolean;
  resetEnabled?: boolean;
  initialError: string | null;
}

export interface AuthPageProps {
  searchParams: Promise<{ error?: string }>;
}

export interface AuthPanelProps {
  title: string;
  description: string;
  children: ReactNode;
}

export interface NewPasswordFieldsProps {
  error: string | null;
}

export interface ResetPasswordFormProps {
  token: string;
}

export interface ResetPasswordPageProps {
  searchParams: Promise<{ token?: string | string[] }>;
}
