"use client";

import React, { useState } from "react";
import {
  Sparkles,
  RefreshCw,
  AlertTriangle,
  Info,
  CheckCircle2,
  HelpCircle,
  Lightbulb,
} from "lucide-react";
import { useProgramme } from "@/context/ProgrammeContext";
import { AIInsight } from "@/types/programme";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function IntelligencePage() {
  const { fullMetrics, quality, insights: initialInsights } = useProgramme();
  const [insights, setInsights] = useState<AIInsight[]>(initialInsights);
  const [loading, setLoading] = useState(false);
  const [modeNotice, setModeNotice] = useState<string | null>(null);
  const [filterSeverity, setFilterSeverity] = useState<string>("all");

  const handleRefresh = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/insights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ metrics: fullMetrics, quality }),
      });
      const data = await res.json();
      if (Array.isArray(data.insights)) {
        setInsights(data.insights);
      }
      if (data.notice) {
        setModeNotice(data.notice);
      } else {
        setModeNotice(null);
      }
    } catch {
      setModeNotice(
        "Could not reach AI service. Displaying verified rule-based insights."
      );
    } finally {
      setLoading(false);
    }
  };

  const displayedInsights =
    filterSeverity === "all"
      ? insights
      : insights.filter((i) => i.severity === filterSeverity);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            <Sparkles className="h-6 w-6 text-teal-600" />
            AI Programme Intelligence
          </h1>
          <p className="text-sm text-slate-500">
            Evidence-based findings separated from hypotheses and data gaps
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={filterSeverity}
            onChange={(e) => setFilterSeverity(e.target.value)}
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700"
            aria-label="Filter insights by priority"
          >
            <option value="all">All Priorities ({insights.length})</option>
            <option value="high">High Priority</option>
            <option value="medium">Medium Priority</option>
            <option value="low">Low Priority</option>
          </select>

          <Button onClick={handleRefresh} disabled={loading} size="md">
            <RefreshCw
              className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
            />
            {loading ? "Analysing..." : "Refresh Analysis"}
          </Button>
        </div>
      </div>

      {modeNotice && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/80 p-3.5 text-xs text-amber-900">
          <Info className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
          <span>{modeNotice}</span>
        </div>
      )}

      <div className="space-y-5">
        {displayedInsights.map((insight) => (
          <Card key={insight.id} className="overflow-hidden">
            <CardHeader className="border-b border-slate-100 bg-slate-50/50">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="text-base text-slate-900">
                  {insight.title}
                </CardTitle>
                <Badge
                  variant={
                    insight.severity === "high"
                      ? "destructive"
                      : insight.severity === "medium"
                      ? "amber"
                      : "teal"
                  }
                >
                  {insight.severity.toUpperCase()} PRIORITY
                </Badge>
              </div>
            </CardHeader>

            <CardContent className="grid gap-5 pt-5 md:grid-cols-2">
              <div className="space-y-4">
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Finding (Verified Fact)
                  </h4>
                  <p className="mt-1 text-sm text-slate-800 leading-relaxed">
                    {insight.finding}
                  </p>
                </div>

                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Supporting Data
                  </h4>
                  <ul className="mt-1.5 space-y-1">
                    {insight.supportingData.map((d, idx) => (
                      <li
                        key={idx}
                        className="flex items-center gap-2 text-xs text-slate-700"
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-teal-600 shrink-0" />
                        {d}
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Why It Matters
                  </h4>
                  <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                    {insight.whyItMatters}
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="rounded-lg border border-indigo-100 bg-indigo-50/40 p-3.5">
                  <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-indigo-900">
                    <Lightbulb className="h-3.5 w-3.5 text-indigo-600" />
                    Possible Explanations (Hypotheses — Not Proven Causes)
                  </h4>
                  <ul className="mt-2 space-y-1.5">
                    {insight.hypotheses.map((h, idx) => (
                      <li key={idx} className="text-xs text-slate-700">
                        • {h}
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-teal-700">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Recommended Next Steps
                  </h4>
                  <ul className="mt-1.5 space-y-1">
                    {insight.recommendedNextSteps.map((step, idx) => (
                      <li key={idx} className="text-xs text-slate-700">
                        {idx + 1}. {step}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <HelpCircle className="h-3.5 w-3.5" />
                    Missing Information
                  </h4>
                  <ul className="mt-1.5 space-y-1">
                    {insight.missingInformation.map((m, idx) => (
                      <li key={idx} className="text-xs text-slate-600">
                        • {m}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}

        {displayedInsights.length === 0 && (
          <Card>
            <CardContent className="py-10 text-center text-sm text-slate-500">
              <AlertTriangle className="mx-auto mb-2 h-6 w-6 text-slate-400" />
              No insights match the selected priority filter.
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
