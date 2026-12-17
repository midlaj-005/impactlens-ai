import {
  DataQualityReport,
  ProgrammeRecord,
  ValidationIssue,
} from "@/types/programme";

export function validateProgrammeRecords(
  records: ProgrammeRecord[]
): DataQualityReport {
  const issues: ValidationIssue[] = [];
  const seenChildMonth = new Set<string>();
  let duplicateChildMonthCount = 0;
  let missingValuesCount = 0;
  let invalidValuesCount = 0;
  const invalidRowIndices = new Set<number>();

  records.forEach((r, idx) => {
    const rowNum = idx + 1;

    if (!r.childId || !r.childId.trim()) {
      missingValuesCount++;
      invalidRowIndices.add(idx);
      issues.push({
        id: `missing-id-${rowNum}`,
        row: rowNum,
        column: "childId",
        severity: "error",
        message: "Missing Child ID.",
      });
    }

    if (!r.centre || !r.centre.trim()) {
      missingValuesCount++;
      invalidRowIndices.add(idx);
      issues.push({
        id: `missing-centre-${rowNum}`,
        row: rowNum,
        column: "centre",
        severity: "error",
        message: "Missing Centre name.",
      });
    }

    const dupKey = `${r.childId}__${r.monthIndex}`;
    if (seenChildMonth.has(dupKey)) {
      duplicateChildMonthCount++;
      invalidRowIndices.add(idx);
      issues.push({
        id: `dup-${rowNum}`,
        row: rowNum,
        column: "childId",
        severity: "warning",
        message: `Duplicate record for ${r.childId} in ${r.month}.`,
        value: r.childId,
      });
    } else {
      seenChildMonth.add(dupKey);
    }

    if (r.attendanceRate === null || r.attendanceRate === undefined) {
      missingValuesCount++;
      issues.push({
        id: `missing-att-${rowNum}`,
        row: rowNum,
        column: "attendanceRate",
        severity: "warning",
        message: `Missing attendance rate for ${r.childId} (${r.month}).`,
      });
    } else if (r.attendanceRate < 0 || r.attendanceRate > 100) {
      invalidValuesCount++;
      invalidRowIndices.add(idx);
      issues.push({
        id: `inv-att-${rowNum}`,
        row: rowNum,
        column: "attendanceRate",
        severity: "error",
        message: `Attendance rate ${r.attendanceRate}% is outside 0–100%.`,
        value: String(r.attendanceRate),
      });
    }

    if (r.sessionsCompleted > r.sessionsPlanned) {
      invalidValuesCount++;
      invalidRowIndices.add(idx);
      issues.push({
        id: `inv-sess-${rowNum}`,
        row: rowNum,
        column: "sessionsCompleted",
        severity: "warning",
        message: `Sessions completed (${r.sessionsCompleted}) exceeds planned (${r.sessionsPlanned}).`,
        value: `${r.sessionsCompleted}/${r.sessionsPlanned}`,
      });
    }

    if (
      r.baselineReadingScore !== null &&
      (r.baselineReadingScore < 1 || r.baselineReadingScore > 5)
    ) {
      invalidValuesCount++;
      invalidRowIndices.add(idx);
      issues.push({
        id: `inv-base-${rowNum}`,
        row: rowNum,
        column: "baselineReadingScore",
        severity: "error",
        message: `Baseline reading score (${r.baselineReadingScore}) outside 1–5 scale.`,
        value: String(r.baselineReadingScore),
      });
    }

    if (
      r.followupReadingScore !== null &&
      (r.followupReadingScore < 1 || r.followupReadingScore > 5)
    ) {
      invalidValuesCount++;
      invalidRowIndices.add(idx);
      issues.push({
        id: `inv-foll-${rowNum}`,
        row: rowNum,
        column: "followupReadingScore",
        severity: "error",
        message: `Follow-up reading score (${r.followupReadingScore}) outside 1–5 scale.`,
        value: String(r.followupReadingScore),
      });
    }
  });

  // Check missing follow-up at child level (Month 6)
  const month6Records = records.filter((r) => r.monthIndex === 6);
  for (const r of month6Records) {
    if (r.followupReadingScore === null) {
      missingValuesCount++;
      issues.push({
        id: `missing-foll-${r.childId}`,
        row: records.indexOf(r) + 1,
        column: "followupReadingScore",
        severity: "info",
        message: `Missing endline follow-up reading score for ${r.childId} (${r.centre}).`,
      });
    }
  }

  const columnsToCheck: { key: keyof ProgrammeRecord; label: string }[] = [
    { key: "childId", label: "Child ID" },
    { key: "centre", label: "Centre" },
    { key: "month", label: "Month" },
    { key: "attendanceRate", label: "Attendance Rate" },
    { key: "sessionsCompleted", label: "Sessions Completed" },
    { key: "baselineReadingScore", label: "Baseline Reading" },
  ];

  const columnCoverage = columnsToCheck.map((col) => {
    const presentCount = records.filter((r) => {
      const val = r[col.key];
      return val !== null && val !== undefined && val !== "";
    }).length;
    const missingCount = records.length - presentCount;
    return {
      column: col.label,
      presentCount,
      missingCount,
      completenessPct:
        records.length > 0 ? (presentCount / records.length) * 100 : 100,
    };
  });

  const avgCompleteness =
    columnCoverage.length > 0
      ? columnCoverage.reduce((a, c) => a + c.completenessPct, 0) /
        columnCoverage.length
      : 100;

  return {
    totalRows: records.length,
    validRows: records.length - invalidRowIndices.size,
    duplicateChildMonthCount,
    missingValuesCount,
    invalidValuesCount,
    completenessScore: avgCompleteness,
    issues,
    columnCoverage,
  };
}
