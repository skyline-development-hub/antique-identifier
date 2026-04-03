import Anthropic from "@anthropic-ai/sdk";
import { NextRequest, NextResponse } from "next/server";

export const maxDuration = 120;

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

    const client = new Anthropic();

    const response = await client.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 4096,
      tools: [
        {
          type: "web_search_20250305",
          name: "web_search",
        } as unknown as Anthropic.Tool,
      ],
      messages: [
        {
          role: "user",
          content: [
            {
              type: "image",
              source: {
                type: "base64",
                media_type: image.mediaType as
                  | "image/jpeg"
                  | "image/png"
                  | "image/gif"
                  | "image/webp",
                data: image.base64,
              },
            },
            {
              type: "text",
              text: `I have identified this antique as: "${identification.item_name}"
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
}`,
            },
          ],
        },
      ],
    });

    // Extract text content from response (may have tool_use blocks interspersed)
    const textBlock = response.content.find((c) => c.type === "text");
    if (!textBlock || textBlock.type !== "text") {
      return NextResponse.json({ matches: [] });
    }

    const text = textBlock.text;
    const jsonMatch =
      text.match(/```json\s*([\s\S]*?)\s*```/) ||
      text.match(/```\s*([\s\S]*?)\s*```/);
    const jsonStr = jsonMatch ? jsonMatch[1] : text;
    const result = JSON.parse(jsonStr.trim());

    return NextResponse.json(result);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Search failed";
    console.error("Search error:", message);
    // Return empty matches on error rather than failing the whole flow
    return NextResponse.json({ matches: [], error: message });
  }
}
