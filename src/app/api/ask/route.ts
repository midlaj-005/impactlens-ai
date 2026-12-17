import { NextRequest, NextResponse } from "next/server";
import { DataQualityReport, ProgrammeMetrics } from "@/types/programme";
import { formatPercent } from "@/lib/utils";

function answerDeterministically(
  question: string,
  metrics: ProgrammeMetrics,
  quality: DataQualityReport
): { answer: string; referencedMetrics: string[] } {
  const q = question.toLowerCase();

  const sortedByAttendance = [...metrics.centreSummaries].sort(
    (a, b) => a.avgAttendance - b.avgAttendance
  );
  const lowestCentre = sortedByAttendance[0];
  const highestCentre = sortedByAttendance[sortedByAttendance.length - 1];

  if (q.includes("attendance") || q.includes("why is attendance")) {
    const obsText =
      lowestCentre?.observations.length > 0
        ? ` Field observations at ${lowestCentre.centre} note: "${lowestCentre.observations.join(
            '" | "'
          )}".`
        : "";
    return {
      answer: `**Facts from the dataset:**
• Overall programme attendance is **${formatPercent(metrics.overallAttendancePct)}** across ${metrics.totalEnrolled} enrolled children.
• **${lowestCentre?.centre}** has the lowest attendance at **${formatPercent(lowestCentre?.avgAttendance ?? 0)}**, compared to **${highestCentre?.centre}** at **${formatPercent(highestCentre?.avgAttendance ?? 0)}**.${obsText}

**Possible explanations (Hypotheses — not proven causes):**
• Hypothesis: Weather disruptions, local travel barriers, or facility maintenance may have reduced turnout in specific months.
• Hypothesis: Seasonal household mobility or competing after-school responsibilities may affect regular attendance.

**Insufficient information:**
• Individual reason-for-absence codes are not recorded in this dataset, so the exact cause cannot be confirmed without speaking to centre facilitators.`,
      referencedMetrics: [
        `Overall Attendance: ${formatPercent(metrics.overallAttendancePct)}`,
        `${lowestCentre?.centre} Attendance: ${formatPercent(lowestCentre?.avgAttendance ?? 0)}`,
      ],
    };
  }

  if (q.includes("centre") || q.includes("attention") || q.includes("which")) {
    const sortedByMissing = [...metrics.centreSummaries].sort(
      (a, b) => b.missingFollowupCount - a.missingFollowupCount
    );
    const mostMissing = sortedByMissing[0];

    return {
      answer: `**Centres requiring priority attention:**
1. **${lowestCentre?.centre}** — Lowest average attendance (**${formatPercent(lowestCentre?.avgAttendance ?? 0)}**) and lowest session completion (**${formatPercent(lowestCentre?.sessionCompletionRate ?? 0)}**, ${lowestCentre?.sessionsCompleted}/${lowestCentre?.sessionsPlanned} sessions).
2. **${mostMissing?.centre}** — Highest missing endline reading assessments (**${mostMissing?.missingFollowupCount}** of ${mostMissing?.enrolledChildren} enrolled children missing follow-up scores).

**Recommended next step:**
• Conduct a field check-in at ${lowestCentre?.centre} on attendance barriers, and schedule catch-up reading assessments at ${mostMissing?.centre}.`,
      referencedMetrics: [
        `${lowestCentre?.centre} Attendance: ${formatPercent(lowestCentre?.avgAttendance ?? 0)}`,
        `${mostMissing?.centre} Missing Follow-ups: ${mostMissing?.missingFollowupCount}`,
      ],
    };
  }

  if (q.includes("reading") || q.includes("level") || q.includes("score") || q.includes("learning")) {
    const baseline = metrics.avgBaselineReading?.toFixed(2) ?? "N/A";
    const followup = metrics.avgFollowupReading?.toFixed(2) ?? "N/A";
    const change =
      metrics.readingScoreChange !== null
        ? `+${metrics.readingScoreChange.toFixed(2)}`
        : "N/A";

    return {
      answer: `**Reading Assessment Progress (1–5 scale):**
• **Baseline average:** ${baseline}
• **Follow-up average:** ${followup}
• **Average change:** **${change} levels** across assessed children.

**Centre-wise gains:**
${metrics.centreSummaries
  .map(
    (c) =>
      `• **${c.centre}:** ${c.avgBaselineReading?.toFixed(2) ?? "N/A"} → ${
        c.avgFollowupReading?.toFixed(2) ?? "N/A"
      } (${c.readingGain !== null ? `+${c.readingGain.toFixed(2)}` : "N/A"})`
  )
  .join("\n")}

**Data limitation:**
• **${formatPercent(metrics.missingFollowupPct)}** of enrolled children are missing follow-up scores, and there is no control group, so gains should be interpreted as observed progress rather than proven causal impact.`,
      referencedMetrics: [
        `Baseline Avg: ${baseline}`,
        `Follow-up Avg: ${followup}`,
        `Change: ${change}`,
      ],
    };
  }

  if (q.includes("missing") || q.includes("quality") || q.includes("gap")) {
    return {
      answer: `**Data Quality & Missing Information Summary:**
• **Overall dataset completeness:** ${formatPercent(quality.completenessScore)} (${quality.validRows} of ${quality.totalRows} rows valid).
• **Missing follow-up reading scores:** ${formatPercent(metrics.missingFollowupPct)} of enrolled children.
• **Duplicate child-month records:** ${quality.duplicateChildMonthCount}.
• **Invalid value warnings:** ${quality.invalidValuesCount}.

**What is not captured in this dataset:**
• Reason-for-absence codes, facilitator-to-child ratios, and local school exam/holiday calendars.`,
      referencedMetrics: [
        `Completeness: ${formatPercent(quality.completenessScore)}`,
        `Missing Follow-ups: ${formatPercent(metrics.missingFollowupPct)}`,
      ],
    };
  }

  if (q.includes("investigate") || q.includes("manager") || q.includes("next")) {
    return {
      answer: `**Top 3 priorities for the Programme Manager to investigate:**
1. **Attendance & session delivery at ${lowestCentre?.centre}:** Attendance is ${formatPercent(lowestCentre?.avgAttendance ?? 0)} and session completion is ${formatPercent(lowestCentre?.sessionCompletionRate ?? 0)}. Review facilitator logs and family feedback.
2. **Incomplete endline assessments:** ${formatPercent(metrics.missingFollowupPct)} of children lack follow-up reading scores. Verify whether paper forms are awaiting digitisation.
3. **Mid-programme attendance dip:** Check whether local school exams, monsoon weather, or community events coincided with the lowest attendance month.`,
      referencedMetrics: [
        `Overall Attendance: ${formatPercent(metrics.overallAttendancePct)}`,
        `Session Completion: ${formatPercent(metrics.sessionCompletionPct)}`,
      ],
    };
  }

  return {
    answer: `Based on the currently loaded dataset for **${metrics.metadata.organisation}** (${metrics.totalEnrolled} enrolled children across ${metrics.centreSummaries.length} centres, ${formatPercent(metrics.overallAttendancePct)} average attendance, ${formatPercent(metrics.sessionCompletionPct)} session completion):

• **Reading progress:** Baseline ${metrics.avgBaselineReading?.toFixed(2) ?? "N/A"} → Follow-up ${metrics.avgFollowupReading?.toFixed(2) ?? "N/A"} (${metrics.readingScoreChange !== null ? `+${metrics.readingScoreChange.toFixed(2)}` : "N/A"} levels).
• **Data completeness:** ${formatPercent(quality.completenessScore)}, with ${formatPercent(metrics.missingFollowupPct)} missing follow-up reading scores.

If you are asking about a specific factor not recorded in this dataset (such as individual family circumstances or facilitator hours), there is **insufficient information** in the loaded data to answer that directly. Try asking about attendance, centres needing attention, reading levels, or missing data.`,
    referencedMetrics: [
      `Enrolled: ${metrics.totalEnrolled}/${metrics.metadata.targetEnrolment}`,
      `Attendance: ${formatPercent(metrics.overallAttendancePct)}`,
    ],
  };
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      question: string;
      metrics: ProgrammeMetrics;
      quality: DataQualityReport;
    };

    if (!body?.question || !body?.metrics || !body?.quality) {
      return NextResponse.json(
        { error: "Missing question, metrics, or quality payload." },
        { status: 400 }
      );
    }

    const geminiKey = process.env.GEMINI_API_KEY;
    const openaiKey = process.env.OPENAI_API_KEY;

    if (geminiKey || openaiKey) {
      const systemPrompt = `You are ImpactLens AI, an NGO Programme Intelligence Assistant.
Answer the programme manager's question using ONLY the verified metrics below.
STRICT SAFETY RULES:
1. Never fabricate numbers or statistics.
2. Clearly distinguish verified facts from hypotheses (label hypotheses explicitly).
3. Never claim causal impact without a control group.
4. Explicitly state when information is insufficient or missing from the dataset.
5. Keep the response concise, clear, and actionable for a non-technical NGO programme manager.

Verified Programme Metrics:
${JSON.stringify({
  organisation: body.metrics.metadata.organisation,
  programme: body.metrics.metadata.programme,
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

      try {
        if (geminiKey) {
          const res = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiKey}`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                contents: [
                  {
                    parts: [
                      { text: `${systemPrompt}\n\nUser Question: ${body.question}` },
                    ],
                  },
                ],
                generationConfig: { temperature: 0.2 },
              }),
            }
          );
          if (res.ok) {
            const data = await res.json();
            const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
            if (text) {
              return NextResponse.json({
                answer: text,
                source: "ai",
                referencedMetrics: [],
              });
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
                { role: "system", content: systemPrompt },
                { role: "user", content: body.question },
              ],
            }),
          });
          if (res.ok) {
            const data = await res.json();
            const text = data?.choices?.[0]?.message?.content;
            if (text) {
              return NextResponse.json({
                answer: text,
                source: "ai",
                referencedMetrics: [],
              });
            }
          }
        }
      } catch {
        // Fall through to deterministic fallback
      }
    }

    const fallback = answerDeterministically(
      body.question,
      body.metrics,
      body.quality
    );
    return NextResponse.json({
      answer: fallback.answer,
      source: "deterministic-fallback",
      referencedMetrics: fallback.referencedMetrics,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to process question." },
      { status: 500 }
    );
  }
}
