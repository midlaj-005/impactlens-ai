"use client";

import React from "react";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { FileText, Download, Printer } from "lucide-react";
import { useProgramme } from "@/context/ProgrammeContext";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatNumber, formatPercent } from "@/lib/utils";

export default function ReportsPage() {
  const { fullMetrics, quality, insights } = useProgramme();

  const exportCSV = () => {
    const rows = [
      [
        "Centre",
        "Enrolled Children",
        "Avg Attendance (%)",
        "Sessions Completed",
        "Sessions Planned",
        "Session Completion (%)",
        "Baseline Reading",
        "Follow-up Reading",
        "Reading Gain",
        "Missing Follow-ups",
      ],
      ...fullMetrics.centreSummaries.map((c) => [
        c.centre,
        String(c.enrolledChildren),
        c.avgAttendance.toFixed(1),
        String(c.sessionsCompleted),
        String(c.sessionsPlanned),
        c.sessionCompletionRate.toFixed(1),
        c.avgBaselineReading?.toFixed(2) ?? "N/A",
        c.avgFollowupReading?.toFixed(2) ?? "N/A",
        c.readingGain !== null ? c.readingGain.toFixed(2) : "N/A",
        String(c.missingFollowupCount),
      ]),
    ];

    const csvContent = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "impactlens-programme-report.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportPDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text(
      `${fullMetrics.metadata.organisation} — Programme Report`,
      14,
      18
    );
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(
      `${fullMetrics.metadata.programme} | ${fullMetrics.metadata.location} | ${fullMetrics.metadata.duration}`,
      14,
      25
    );

    doc.setTextColor(20);
    doc.setFontSize(11);
    doc.text("Key Programme Indicators", 14, 35);
    doc.setFontSize(9.5);
    doc.text(
      `Enrolled: ${fullMetrics.totalEnrolled} / ${fullMetrics.metadata.targetEnrolment} (${formatPercent(
        fullMetrics.enrolmentVsTargetPct
      )})   |   Attendance: ${formatPercent(
        fullMetrics.overallAttendancePct
      )}   |   Sessions: ${fullMetrics.totalSessionsCompleted}/${
        fullMetrics.totalSessionsPlanned
      } (${formatPercent(fullMetrics.sessionCompletionPct)})`,
      14,
      42
    );
    doc.text(
      `Reading Change: ${
        fullMetrics.readingScoreChange !== null
          ? `+${fullMetrics.readingScoreChange.toFixed(2)}`
          : "N/A"
      } levels (Baseline ${
        fullMetrics.avgBaselineReading?.toFixed(2) ?? "N/A"
      } -> Follow-up ${
        fullMetrics.avgFollowupReading?.toFixed(2) ?? "N/A"
      })   |   Data Completeness: ${formatPercent(quality.completenessScore)}`,
      14,
      48
    );

    autoTable(doc, {
      startY: 55,
      head: [
        [
          "Centre",
          "Enrolled",
          "Attendance",
          "Sessions",
          "Reading Gain",
          "Missing Follow-up",
        ],
      ],
      body: fullMetrics.centreSummaries.map((c) => [
        c.centre,
        String(c.enrolledChildren),
        formatPercent(c.avgAttendance),
        `${c.sessionsCompleted}/${c.sessionsPlanned}`,
        c.readingGain !== null ? `+${c.readingGain.toFixed(2)}` : "N/A",
        String(c.missingFollowupCount),
      ]),
      styles: { fontSize: 8.5 },
      headStyles: { fillColor: [30, 27, 75] },
    });

    const finalY =
      (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable
        ?.finalY ?? 110;

    doc.setFontSize(11);
    doc.text("Major Findings & Recommendations", 14, finalY + 10);
    doc.setFontSize(8.5);
    let y = finalY + 17;
    insights.slice(0, 3).forEach((ins, idx) => {
      const lines = doc.splitTextToSize(`${idx + 1}. ${ins.finding}`, 180);
      doc.text(lines, 14, y);
      y += lines.length * 4.5 + 2;
    });

    doc.save("impactlens-programme-report.pdf");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            <FileText className="h-6 w-6 text-teal-600" />
            One-Page Programme Report
          </h1>
          <p className="text-sm text-slate-500">
            Executive summary ready for leadership, donors, and field teams
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={exportCSV}>
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
          <Button onClick={exportPDF}>
            <Printer className="h-4 w-4" />
            Export PDF
          </Button>
        </div>
      </div>

      {/* Report Document */}
      <Card className="p-6 sm:p-8 space-y-6">
        <div className="border-b border-slate-200 pb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold text-indigo-950">
              {fullMetrics.metadata.organisation}
            </h2>
            <p className="text-sm text-slate-600">
              {fullMetrics.metadata.programme} • {fullMetrics.metadata.location} •{" "}
              {fullMetrics.metadata.duration}
            </p>
          </div>
          <div className="text-xs text-slate-400">
            Generated by ImpactLens AI
          </div>
        </div>

        {/* Key Indicators */}
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
            Key Programme Indicators
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="rounded-lg bg-slate-50 p-3 border border-slate-100">
              <div className="text-xs text-slate-500">Enrolment</div>
              <div className="text-lg font-bold text-slate-900">
                {formatNumber(fullMetrics.totalEnrolled)} /{" "}
                {formatNumber(fullMetrics.metadata.targetEnrolment)}
              </div>
              <div className="text-xs text-teal-700 font-medium">
                {formatPercent(fullMetrics.enrolmentVsTargetPct)} of target
              </div>
            </div>
            <div className="rounded-lg bg-slate-50 p-3 border border-slate-100">
              <div className="text-xs text-slate-500">Overall Attendance</div>
              <div className="text-lg font-bold text-slate-900">
                {formatPercent(fullMetrics.overallAttendancePct)}
              </div>
            </div>
            <div className="rounded-lg bg-slate-50 p-3 border border-slate-100">
              <div className="text-xs text-slate-500">Session Completion</div>
              <div className="text-lg font-bold text-slate-900">
                {formatPercent(fullMetrics.sessionCompletionPct)}
              </div>
              <div className="text-xs text-slate-500">
                {fullMetrics.totalSessionsCompleted}/
                {fullMetrics.totalSessionsPlanned} sessions
              </div>
            </div>
            <div className="rounded-lg bg-slate-50 p-3 border border-slate-100">
              <div className="text-xs text-slate-500">Reading Gain</div>
              <div className="text-lg font-bold text-slate-900">
                {fullMetrics.readingScoreChange !== null
                  ? `+${fullMetrics.readingScoreChange.toFixed(2)}`
                  : "N/A"}
              </div>
              <div className="text-xs text-slate-500">
                {fullMetrics.avgBaselineReading?.toFixed(2) ?? "N/A"} →{" "}
                {fullMetrics.avgFollowupReading?.toFixed(2) ?? "N/A"}
              </div>
            </div>
          </div>
        </div>

        {/* Centre-wise Comparison */}
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
            Centre-Wise Comparisons
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 uppercase">
                  <th className="py-2 pr-3">Centre</th>
                  <th className="py-2 px-3">Enrolled</th>
                  <th className="py-2 px-3">Attendance</th>
                  <th className="py-2 px-3">Sessions</th>
                  <th className="py-2 px-3">Reading Gain</th>
                  <th className="py-2 pl-3">Missing Follow-up</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {fullMetrics.centreSummaries.map((c) => (
                  <tr key={c.centre}>
                    <td className="py-2 pr-3 font-semibold text-slate-800">
                      {c.centre}
                    </td>
                    <td className="py-2 px-3">{c.enrolledChildren}</td>
                    <td className="py-2 px-3">
                      {formatPercent(c.avgAttendance)}
                    </td>
                    <td className="py-2 px-3">
                      {c.sessionsCompleted}/{c.sessionsPlanned} (
                      {formatPercent(c.sessionCompletionRate)})
                    </td>
                    <td className="py-2 px-3">
                      {c.readingGain !== null
                        ? `+${c.readingGain.toFixed(2)}`
                        : "N/A"}
                    </td>
                    <td className="py-2 pl-3">{c.missingFollowupCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Major Findings & Recommendations */}
        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
              Major Findings & Areas Requiring Attention
            </h3>
            <ul className="space-y-2 text-xs text-slate-700 leading-relaxed">
              {insights.map((ins) => (
                <li key={ins.id}>
                  <span className="font-semibold text-slate-900">
                    {ins.title}:
                  </span>{" "}
                  {ins.finding}
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-4">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                Recommendations
              </h3>
              <ul className="space-y-1.5 text-xs text-slate-700">
                {insights.flatMap((i) => i.recommendedNextSteps).slice(0, 4).map((rec, idx) => (
                  <li key={idx}>
                    {idx + 1}. {rec}
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-lg bg-slate-50 p-3 border border-slate-200">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Data Limitations
              </h3>
              <p className="text-xs text-slate-600">
                Overall dataset completeness is{" "}
                {formatPercent(quality.completenessScore)}, with{" "}
                {formatPercent(fullMetrics.missingFollowupPct)} of enrolled
                children missing endline reading scores. No control group is
                included, so observed gains should not be interpreted as causal
                impact.
              </p>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
