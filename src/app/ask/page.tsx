"use client";

import React, { useState } from "react";
import {
  MessageSquareText,
  Send,
  Sparkles,
  ShieldCheck,
  Loader2,
} from "lucide-react";
import { useProgramme } from "@/context/ProgrammeContext";
import { ChatMessage } from "@/types/programme";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const SUGGESTED_QUESTIONS = [
  "Why is attendance low?",
  "Which centre needs attention?",
  "How are reading levels changing?",
  "What data is missing?",
  "What should the programme manager investigate?",
];

export default function AskProgrammePage() {
  const { fullMetrics, quality } = useProgramme();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content: `Hello! I am **ImpactLens AI**, grounded in the verified dataset for **${fullMetrics.metadata.organisation}** (${fullMetrics.totalEnrolled} enrolled children across ${fullMetrics.centreSummaries.length} centres). Ask me about attendance, centre performance, reading progress, or missing data.`,
      timestamp: "Just now",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const sendQuestion = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: trimmed,
      timestamp: "Just now",
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: trimmed,
          metrics: fullMetrics,
          quality,
        }),
      });
      const data = await res.json();
      const assistantMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        role: "assistant",
        content:
          data.answer ||
          "There is insufficient information in the loaded dataset to answer that.",
        timestamp: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
        source: data.source,
        referencedMetrics: data.referencedMetrics,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          content:
            "Unable to reach the analysis endpoint right now. Please try again.",
          timestamp: new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-5 h-[calc(100vh-8rem)]">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            <MessageSquareText className="h-6 w-6 text-teal-600" />
            Ask Your Programme
          </h1>
          <p className="text-sm text-slate-500">
            Conversational Q&A grounded strictly in verified programme metrics
          </p>
        </div>
        <Badge variant="teal" className="w-fit gap-1">
          <ShieldCheck className="h-3.5 w-3.5" />
          Zero-Fabrication Guardrail Active
        </Badge>
      </div>

      {/* Suggested Prompts */}
      <div className="flex flex-wrap gap-2">
        {SUGGESTED_QUESTIONS.map((q) => (
          <button
            key={q}
            onClick={() => sendQuestion(q)}
            disabled={loading}
            className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-teal-500 hover:text-teal-700 transition-colors cursor-pointer disabled:opacity-50"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Chat Area */}
      <Card className="flex-1 flex flex-col overflow-hidden">
        <CardContent className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex ${
                m.role === "user" ? "justify-end" : "justify-start"
              }`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  m.role === "user"
                    ? "bg-indigo-950 text-white"
                    : "bg-slate-50 border border-slate-200/80 text-slate-800"
                }`}
              >
                <div className="whitespace-pre-wrap">{m.content}</div>
                {m.referencedMetrics && m.referencedMetrics.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5 pt-2 border-t border-slate-200/70">
                    {m.referencedMetrics.map((rm, idx) => (
                      <Badge key={idx} variant="secondary" className="text-[10px]">
                        {rm}
                      </Badge>
                    ))}
                  </div>
                )}
                <div
                  className={`mt-1.5 flex items-center gap-2 text-[10px] ${
                    m.role === "user" ? "text-indigo-200" : "text-slate-400"
                  }`}
                >
                  <span>{m.timestamp}</span>
                  {m.source === "deterministic-fallback" && (
                    <span className="inline-flex items-center gap-0.5 text-teal-700">
                      <Sparkles className="h-2.5 w-2.5" /> Verified Dataset Engine
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex justify-start">
              <div className="flex items-center gap-2 rounded-2xl bg-slate-50 border border-slate-200 px-4 py-3 text-xs text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin text-teal-600" />
                Analysing verified programme metrics...
              </div>
            </div>
          )}
        </CardContent>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendQuestion(input);
          }}
          className="border-t border-slate-200 bg-white p-3 sm:p-4 flex gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a question about attendance, centres, reading scores, or missing data..."
            className="flex-1 rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-teal-500 focus:outline-none"
          />
          <Button type="submit" disabled={loading || !input.trim()}>
            <Send className="h-4 w-4" />
            <span className="hidden sm:inline">Ask</span>
          </Button>
        </form>
      </Card>
    </div>
  );
}
