"use client";

import React, { useState } from "react";
import Papa from "papaparse";
import * as XLSX from "xlsx";
import {
  ShieldCheck,
  Upload,
  Download,
  AlertTriangle,
  CheckCircle2,
  FileSpreadsheet,
} from "lucide-react";
import { useProgramme } from "@/context/ProgrammeContext";
import { ProgrammeRecord } from "@/types/programme";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatPercent } from "@/lib/utils";

const TARGET_FIELDS: {
  key: keyof ProgrammeRecord;
  label: string;
  required?: boolean;
}[] = [
  { key: "childId", label: "Child ID", required: true },
  { key: "centre", label: "Centre Name", required: true },
  { key: "month", label: "Month", required: true },
  { key: "attendanceRate", label: "Attendance Rate (%)" },
  { key: "sessionsPlanned", label: "Sessions Planned" },
  { key: "sessionsCompleted", label: "Sessions Completed" },
  { key: "baselineReadingScore", label: "Baseline Reading (1-5)" },
  { key: "followupReadingScore", label: "Follow-up Reading (1-5)" },
  { key: "fieldObservation", label: "Field Observation" },
];

export default function DataQualityPage() {
  const { quality, setDataset } = useProgramme();
  const [rawRows, setRawRows] = useState<Record<string, unknown>[]>([]);
  const [headers, setHeaders] = useState<string[]>([]);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);
  const [severityFilter, setSeverityFilter] = useState<string>("all");

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    setUploadSuccess(null);

    const ext = file.name.split(".").pop()?.toLowerCase();

    try {
      if (ext === "csv") {
        Papa.parse<Record<string, unknown>>(file, {
          header: true,
          skipEmptyLines: true,
          complete: (results) => {
            if (!results.data || results.data.length === 0) {
              setUploadError("The uploaded CSV file appears to be empty.");
              return;
            }
            const cols = Object.keys(results.data[0]);
            initMapping(cols, results.data);
          },
          error: () => {
            setUploadError("Failed to parse CSV file. Please check formatting.");
          },
        });
      } else if (ext === "xlsx" || ext === "xls") {
        const buffer = await file.arrayBuffer();
        const wb = XLSX.read(buffer, { type: "array" });
        const firstSheet = wb.SheetNames[0];
        const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
          wb.Sheets[firstSheet]
        );
        if (!rows || rows.length === 0) {
          setUploadError("The uploaded Excel sheet appears to be empty.");
          return;
        }
        const cols = Object.keys(rows[0]);
        initMapping(cols, rows);
      } else {
        setUploadError("Unsupported file type. Please upload .csv, .xlsx, or .xls.");
      }
    } catch {
      setUploadError("Could not read the uploaded file.");
    }
  };

  const initMapping = (cols: string[], rows: Record<string, unknown>[]) => {
    setHeaders(cols);
    setRawRows(rows);
    const autoMap: Record<string, string> = {};
    for (const field of TARGET_FIELDS) {
      const match = cols.find(
        (c) =>
          c.toLowerCase().replace(/[^a-z0-9]/g, "") ===
            field.key.toLowerCase() ||
          c.toLowerCase().includes(field.label.toLowerCase().split(" ")[0])
      );
      if (match) autoMap[field.key] = match;
    }
    setMapping(autoMap);
  };

  const applyMappedDataset = () => {
    if (!mapping.childId || !mapping.centre || !mapping.month) {
      setUploadError(
        "Please map at least Child ID, Centre Name, and Month before importing."
      );
      return;
    }

    const parsed: ProgrammeRecord[] = rawRows.map((row, idx) => {
      const monthStr = String(row[mapping.month] ?? `Month ${(idx % 6) + 1}`);
      const numMatch = monthStr.match(/\d+/);
      const monthIndex = numMatch ? Number(numMatch[0]) : (idx % 6) + 1;

      const parseOptNum = (col?: string): number | null => {
        if (!col) return null;
        const val = row[col];
        if (val === undefined || val === null || val === "") return null;
        const n = Number(val);
        return Number.isFinite(n) ? n : null;
      };

      return {
        childId: String(row[mapping.childId] ?? "").trim(),
        centre: String(row[mapping.centre] ?? "").trim(),
        month: monthStr,
        monthIndex,
        enrolled: true,
        attendanceRate: parseOptNum(mapping.attendanceRate),
        sessionsPlanned: parseOptNum(mapping.sessionsPlanned) ?? 12,
        sessionsCompleted: parseOptNum(mapping.sessionsCompleted) ?? 10,
        baselineReadingScore: parseOptNum(mapping.baselineReadingScore),
        followupReadingScore: parseOptNum(mapping.followupReadingScore),
        fieldObservation: mapping.fieldObservation
          ? String(row[mapping.fieldObservation] ?? "")
          : undefined,
      };
    });

    const centres = Array.from(new Set(parsed.map((p) => p.centre))).filter(
      Boolean
    );
    setDataset(parsed, { centres });
    setUploadSuccess(
      `Imported ${parsed.length} rows across ${centres.length} centres. All dashboards and AI insights have been updated.`
    );
    setRawRows([]);
    setHeaders([]);
  };

  const downloadValidationSummary = () => {
    const csvRows = [
      ["Row", "Column", "Severity", "Message", "Value"],
      ...quality.issues.map((i) => [
        String(i.row),
        i.column,
        i.severity,
        `"${i.message.replace(/"/g, '""')}"`,
        i.value ?? "",
      ]),
    ];
    const csvContent = csvRows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "impactlens-validation-summary.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredIssues =
    severityFilter === "all"
      ? quality.issues
      : quality.issues.filter((i) => i.severity === severityFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            <ShieldCheck className="h-6 w-6 text-teal-600" />
            Data Quality & Upload
          </h1>
          <p className="text-sm text-slate-500">
            Upload CSV or Excel datasets, map columns, and inspect validation
            checks
          </p>
        </div>

        <Button variant="outline" onClick={downloadValidationSummary}>
          <Download className="h-4 w-4" />
          Download Validation Summary
        </Button>
      </div>

      {/* Upload & Column Mapping */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileSpreadsheet className="h-4 w-4 text-indigo-900" />
            Import Programme Data (CSV / Excel)
          </CardTitle>
          <CardDescription>
            Upload a .csv, .xlsx, or .xls file to validate and analyse your own
            programme records
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/60 p-6 text-center hover:border-teal-500 transition-colors cursor-pointer">
            <Upload className="h-7 w-7 text-teal-600 mb-2" />
            <span className="text-sm font-medium text-slate-700">
              Click to select a CSV or Excel file
            </span>
            <span className="text-xs text-slate-400 mt-1">
              Supports .csv, .xlsx, .xls
            </span>
            <input
              type="file"
              accept=".csv,.xlsx,.xls"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>

          {uploadError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
              {uploadError}
            </div>
          )}

          {uploadSuccess && (
            <div className="rounded-lg border border-teal-200 bg-teal-50 p-3 text-xs text-teal-800 flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-teal-600 shrink-0" />
              {uploadSuccess}
            </div>
          )}

          {headers.length > 0 && (
            <div className="space-y-4 rounded-xl border border-slate-200 p-4 bg-white">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold text-slate-800">
                  Column Mapping ({rawRows.length} rows detected)
                </h4>
                <Button size="sm" onClick={applyMappedDataset}>
                  Apply & Validate Dataset
                </Button>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {TARGET_FIELDS.map((field) => (
                  <div key={field.key} className="space-y-1">
                    <label className="text-xs font-medium text-slate-600">
                      {field.label}
                      {field.required && (
                        <span className="text-rose-500"> *</span>
                      )}
                    </label>
                    <select
                      value={mapping[field.key] ?? ""}
                      onChange={(e) =>
                        setMapping((prev) => ({
                          ...prev,
                          [field.key]: e.target.value,
                        }))
                      }
                      className="w-full h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-700"
                    >
                      <option value="">-- Not mapped --</option>
                      {headers.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Quality KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-slate-500">
              Completeness Score
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-teal-700">
              {formatPercent(quality.completenessScore)}
            </div>
            <p className="text-xs text-slate-500 mt-1">
              {quality.validRows} / {quality.totalRows} rows valid
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-slate-500">
              Missing Values
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-700">
              {quality.missingValuesCount}
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Across attendance & assessments
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-slate-500">
              Duplicate Records
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900">
              {quality.duplicateChildMonthCount}
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Same Child ID + Month
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-slate-500">
              Invalid Value Warnings
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-rose-700">
              {quality.invalidValuesCount}
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Out-of-range scores or rates
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Issues Table */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Validation Findings ({filteredIssues.length})</CardTitle>
            <CardDescription>
              Showing detected missing values, duplicates, and out-of-range
              entries
            </CardDescription>
          </div>
          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700"
          >
            <option value="all">All Severities</option>
            <option value="error">Errors</option>
            <option value="warning">Warnings</option>
            <option value="info">Info</option>
          </select>
        </CardHeader>
        <CardContent>
          <div className="max-h-80 overflow-y-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 uppercase">
                  <th className="py-2 pr-3">Row</th>
                  <th className="py-2 px-3">Column</th>
                  <th className="py-2 px-3">Severity</th>
                  <th className="py-2 pl-3">Message</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredIssues.slice(0, 50).map((issue) => (
                  <tr key={issue.id}>
                    <td className="py-2 pr-3 font-mono text-slate-600">
                      #{issue.row}
                    </td>
                    <td className="py-2 px-3 font-medium text-slate-800">
                      {issue.column}
                    </td>
                    <td className="py-2 px-3">
                      <Badge
                        variant={
                          issue.severity === "error"
                            ? "destructive"
                            : issue.severity === "warning"
                            ? "amber"
                            : "secondary"
                        }
                      >
                        {issue.severity}
                      </Badge>
                    </td>
                    <td className="py-2 pl-3 text-slate-600">
                      {issue.message}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredIssues.length === 0 && (
              <div className="py-8 text-center text-xs text-slate-500">
                <AlertTriangle className="mx-auto mb-1.5 h-5 w-5 text-teal-600" />
                No validation issues found for this filter.
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
