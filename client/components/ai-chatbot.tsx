"use client";

import { useState, useEffect, useRef } from "react";
import axios from "axios";
import {
  RiRobotLine,
  RiCloseLine,
  RiSendPlane2Fill,
  RiChatSmile3Line,
  RiWhatsappLine,
} from "react-icons/ri";
import { getSystemPrompt, getLocalFallbackResponse } from "@/lib/chat-utils";

interface Message {
  role: "user" | "assistant";
  text: string;
}

export function AiChatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      text: "Hello! I am your VDCBD AI assistant. Ask me anything about our architectural designs, structural consultancy services, office branch locations, or academy training programs!",
    },
  ]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [systemContext, setSystemContext] = useState(
    "Victory Design & Construction (VDCBD) is an engineering and architectural consultancy firm in Bangladesh."
  );
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Fetch AI context from CMS on mount — fall back to default if missing
  useEffect(() => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL;
    if (!apiUrl) return;
    fetch(`${apiUrl}/cms/ai-chatbot-context`)
      .then((r) => r.json())
      .then((json) => {
        const content = json?.data?.content;
        if (content) setSystemContext(content);
      })
      .catch(() => {
        /* use default context */
      });
  }, []);

  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isTyping]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isTyping) return;

    const userText = input.trim();
    setInput("");
    setMessages((prev) => [...prev, { role: "user", text: userText }]);
    setIsTyping(true);

    try {
      const promptText = getSystemPrompt(systemContext, userText);

      const response = await axios.post("/api/chat", {
        prompt: promptText,
        message: userText,
        context: systemContext
      });
      const responseText =
        response.data?.text ||
        "I'm sorry, I'm having trouble processing that right now. Please reach out to our team at +88 01779481486.";

      setMessages((prev) => [...prev, { role: "assistant", text: responseText }]);
    } catch (error) {
      console.error("AI Chatbot Error:", error);
      // Secondary local fallback if the API endpoint itself is unreachable
      const fallbackMsg = getLocalFallbackResponse(userText, systemContext);
      
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: fallbackMsg,
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <>
      {/* AI Chatbot (Bottom Left) */}
      <div className="fixed bottom-6 left-6 z-50 font-sans flex flex-col items-start gap-3">
        {!isOpen ? (
          <button
            onClick={() => setIsOpen(true)}
            className="w-14 h-14 rounded-full flex items-center justify-center text-primary-foreground bg-primary shadow-md hover:opacity-90 hover:scale-105 active:scale-95 transition-all duration-300 relative group animate-bounce"
            title="Victory AI Assistant"
          >
            <RiChatSmile3Line className="text-2xl" />
            <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 bg-green-500 border-2 border-background rounded-full animate-pulse" />
            <span className="absolute bottom-16 left-1/2 -translate-x-1/2 bg-card text-foreground border border-border px-2.5 py-1.5 rounded-md text-[10px] font-heading font-bold shadow-sm whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none uppercase tracking-wider">
              AI Assistant
            </span>
          </button>
        ) : (
          <div className="w-80 sm:w-96 h-[520px] rounded-md border border-border bg-card shadow-lg flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-5 duration-200 technical-card">
            {/* Header */}
            <div className="px-5 py-4 bg-muted/40 border-b border-border text-foreground flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded bg-primary/10 flex items-center justify-center">
                  <RiRobotLine className="text-lg text-primary" />
                </div>
                <div>
                  <h4 className="font-heading font-bold text-xs sm:text-sm tracking-wide text-heading">Victory AI Support</h4>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
                    <span className="text-[10px] text-muted-foreground font-mono">Online</span>
                  </div>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1 hover:bg-muted rounded border border-border/80 transition-all text-muted-foreground hover:text-foreground"
              >
                <RiCloseLine className="text-lg" />
              </button>
            </div>

            {/* Quick WhatsApp Redirect Banner */}
            <div className="bg-green-500/10 border-b border-green-500/20 px-4 py-2 flex items-center justify-between shrink-0">
              <span className="text-[11px] text-foreground font-medium flex items-center gap-1.5">
                <RiWhatsappLine className="text-green-500 text-sm" />
                Want to chat with a human instead?
              </span>
              <a
                href="https://wa.me/8801834743755?text=Hello,%20I%20have%20an%20inquiry%20regarding%20Victory%20Design%20%26%20Construction%20services."
                target="_blank"
                rel="noopener noreferrer"
                className="text-[10px] bg-green-500 text-white font-bold px-2 py-0.5 rounded hover:bg-green-600 transition-all uppercase tracking-wider"
              >
                WhatsApp
              </a>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-background">
              {messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`flex gap-2 max-w-[85%] ${
                    m.role === "user" ? "ml-auto flex-row-reverse" : "mr-auto"
                  }`}
                >
                  {m.role === "assistant" && (
                    <div className="w-7 h-7 rounded bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0 mt-0.5">
                      <RiRobotLine className="text-sm text-primary" />
                    </div>
                  )}
                  <div
                    className={`rounded-md px-3.5 py-2 text-xs leading-relaxed border ${
                      m.role === "user"
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-muted/30 border-border text-foreground"
                    }`}
                    style={{ whiteSpace: "pre-line" }}
                  >
                    {m.text}
                  </div>
                </div>
              ))}

              {isTyping && (
                <div className="flex gap-2 mr-auto max-w-[85%]">
                  <div className="w-7 h-7 rounded bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0 mt-0.5">
                    <RiRobotLine className="text-sm text-primary" />
                  </div>
                  <div className="bg-muted/30 border border-border rounded-md px-4 py-3 flex items-center gap-1.5 shrink-0">
                    <span className="w-1.5 h-1.5 bg-primary/60 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                    <span className="w-1.5 h-1.5 bg-primary/60 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                    <span className="w-1.5 h-1.5 bg-primary/60 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                  </div>
                </div>
              )}

              <div ref={chatEndRef} />
            </div>

            {/* Form Input Area */}
            <form onSubmit={handleSend} className="p-3 border-t border-border bg-muted/20 flex gap-2 items-center shrink-0">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask a question..."
                className="flex-1 px-3 py-2 rounded border border-border/80 bg-background text-xs focus:outline-none focus:ring-1 focus:ring-primary/25 text-foreground font-sans"
              />
              <button
                type="submit"
                disabled={!input.trim() || isTyping}
                className="w-8 h-8 rounded bg-primary text-primary-foreground flex items-center justify-center hover:opacity-90 active:scale-95 transition-all disabled:opacity-50"
              >
                <RiSendPlane2Fill className="text-xs" />
              </button>
            </form>
          </div>
        )}
      </div>

      {/* WhatsApp Support (Bottom Right) */}
      <div className="fixed bottom-6 right-6 z-50 font-sans">
        <a
          href="https://wa.me/8801834743755?text=Hello,%20I%20have%20an%20inquiry%20regarding%20Victory%20Design%20%26%20Construction%20services."
          target="_blank"
          rel="noopener noreferrer"
          className="w-14 h-14 rounded-full flex items-center justify-center text-white bg-[#25D366] shadow-md hover:opacity-90 hover:scale-105 active:scale-95 transition-all duration-300 relative group animate-bounce"
          title="Chat on WhatsApp"
        >
          <RiWhatsappLine className="text-3xl" />
          <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 bg-green-500 border-2 border-background rounded-full animate-pulse" />
          <span className="absolute bottom-16 left-1/2 -translate-x-1/2 bg-card text-foreground border border-border px-2.5 py-1.5 rounded-md text-[10px] font-heading font-bold shadow-sm whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none uppercase tracking-wider">
            WhatsApp Support
          </span>
        </a>
      </div>
    </>
  );
}
