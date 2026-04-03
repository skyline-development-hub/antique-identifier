import { createHash } from "crypto";

export const AUTH_COOKIE = "site-auth";

export function getAuthToken(): string {
  const password = process.env.SITE_PASSWORD;
  if (!password) throw new Error("SITE_PASSWORD not configured");
  return createHash("sha256").update(password).digest("hex");
}

export function isValidToken(token: string): boolean {
  try {
    return token === getAuthToken();
  } catch {
    return false;
  }
}
