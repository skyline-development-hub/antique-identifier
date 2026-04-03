import Anthropic from "@anthropic-ai/sdk";
import { NextRequest, NextResponse } from "next/server";

export const maxDuration = 120;

const PROMPT = `You are a senior antique appraiser with 30+ years experience, specializing in authentication and valuation for major auction houses. Analyze these photos with expert precision.

ANALYSIS APPROACH:
1. First, identify the CATEGORY (furniture, ceramics, glass, silver, jewelry, textiles, art, collectibles, etc.)
2. Apply category-specific expertise to identify distinguishing characteristics
3. Look for maker's marks, signatures, patents, labels, or stamps
4. Analyze construction methods, materials, wear patterns, and aging indicators
5. Consider regional variations and period-specific details
6. Be SPECIFIC - avoid generic identifications like "vintage vase" when you can determine "Roseville Pottery Freesia pattern jardiniĆØre, circa 1945"

CRITICAL GUIDELINES:
- If you can identify the specific maker/manufacturer, DO SO with confidence
- If you see marks but can't read them clearly, describe what you see and suggest what to look for
- Distinguish between: antique (100+ years), vintage (20-100 years), and modern reproduction
- Note any repairs, replacements, or alterations visible
- Be honest about uncertainty - use confidence levels

Respond with a JSON object (no markdown, just pure JSON) with this exact structure:
{
  "identification": {
    "item_name": "Be as specific as possible - include maker, pattern name, model if identifiable",
    "category": "Primary category (Furniture/Ceramics/Glass/Silver/Jewelry/Art/Textiles/Collectibles/Other)",
    "period": "Specific era with date range (e.g., 'American Victorian, 1870-1890' not just 'Victorian')",
    "origin": "Country and region if identifiable (e.g., 'England, Staffordshire' not just 'England')",
    "maker": "Specific maker/manufacturer/artist, or detailed description of what marks suggest",
    "maker_confidence": "Confirmed/Likely/Possible/Unknown - explain your reasoning",
    "pattern_or_model": "Pattern name, model number, or design name if applicable",
    "materials": ["Primary material", "Secondary materials", "Be specific - e.g., 'walnut with mahogany veneer' not just 'wood'"],
    "dimensions_estimate": "Estimated dimensions based on visual cues if possible",
    "style": "Specific style (e.g., 'Chippendale ball-and-claw' not just 'traditional')",
    "circa": "Narrow date range with reasoning (e.g., '1885-1895 based on hardware style and construction')",
    "summary": "3-4 sentence expert description covering what it is, why it matters, and what makes this example notable or typical",
    "similar_items": "What similar items or makers this could be confused with, and how to tell the difference"
  },
  "authentication": {
    "age_indicators": ["Specific signs of genuine age - patina, wear patterns, oxidation, etc."],
    "construction_analysis": "Detailed analysis of how it was made and what this tells us about age/origin",
    "marks_and_signatures": {
      "found": true,
      "description": "Detailed description of any marks, stamps, labels, signatures seen or where to look",
      "interpretation": "What these marks indicate about maker/date/origin"
    },
    "key_features": ["Specific details that confirm the identification"],
    "photos_needed": ["Additional photos that would help confirm identification - be specific about angles/details"],
    "red_flags": ["Signs that would indicate reproduction, fake, or misattribution"],
    "authentication_confidence": "High/Medium/Low with explanation"
  },
  "condition": {
    "overall": "Excellent/Very Good/Good/Fair/Poor",
    "grade_explanation": "Why this grade - what would make it higher or lower",
    "issues": ["Be specific: 'hairline crack 2 inches on rim' not just 'crack'"],
    "repairs_detected": ["Any visible repairs or restorations"],
    "missing_elements": ["Any parts that appear to be missing or replaced"],
    "condition_impact_on_value": "How condition affects value compared to perfect example"
  },
  "listing": {
    "title": "eBay title, max 80 characters - front-load important keywords (maker, type, period)",
    "category": "Specific eBay category path",
    "specifics": {
      "Type": "value",
      "Style": "value",
      "Age": "value",
      "Material": "value",
      "Brand": "value if applicable",
      "Origin": "value",
      "Color": "value",
      "Features": "value"
    },
    "description": "Professional 3-4 paragraph listing: Para 1: What it is with specific details. Para 2: Condition with honest disclosure. Para 3: Provenance/history context. Para 4: Measurements placeholder and shipping note.",
    "search_keywords": ["Additional keywords buyers might search for"]
  },
  "pricing": {
    "low": 0,
    "mid": 0,
    "high": 0,
    "currency": "USD",
    "pricing_confidence": "High/Medium/Low",
    "comparable_sales": "Describe what similar items have sold for and where (eBay, auction houses, etc.)",
    "value_factors": ["What factors most affect value for this specific item"],
    "reasoning": "Detailed pricing rationale based on maker, condition, rarity, and current market demand"
  }
}`;

export async function POST(request: NextRequest) {
  try {
    const { images } = (await request.json()) as {
      images: { base64: string; mediaType: string }[];
    };

    if (!images?.length) {
      return NextResponse.json({ error: "No images provided" }, { status: 400 });
    }

    const client = new Anthropic();

    const imageContents: Anthropic.ImageBlockParam[] = images.map((img) => ({
      type: "image",
      source: {
        type: "base64",
        media_type: img.mediaType as "image/jpeg" | "image/png" | "image/gif" | "image/webp",
        data: img.base64,
      },
    }));

    const response = await client.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 4096,
      messages: [
        {
          role: "user",
          content: [...imageContents, { type: "text", text: PROMPT }],
        },
      ],
    });

    const textBlock = response.content.find((c) => c.type === "text");
    if (!textBlock || textBlock.type !== "text") {
      return NextResponse.json({ error: "No text response" }, { status: 500 });
    }

    const text = textBlock.text;
    const jsonMatch =
      text.match(/```json\s*([\s\S]*?)\s*```/) ||
      text.match(/```\s*([\s\S]*?)\s*```/);
    const jsonStr = jsonMatch ? jsonMatch[1] : text;
    const result = JSON.parse(jsonStr.trim());

    return NextResponse.json(result);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Analysis failed";
    console.error("Analyze error:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
