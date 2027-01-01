export type AuthMode = "sign-in" | "sign-up";

export interface AuthFormProps {
  mode: AuthMode;
  googleEnabled: boolean;
  initialError: string | null;
}

export interface AuthPageProps {
  searchParams: Promise<{ error?: string }>;
}
