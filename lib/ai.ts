import Anthropic from "@anthropic-ai/sdk";
import { GoogleGenerativeAI } from "@google/generative-ai";

export type ImageInput = { base64: string; mediaType: string };
type Provider = "anthropic" | "gemini";

function detectProvider(): Provider {
  const forced = process.env.AI_PROVIDER?.toLowerCase();
  if (forced === "gemini" || forced === "google") return "gemini";
  if (forced === "anthropic" || forced === "claude") return "anthropic";

  if (process.env.ANTHROPIC_API_KEY) return "anthropic";
  if (process.env.GEMINI_API_KEY) return "gemini";
  throw new Error(
    "No API key configured. Set ANTHROPIC_API_KEY or GEMINI_API_KEY environment variable."
  );
}

/** Vision analysis — send images + prompt, get text back */
export async function generateWithImages(
  images: ImageInput[],
  prompt: string
): Promise<string> {
  const provider = detectProvider();

  if (provider === "anthropic") {
    const client = new Anthropic();
    const imageBlocks: Anthropic.ImageBlockParam[] = images.map((img) => ({
      type: "image",
      source: {
        type: "base64",
        media_type: img.mediaType as
          | "image/jpeg"
          | "image/png"
          | "image/gif"
          | "image/webp",
        data: img.base64,
      },
    }));

    const res = await client.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 4096,
      messages: [
        { role: "user", content: [...imageBlocks, { type: "text", text: prompt }] },
      ],
    });

    const block = res.content.find((c) => c.type === "text");
    if (!block || block.type !== "text") throw new Error("No text in response");
    return block.text;
  }

  // Gemini
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
  const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

  const parts = [
    ...images.map((img) => ({
      inlineData: { mimeType: img.mediaType, data: img.base64 },
    })),
    { text: prompt },
  ];

  const result = await model.generateContent(parts);
  return result.response.text();
}

/** Vision analysis with web search grounding */
export async function generateWithImagesAndSearch(
  images: ImageInput[],
  prompt: string
): Promise<string> {
  const provider = detectProvider();

  if (provider === "anthropic") {
    const client = new Anthropic();
    const imageBlocks: Anthropic.ImageBlockParam[] = images.map((img) => ({
      type: "image",
      source: {
        type: "base64",
        media_type: img.mediaType as
          | "image/jpeg"
          | "image/png"
          | "image/gif"
          | "image/webp",
        data: img.base64,
      },
    }));

    const res = await client.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 4096,
      tools: [
        { type: "web_search_20250305", name: "web_search" } as unknown as Anthropic.Tool,
      ],
      messages: [
        { role: "user", content: [...imageBlocks, { type: "text", text: prompt }] },
      ],
    });

    const block = res.content.find((c) => c.type === "text");
    if (!block || block.type !== "text") throw new Error("No text in response");
    return block.text;
  }

  // Gemini with Google Search grounding
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
  const model = genAI.getGenerativeModel({
    model: "gemini-2.5-flash",
    // Enable Google Search grounding so the model can look up real listings/prices
    tools: [{ googleSearch: {} } as never],
  });

  const parts = [
    ...images.map((img) => ({
      inlineData: { mimeType: img.mediaType, data: img.base64 },
    })),
    { text: prompt },
  ];

  const result = await model.generateContent(parts);
  return result.response.text();
}

/** Returns which provider is active (for UI display) */
export function getActiveProvider(): string {
  try {
    return detectProvider();
  } catch {
    return "none";
  }
}
