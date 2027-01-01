export const AUTH_ROUTES = {
  signIn: "/sign-in",
  signUp: "/sign-up",
  forgotPassword: "/forgot-password",
  resetPassword: "/reset-password",
  consent: "/connect",
} as const;

export const AUTH_MIN_PASSWORD_LENGTH = 8;

export const AUTH_MAX_PASSWORD_LENGTH = 128;

export const AUTH_COPY = {
  "sign-in": {
    title: "Welcome back",
    description: "Sign in to see where your money went.",
    submitLabel: "Sign in",
    switchPrompt: "New here?",
    switchLabel: "Create an account",
    switchHref: AUTH_ROUTES.signUp,
  },
  "sign-up": {
    title: "Create your account",
    description: "Start tracking in under a minute.",
    submitLabel: "Create account",
    switchPrompt: "Already have an account?",
    switchLabel: "Sign in",
    switchHref: AUTH_ROUTES.signIn,
  },
} as const;

export const AUTH_GOOGLE_ERROR =
  "Google sign-in didn't work. If you signed up with a password, sign in with it and connect Google from settings.";
