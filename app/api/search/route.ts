import { generateWithImagesAndSearch } from "@/lib/ai";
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
    const { image, identification } = (await request.json()) as {
      image: { base64: string; mediaType: string };
      identification: {
        item_name: string;
        maker: string;
        period: string;
        pattern_or_model?: string;
      };
    };

    if (!image || !identification) {
      return NextResponse.json(
        { error: "Missing image or identification data" },
        { status: 400 }
      );
    }

    const prompt = `I have identified this antique as: "${identification.item_name}"
Maker: ${identification.maker}
Period: ${identification.period}
Pattern/Model: ${identification.pattern_or_model || "Unknown"}

Please search the web to find SPECIFIC matching items, sold listings, or catalog entries that could be the exact same item or a very close match. Look for:
1. The exact maker + pattern/model combination
2. Similar items from the same maker
3. Auction results or sold listings with prices
4. Museum or reference catalog entries

For each potential match found, analyze whether the images/descriptions match what you see in my photo.

Respond with JSON only (no markdown):
{
  "matches": [
    {
      "title": "Exact title from the source",
      "description": "Brief description of the item",
      "price": "Price if available (e.g., 'Sold for $450' or 'Listed at $600')",
      "source": "Website name (e.g., 'eBay Sold', 'Worthpoint', 'Christie\\'s', '1stDibs')",
      "url": "Full URL to the listing or page",
      "imageUrl": "URL of the image if available",
      "confidence": 0.85,
      "match_reasoning": "Why this matches or differs from the user's item",
      "additional_info": "Any new information this source provides (maker history, value trends, rarity, etc.)"
    }
  ],
  "search_summary": "Brief summary of what was found and how it affects the identification",
  "refined_identification": {
    "should_update": false,
    "suggested_changes": "What should be updated in the original identification based on search results",
    "confidence_change": "Whether search results increase or decrease confidence in the original ID"
  }
}`;

    const text = await generateWithImagesAndSearch(
      [{ base64: image.base64, mediaType: image.mediaType }],
      prompt
    );
    const result = parseJSON(text);
    await logSubmission({
      kind: "search",
      request,
      images: [{ base64: image.base64, mediaType: image.mediaType }],
      payload: {
        item_name: identification.item_name,
        maker: identification.maker,
        period: identification.period,
        match_count: Array.isArray(result?.matches) ? result.matches.length : 0,
      },
    });
    return NextResponse.json(result);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Search failed";
    console.error("Search error:", message);
    await logSubmission({
      kind: "search",
      request,
      payload: {},
      status: "error",
      errorMessage: message,
    });
    return NextResponse.json({ matches: [], error: message });
  }
}
