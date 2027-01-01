import { auth } from "@/lib/auth/auth";

export function GET(request: Request) {
  return auth.handler(request);
}
