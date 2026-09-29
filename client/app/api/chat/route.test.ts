import { describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "./route";

describe("chat API route", () => {
  it("returns a local fallback response when Gemini is not configured", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    const request = new NextRequest("http://localhost/api/chat", {
      method: "POST",
      body: JSON.stringify({
        message: "What courses do you offer?",
        context: "Course: Structural Design Mastery - BDT 5000",
      }),
    });

    const response = await POST(request);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.text).toContain("Structural Design Mastery");
    vi.unstubAllEnvs();
  });

  it("rejects empty messages", async () => {
    const request = new NextRequest("http://localhost/api/chat", {
      method: "POST",
      body: JSON.stringify({ message: "", context: "" }),
    });

    const response = await POST(request);
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error).toBe("Message is required.");
  });
});
