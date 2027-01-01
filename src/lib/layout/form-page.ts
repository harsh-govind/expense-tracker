import { APP_ROUTES } from "@/constants/app/app.constants";

export function isFormPage(pathname: string) {
  return pathname === APP_ROUTES.add || pathname.startsWith("/entries/");
}
