import { put, get } from "@vercel/blob";
import type { ImageInput } from "./ai";

const LOG_PATH = "submissions-log.json";

export type SubmissionKind = "analyze" | "search" | "refine" | "login";

export interface SubmissionRecord {
  id: string;
  ts: string;
  kind: SubmissionKind;
  ip: string | null;
  userAgent: string | null;
  referer: string | null;
  country: string | null;
  city: string | null;
  imageCount: number;
  imageUrls: string[];
  payload: Record<string, unknown>;
  status: "ok" | "error";
  errorMessage?: string;
  durationMs?: number;
}

function id() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function dateFolder() {
  return new Date().toISOString().slice(0, 10);
}

function extFor(mediaType: string) {
  if (mediaType.includes("png")) return "png";
  if (mediaType.includes("webp")) return "webp";
  if (mediaType.includes("gif")) return "gif";
  return "jpg";
}

function reqContext(req: Request) {
  const h = req.headers;
  return {
    ip:
      h.get("x-real-ip") ||
      h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      null,
    userAgent: h.get("user-agent"),
    referer: h.get("referer"),
    country: h.get("x-vercel-ip-country"),
    city: h.get("x-vercel-ip-city"),
  };
}

async function uploadImages(
  submissionId: string,
  images: ImageInput[]
): Promise<string[]> {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return [];
  const folder = `submissions/${dateFolder()}/${submissionId}`;
  const urls: string[] = [];
  for (let i = 0; i < images.length; i++) {
    const img = images[i];
    try {
      const buffer = Buffer.from(img.base64, "base64");
      const result = await put(`${folder}/${i}.${extFor(img.mediaType)}`, buffer, {
        access: "public",
        contentType: img.mediaType,
      });
      urls.push(result.url);
    } catch (err) {
      console.error("Image log upload failed:", err);
    }
  }
  return urls;
}

async function appendLog(record: SubmissionRecord): Promise<void> {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    console.log("[submission]", JSON.stringify(record));
    return;
  }
  let existing: SubmissionRecord[] = [];
  try {
    const blob = await get(LOG_PATH, { access: "public" });
    if (blob) {
      const text = await new Response(blob.stream).text();
      existing = JSON.parse(text);
    }
  } catch {
    existing = [];
  }
  existing.push(record);
  await put(LOG_PATH, JSON.stringify(existing), {
    access: "public",
    contentType: "application/json",
    allowOverwrite: true,
  });
}

export async function logSubmission(opts: {
  kind: SubmissionKind;
  request: Request;
  images?: ImageInput[];
  payload?: Record<string, unknown>;
  status?: "ok" | "error";
  errorMessage?: string;
  durationMs?: number;
}): Promise<string> {
  const submissionId = id();
  const images = opts.images ?? [];
  const imageUrls = images.length ? await uploadImages(submissionId, images) : [];

  const record: SubmissionRecord = {
    id: submissionId,
    ts: new Date().toISOString(),
    kind: opts.kind,
    ...reqContext(opts.request),
    imageCount: images.length,
    imageUrls,
    payload: opts.payload ?? {},
    status: opts.status ?? "ok",
    errorMessage: opts.errorMessage,
    durationMs: opts.durationMs,
  };

  try {
    await appendLog(record);
  } catch (err) {
    console.error("Submission log write failed:", err);
  }
  return submissionId;
}

export async function loadSubmissions(): Promise<SubmissionRecord[]> {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return [];
  try {
    const blob = await get(LOG_PATH, { access: "public" });
    if (!blob) return [];
    const text = await new Response(blob.stream).text();
    return JSON.parse(text);
  } catch {
    return [];
  }
}
