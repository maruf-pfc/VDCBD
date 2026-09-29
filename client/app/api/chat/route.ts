import { NextRequest, NextResponse } from "next/server";
import { getLocalFallbackResponse, getSystemPrompt } from "@/lib/chat-utils";

const MAX_MESSAGE_LENGTH = 1000;
const MAX_CONTEXT_LENGTH = 6000;
const REQUEST_TIMEOUT_MS = 10000;
const MAX_REQUESTS_PER_MINUTE = 20;
const requestCounts = new Map<string, { count: number; resetAt: number }>();

export async function POST(req: NextRequest) {
  try {
    const clientIp = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    if (isRateLimited(clientIp)) {
      return NextResponse.json({ error: "Too many chat requests. Please try again shortly." }, { status: 429 });
    }

    const { message, context } = await req.json();
    const userMessage = typeof message === "string" ? message.trim().slice(0, MAX_MESSAGE_LENGTH) : "";
    const systemContext = typeof context === "string" ? context.slice(0, MAX_CONTEXT_LENGTH) : "";

    if (!userMessage) {
      return NextResponse.json({ error: "Message is required." }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      const text = getLocalFallbackResponse(userMessage, systemContext);
      return NextResponse.json({ text });
    }

    const prompt = getSystemPrompt(systemContext, userMessage);

    const models = [
      "gemini-3.1-flash-lite",
      "gemini-3.5-flash",
      "gemini-2.5-flash-lite",
      "gemini-2.0-flash-lite-001"
    ];

    let text = "";
    let apiSuccess = false;

    for (const model of models) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
      try {
        const geminiRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: controller.signal,
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: {
                maxOutputTokens: 500,
                temperature: 0.4,
              },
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
          console.warn(`Gemini API returned ${geminiRes.status} for model ${model}.`);
        }
      } catch (apiErr) {
        console.warn(`Failed to reach Gemini API for model ${model}.`, apiErr instanceof Error ? apiErr.name : "UnknownError");
      } finally {
        clearTimeout(timeout);
      }
    }

    if (!apiSuccess) {
      text = getLocalFallbackResponse(userMessage, systemContext);
    }

    return NextResponse.json({ text });
  } catch (err) {
    console.error("Chat route error:", err instanceof Error ? err.message : "Unknown error");
    return NextResponse.json({ error: "Internal server error." }, { status: 500 });
  }
}

function isRateLimited(key: string): boolean {
  const now = Date.now();
  const current = requestCounts.get(key);

  if (!current || current.resetAt <= now) {
    requestCounts.set(key, { count: 1, resetAt: now + 60_000 });
    return false;
  }

  current.count += 1;
  return current.count > MAX_REQUESTS_PER_MINUTE;
}
