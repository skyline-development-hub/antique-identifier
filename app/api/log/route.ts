import { cookies } from "next/headers";
import { isValidToken, AUTH_COOKIE } from "@/lib/auth";
import { loadSubmissions } from "@/lib/logging";

async function requireAuth(): Promise<Response | null> {
  if (!process.env.SITE_PASSWORD) return null;
  const cookieStore = await cookies();
  const auth = cookieStore.get(AUTH_COOKIE);
  if (!auth || !isValidToken(auth.value)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  return null;
}

export async function GET(request: Request) {
  const authError = await requireAuth();
  if (authError) return authError;

  const url = new URL(request.url);
  const kind = url.searchParams.get("kind");
  const limit = Number(url.searchParams.get("limit") ?? "200");

  const all = await loadSubmissions();
  const filtered = kind ? all.filter((r) => r.kind === kind) : all;
  const sorted = filtered.sort((a, b) => (a.ts < b.ts ? 1 : -1)).slice(0, limit);

  return Response.json({
    total: all.length,
    returned: sorted.length,
    counts: all.reduce<Record<string, number>>((acc, r) => {
      acc[r.kind] = (acc[r.kind] ?? 0) + 1;
      return acc;
    }, {}),
    records: sorted,
  });
}
