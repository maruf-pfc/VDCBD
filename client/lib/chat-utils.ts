/**
 * Chatbot Intelligence Module
 * Hides the complexity of system prompts, fallback matching, and paragraph heuristics.
 */

export function getSystemPrompt(systemContext: string, userQuery: string): string {
  return `You are a helpful customer support chatbot for Victory Design & Construction (VDCBD), an architectural and structural engineering consultancy company. Use the following context to answer questions about the company, branches, pricing, and courses. Be professional, concise, and helpful. If you do not know the answer, politely ask them to call customer care at +88 01779481486.

Context:
${systemContext}

User Question: ${userQuery}`;
}

export function getLocalFallbackResponse(query: string, context: string): string {
  if (!context) {
    return "Victory Design & Construction (VDCBD) is a leading architectural design and structural consultancy firm in Bangladesh. Please call customer care at +88 01779481486 for inquiries.";
  }

  const normalizedQuery = query.toLowerCase();

  // Courses inquiry
  if (
    normalizedQuery.includes("course") ||
    normalizedQuery.includes("training") ||
    normalizedQuery.includes("learn") ||
    normalizedQuery.includes("class") ||
    normalizedQuery.includes("academy")
  ) {
    const courseLines = context.split("\n").filter(
      (line) =>
        line.toLowerCase().includes("course") ||
        line.toLowerCase().includes("mastery") ||
        line.toLowerCase().includes("revit") ||
        line.toLowerCase().includes("supervision") ||
        line.toLowerCase().includes("bdt")
    );
    if (courseLines.length > 0) {
      return `Victory Design & Construction Ltd offers the following professional courses:\n\n${courseLines
        .map((line) => `📚 ${line.trim().replace(/^-/, "").trim()}`)
        .join("\n")}\n\nTo enroll, visit our Training page or call us directly!`;
    }
  }

  // Office Branches / Locations
  if (
    normalizedQuery.includes("branch") ||
    normalizedQuery.includes("office") ||
    normalizedQuery.includes("location") ||
    normalizedQuery.includes("where") ||
    normalizedQuery.includes("address")
  ) {
    const branchLines = context.split("\n").filter(
      (line) =>
        line.toLowerCase().includes("branch") ||
        line.toLowerCase().includes("complex") ||
        line.toLowerCase().includes("cumilla") ||
        line.toLowerCase().includes("dhaka") ||
        line.toLowerCase().includes("bazar")
    );
    if (branchLines.length > 0) {
      return `Our branch offices are located at:\n\n${branchLines
        .map((line) => `📍 ${line.trim().replace(/^-/, "").trim()}`)
        .join("\n")}`;
    }
  }

  // Contacts
  if (
    normalizedQuery.includes("contact") ||
    normalizedQuery.includes("phone") ||
    normalizedQuery.includes("email") ||
    normalizedQuery.includes("call") ||
    normalizedQuery.includes("number") ||
    normalizedQuery.includes("mobile")
  ) {
    const contactLines = context.split("\n").filter(
      (line) =>
        line.toLowerCase().includes("phone") ||
        line.toLowerCase().includes("email") ||
        line.toLowerCase().includes("contact")
    );
    if (contactLines.length > 0) {
      return `You can reach VDCBD Customer Support at:\n\n${contactLines
        .map((line) => `📞 ${line.trim().replace(/^-/, "").trim()}`)
        .join("\n")}`;
    }
  }

  // Services
  if (
    normalizedQuery.includes("service") ||
    normalizedQuery.includes("do you do") ||
    normalizedQuery.includes("offer") ||
    normalizedQuery.includes("work")
  ) {
    const serviceLines = context.split("\n").filter(
      (line) =>
        line.toLowerCase().includes("service") ||
        line.toLowerCase().includes("architectural") ||
        line.toLowerCase().includes("structural") ||
        line.toLowerCase().includes("design") ||
        line.toLowerCase().includes("estimation") ||
        line.toLowerCase().includes("interior")
    );
    if (serviceLines.length > 0) {
      return `We provide professional engineering consultancy services:\n\n${serviceLines
        .map((line) => `⚙️ ${line.trim().replace(/^\d+\./, "").trim()}`)
        .join("\n")}`;
    }
  }

  // Paragraph overlap matcher
  const queryWords = normalizedQuery
    .split(/\s+/)
    .filter((w) => w.length > 3 && !["what", "your", "have", "with", "this", "that", "about"].includes(w));
  
  const paragraphs = context.split("\n\n");
  let bestParagraph = "";
  let maxMatches = 0;
 
  for (const paragraph of paragraphs) {
    let matches = 0;
    const lowerPara = paragraph.toLowerCase();
    for (const word of queryWords) {
      if (lowerPara.includes(word)) {
        matches++;
      }
    }
    if (matches > maxMatches) {
      maxMatches = matches;
      bestParagraph = paragraph;
    }
  }

  if (maxMatches > 0 && bestParagraph) {
    return bestParagraph;
  }

  // Default response using intro
  const intro = paragraphs[0] || "Victory Design & Construction (VDCBD) is a leading architectural design and structural consultancy firm in Bangladesh.";
  return `${intro}\n\nNeed immediate help? Call us at +88 01779481486 or email victorydesign72@gmail.com.`;
}
