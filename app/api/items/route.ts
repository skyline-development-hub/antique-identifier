import { cookies } from "next/headers";
import { isValidToken, AUTH_COOKIE } from "@/lib/auth";
import { loadItems, upsertItem, removeItem } from "@/lib/storage";

export const maxDuration = 120;

async function requireAuth(): Promise<Response | null> {
  if (!process.env.SITE_PASSWORD) return null;
  const cookieStore = await cookies();
  const auth = cookieStore.get(AUTH_COOKIE);
  if (!auth || !isValidToken(auth.value)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  return null;
}

export async function GET() {
  const authError = await requireAuth();
  if (authError) return authError;

  const items = await loadItems();
  return Response.json(items);
}

export async function POST(request: Request) {
  const authError = await requireAuth();
  if (authError) return authError;

  const item = await request.json();
  await upsertItem(item);
  return Response.json({ success: true });
}

export async function DELETE(request: Request) {
  const authError = await requireAuth();
  if (authError) return authError;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return Response.json({ error: "Missing id parameter" }, { status: 400 });
  }

  await removeItem(id);
  return Response.json({ success: true });
}
