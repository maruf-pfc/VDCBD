import { NextRequest, NextResponse } from "next/server";
import { getLocalFallbackResponse } from "@/lib/chat-utils";

export async function POST(req: NextRequest) {
  try {
    const { prompt, message, context } = await req.json();

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.warn("GEMINI_API_KEY is not configured. Falling back to local intelligence.");
      const text = getLocalFallbackResponse(message || "", context || "");
      return NextResponse.json({ text });
    }

    const models = [
      "gemini-3.1-flash-lite",
      "gemini-3.5-flash",
      "gemini-2.5-flash-lite",
      "gemini-2.0-flash-lite-001"
    ];

    let text = "";
    let apiSuccess = false;

    for (const model of models) {
      try {
        const geminiRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
            }),
          }
        );

        if (geminiRes.ok) {
          const geminiData = await geminiRes.json();
          const candidateText = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (candidateText) {
            text = candidateText;
            apiSuccess = true;
            break;
          }
        } else {
          const errText = await geminiRes.text();
          console.warn(`Gemini API error for model ${model}:`, errText);
        }
      } catch (apiErr) {
        console.warn(`Failed to reach Gemini API for model ${model}:`, apiErr);
      }
    }

    if (!apiSuccess) {
      console.warn("All Gemini models failed. Falling back to local intelligence.");
      text = getLocalFallbackResponse(message || "", context || "");
    }

    return NextResponse.json({ text });
  } catch (err) {
    console.error("Chat route error:", err);
    return NextResponse.json({ error: "Internal server error." }, { status: 500 });
  }
}
