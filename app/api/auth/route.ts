import { cookies } from "next/headers";
import { getAuthToken, AUTH_COOKIE } from "@/lib/auth";
import { logSubmission } from "@/lib/logging";

export async function POST(request: Request) {
  const { password } = await request.json();

  if (!process.env.SITE_PASSWORD || password !== process.env.SITE_PASSWORD) {
    await logSubmission({
      kind: "login",
      request,
      payload: { passwordConfigured: Boolean(process.env.SITE_PASSWORD) },
      status: "error",
      errorMessage: "Invalid password",
    });
    return Response.json({ error: "Invalid password" }, { status: 401 });
  }

  const cookieStore = await cookies();
  cookieStore.set(AUTH_COOKIE, getAuthToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 30, // 30 days
    path: "/",
  });

  await logSubmission({
    kind: "login",
    request,
    payload: {},
    status: "ok",
  });

  return Response.json({ success: true });
}
