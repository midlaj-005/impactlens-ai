"use client";

import React from "react";
import {
  Users,
  CalendarCheck,
  BookOpen,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
  Legend,
} from "recharts";
import { useProgramme } from "@/context/ProgrammeContext";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatNumber, formatPercent } from "@/lib/utils";

export default function OverviewPage() {
  const { metrics, selectedCentre } = useProgramme();

  const centreChartData = metrics.centreSummaries.map((c) => ({
    centre: c.centre,
    Attendance: Number(c.avgAttendance.toFixed(1)),
    "Session Completion": Number(c.sessionCompletionRate.toFixed(1)),
    "Reading Gain (x20)": c.readingGain !== null ? Number((c.readingGain * 20).toFixed(1)) : 0,
  }));

  const monthlyChartData = metrics.monthlyTrends.map((m) => ({
    month: m.month.replace("Month ", "M"),
    Attendance: Number(m.avgAttendance.toFixed(1)),
    "Session Completion": Number(m.sessionCompletionRate.toFixed(1)),
  }));

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Programme Overview
          </h1>
          <p className="text-sm text-slate-500">
            {metrics.metadata.programme} • {metrics.metadata.location}
            {selectedCentre !== "All" ? ` • Filtered: ${selectedCentre}` : ""}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="teal">
            Data Completeness: {formatPercent(metrics.dataCompletenessPct)}
          </Badge>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-slate-500">
              Total Children Enrolled
            </CardTitle>
            <Users className="h-4 w-4 text-indigo-900" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900">
              {formatNumber(metrics.totalEnrolled)}
            </div>
            <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
              <span>Target: {formatNumber(metrics.metadata.targetEnrolment)}</span>
              <span className="font-semibold text-teal-700">
                {formatPercent(metrics.enrolmentVsTargetPct)}
              </span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-teal-600 transition-all"
                style={{
                  width: `${Math.min(100, metrics.enrolmentVsTargetPct)}%`,
                }}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-slate-500">
              Overall Attendance
            </CardTitle>
            <CalendarCheck className="h-4 w-4 text-teal-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900">
              {formatPercent(metrics.overallAttendancePct)}
            </div>
            <p className="mt-2 text-xs text-slate-500">
              Across {metrics.monthlyTrends.length} programme months
            </p>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-indigo-900 transition-all"
                style={{
                  width: `${Math.min(100, metrics.overallAttendancePct)}%`,
                }}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-slate-500">
              Sessions Completed
            </CardTitle>
            <CheckCircle2 className="h-4 w-4 text-indigo-700" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900">
              {formatNumber(metrics.totalSessionsCompleted)}{" "}
              <span className="text-sm font-normal text-slate-400">
                / {formatNumber(metrics.totalSessionsPlanned)}
              </span>
            </div>
            <p className="mt-2 text-xs text-slate-500">
              Completion rate:{" "}
              <span className="font-semibold text-slate-700">
                {formatPercent(metrics.sessionCompletionPct)}
              </span>
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-slate-500">
              Reading Assessment Change
            </CardTitle>
            <BookOpen className="h-4 w-4 text-teal-600" />
          </CardHeader>
          <CardContent>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900">
                {metrics.readingScoreChange !== null
                  ? `+${metrics.readingScoreChange.toFixed(2)}`
                  : "N/A"}
              </span>
              <span className="text-xs text-slate-500">levels (1–5)</span>
            </div>
            <p className="mt-2 text-xs text-slate-500">
              Baseline:{" "}
              <span className="font-medium text-slate-700">
                {metrics.avgBaselineReading?.toFixed(2) ?? "N/A"}
              </span>{" "}
              → Follow-up:{" "}
              <span className="font-medium text-slate-700">
                {metrics.avgFollowupReading?.toFixed(2) ?? "N/A"}
              </span>
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-teal-600" />
              Monthly Attendance & Session Trends
            </CardTitle>
            <CardDescription>
              6-month trajectory of average attendance and session delivery
            </CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyChartData}>
                <defs>
                  <linearGradient id="attGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0D9488" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#0D9488" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: "#64748B" }} />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fontSize: 12, fill: "#64748B" }}
                  unit="%"
                />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Area
                  type="monotone"
                  dataKey="Attendance"
                  stroke="#0D9488"
                  strokeWidth={2.5}
                  fill="url(#attGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="Session Completion"
                  stroke="#1E1B4B"
                  strokeWidth={2}
                  fill="transparent"
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Centre-Wise Performance Comparison</CardTitle>
            <CardDescription>
              Attendance % and Session Completion % across programme centres
            </CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={centreChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="centre" tick={{ fontSize: 12, fill: "#64748B" }} />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fontSize: 12, fill: "#64748B" }}
                  unit="%"
                />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar
                  dataKey="Attendance"
                  fill="#0D9488"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="Session Completion"
                  fill="#1E1B4B"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Centre-wise Table */}
      <Card>
        <CardHeader>
          <CardTitle>Centre-Wise Breakdown & Field Observations</CardTitle>
          <CardDescription>
            All figures are calculated directly from the loaded dataset
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 pr-4">Centre</th>
                  <th className="py-3 px-3">Enrolled</th>
                  <th className="py-3 px-3">Attendance</th>
                  <th className="py-3 px-3">Sessions</th>
                  <th className="py-3 px-3">Reading Gain</th>
                  <th className="py-3 px-3">Missing Follow-up</th>
                  <th className="py-3 pl-3">Latest Field Observation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {metrics.centreSummaries.map((c) => (
                  <tr key={c.centre} className="hover:bg-slate-50/70">
                    <td className="py-3 pr-4 font-semibold text-slate-900">
                      {c.centre}
                    </td>
                    <td className="py-3 px-3 text-slate-700">
                      {c.enrolledChildren}
                    </td>
                    <td className="py-3 px-3">
                      <Badge
                        variant={
                          c.avgAttendance >= 80
                            ? "teal"
                            : c.avgAttendance >= 70
                            ? "amber"
                            : "destructive"
                        }
                      >
                        {formatPercent(c.avgAttendance)}
                      </Badge>
                    </td>
                    <td className="py-3 px-3 text-slate-700">
                      {c.sessionsCompleted}/{c.sessionsPlanned} (
                      {formatPercent(c.sessionCompletionRate)})
                    </td>
                    <td className="py-3 px-3 font-medium text-slate-800">
                      {c.readingGain !== null
                        ? `+${c.readingGain.toFixed(2)}`
                        : "N/A"}
                    </td>
                    <td className="py-3 px-3">
                      {c.missingFollowupCount > 0 ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700">
                          <AlertCircle className="h-3.5 w-3.5" />
                          {c.missingFollowupCount} children
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">None</span>
                      )}
                    </td>
                    <td className="py-3 pl-3 text-xs text-slate-600 max-w-xs">
                      {c.observations[c.observations.length - 1] ?? "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
