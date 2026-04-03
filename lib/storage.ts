import { put, get, del, list } from "@vercel/blob";

/* eslint-disable @typescript-eslint/no-explicit-any */
export interface PersistedItem {
  id: string;
  name: string;
  purchasePrice: number | null;
  status: string;
  result: any;
  error: string | null;
  matches?: any[];
  thumbnail?: string;
  createdAt: string;
}
/* eslint-enable @typescript-eslint/no-explicit-any */

const BLOB_PATH = "antique-items.json";

export async function loadItems(): Promise<PersistedItem[]> {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return [];

  try {
    const blob = await get(BLOB_PATH, { access: "public" });
    if (!blob) return [];
    const text = await new Response(blob.stream).text();
    return JSON.parse(text);
  } catch {
    return [];
  }
}

export async function saveItems(items: PersistedItem[]): Promise<void> {
  await put(BLOB_PATH, JSON.stringify(items), {
    access: "public",
    contentType: "application/json",
    allowOverwrite: true,
  });
}

export async function upsertItem(item: PersistedItem): Promise<void> {
  const items = await loadItems();
  const idx = items.findIndex((i) => i.id === item.id);
  if (idx >= 0) {
    items[idx] = item;
  } else {
    items.push(item);
  }
  await saveItems(items);
}

export async function removeItem(id: string): Promise<void> {
  const items = await loadItems();
  const filtered = items.filter((i) => i.id !== id);
  await saveItems(filtered);
}
