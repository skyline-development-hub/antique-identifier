import { generateWithImages, type ImageInput } from "@/lib/ai";
import { logSubmission } from "@/lib/logging";
import { NextRequest, NextResponse } from "next/server";

export const maxDuration = 120;

function parseJSON(text: string) {
  const jsonMatch =
    text.match(/```json\s*([\s\S]*?)\s*```/) ||
    text.match(/```\s*([\s\S]*?)\s*```/);
  const jsonStr = jsonMatch ? jsonMatch[1] : text;
  return JSON.parse(jsonStr.trim());
}

export async function POST(request: NextRequest) {
  try {
    const { images, originalResult, approvedMatches } = (await request.json()) as {
      images: ImageInput[];
      originalResult: { identification: Record<string, unknown>; pricing: Record<string, unknown> };
      approvedMatches: {
        title: string;
        source: string;
        description: string;
        price?: string;
        additional_info?: string;
      }[];
    };

    if (!images?.length || !originalResult || !approvedMatches?.length) {
      return NextResponse.json({ error: "Missing required data" }, { status: 400 });
    }

    const matchInfo = approvedMatches
      .map(
        (m) =>
          `- ${m.title} (${m.source}): ${m.description} ${m.price ? `Price: ${m.price}` : ""} | ${m.additional_info || ""}`
      )
      .join("\n");

    const prompt = `You previously analyzed this antique item. The user has confirmed these web search matches are accurate:

CONFIRMED MATCHES:
${matchInfo}

ORIGINAL IDENTIFICATION:
${JSON.stringify(originalResult.identification, null, 2)}

ORIGINAL PRICING:
${JSON.stringify(originalResult.pricing, null, 2)}

Please provide a REFINED analysis incorporating the confirmed match information. Update the identification to be more specific if the matches provide new details (exact pattern names, date ranges, maker attribution, etc.). Also update pricing based on actual sales data from the matches.

Respond with the same JSON structure as before (no markdown, just pure JSON):
{
  "identification": { "item_name": "", "category": "", "period": "", "origin": "", "maker": "", "maker_confidence": "", "pattern_or_model": "", "materials": [], "dimensions_estimate": "", "style": "", "circa": "", "summary": "", "similar_items": "" },
  "authentication": { "age_indicators": [], "construction_analysis": "", "marks_and_signatures": { "found": false, "description": "", "interpretation": "" }, "key_features": [], "photos_needed": [], "red_flags": [], "authentication_confidence": "" },
  "condition": { "overall": "", "grade_explanation": "", "issues": [], "repairs_detected": [], "missing_elements": [], "condition_impact_on_value": "" },
  "listing": { "title": "", "category": "", "specifics": {}, "description": "", "search_keywords": [] },
  "pricing": { "low": 0, "mid": 0, "high": 0, "currency": "USD", "pricing_confidence": "", "comparable_sales": "", "value_factors": [], "reasoning": "" }
}`;

    const text = await generateWithImages(images, prompt);
    const result = parseJSON(text);
    await logSubmission({
      kind: "refine",
      request,
      images,
      payload: {
        approvedMatches: approvedMatches.map((m) => ({
          title: m.title,
          source: m.source,
          price: m.price,
        })),
        refined_item_name: result?.identification?.item_name ?? null,
        refined_pricing_mid: result?.pricing?.mid ?? null,
      },
    });
    return NextResponse.json(result);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Refinement failed";
    console.error("Refine error:", message);
    await logSubmission({
      kind: "refine",
      request,
      payload: {},
      status: "error",
      errorMessage: message,
    });
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
