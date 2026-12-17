import { NextRequest, NextResponse } from "next/server";
import { generateDeterministicInsights } from "@/lib/ai-insights";
import { DataQualityReport, ProgrammeMetrics } from "@/types/programme";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      metrics: ProgrammeMetrics;
      quality: DataQualityReport;
    };

    if (!body?.metrics || !body?.quality) {
      return NextResponse.json(
        { error: "Missing metrics or data quality payload." },
        { status: 400 }
      );
    }

    const deterministicInsights = generateDeterministicInsights(
      body.metrics,
      body.quality
    );

    const geminiKey = process.env.GEMINI_API_KEY;
    const openaiKey = process.env.OPENAI_API_KEY;

    // If no external AI key is configured, return deterministic insights cleanly
    if (!geminiKey && !openaiKey) {
      return NextResponse.json({
        mode: "deterministic-fallback",
        notice:
          "AI API key not configured. Showing verified rule-based intelligence derived directly from your dataset.",
        insights: deterministicInsights,
      });
    }

    // Optional live AI enrichment when key is present
    try {
      const prompt = `You are an NGO Programme Intelligence Analyst. Review these verified programme metrics and deterministic findings for ${body.metrics.metadata.organisation} (${body.metrics.metadata.programme}, ${body.metrics.metadata.location}).
Return a JSON array of insights matching this exact TypeScript shape:
[{ "id": string, "title": string, "category": "attendance"|"centre_gap"|"reading_progress"|"data_gap"|"trend", "severity": "high"|"medium"|"low", "finding": string, "supportingData": string[], "whyItMatters": string, "hypotheses": string[], "recommendedNextSteps": string[], "missingInformation": string[] }]

STRICT RULES:
- Use ONLY the numbers provided below. Never fabricate figures.
- Clearly label every explanation as a "Hypothesis:".
- Never present correlation as causation.
- Disclose missing data.

Verified Metrics:
${JSON.stringify({
  totalEnrolled: body.metrics.totalEnrolled,
  targetEnrolment: body.metrics.metadata.targetEnrolment,
  overallAttendancePct: body.metrics.overallAttendancePct,
  sessionCompletionPct: body.metrics.sessionCompletionPct,
  avgBaselineReading: body.metrics.avgBaselineReading,
  avgFollowupReading: body.metrics.avgFollowupReading,
  readingScoreChange: body.metrics.readingScoreChange,
  missingFollowupPct: body.metrics.missingFollowupPct,
  centreSummaries: body.metrics.centreSummaries,
  monthlyTrends: body.metrics.monthlyTrends,
  dataCompletenessPct: body.quality.completenessScore,
})}`;

      if (geminiKey) {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: {
                responseMimeType: "application/json",
                temperature: 0.2,
              },
            }),
          }
        );
        if (res.ok) {
          const data = await res.json();
          const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (text) {
            const parsed = JSON.parse(text);
            if (Array.isArray(parsed) && parsed.length > 0) {
              return NextResponse.json({
                mode: "ai",
                insights: parsed,
              });
            }
          }
        }
      } else if (openaiKey) {
        const res = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${openaiKey}`,
          },
          body: JSON.stringify({
            model: "gpt-4o-mini",
            temperature: 0.2,
            messages: [
              {
                role: "system",
                content:
                  "You are an NGO programme intelligence analyst. Return only valid JSON array.",
              },
              { role: "user", content: prompt },
            ],
          }),
        });
        if (res.ok) {
          const data = await res.json();
          const text = data?.choices?.[0]?.message?.content;
          if (text) {
            const cleaned = text.replace(/```json|```/g, "").trim();
            const parsed = JSON.parse(cleaned);
            if (Array.isArray(parsed) && parsed.length > 0) {
              return NextResponse.json({
                mode: "ai",
                insights: parsed,
              });
            }
          }
        }
      }
    } catch {
      // Fall through to deterministic insights if external AI call fails
    }

    return NextResponse.json({
      mode: "deterministic-fallback",
      notice:
        "AI API unavailable. Showing verified rule-based intelligence derived directly from your dataset.",
      insights: deterministicInsights,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to generate insights." },
      { status: 500 }
    );
  }
}
