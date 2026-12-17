import {
  CentreSummary,
  MonthlyMetric,
  ProgrammeMetadata,
  ProgrammeMetrics,
  ProgrammeRecord,
} from "@/types/programme";
import { BRIGHTSTEPS_METADATA } from "@/data/brightsteps-sample";

function average(nums: number[]): number | null {
  if (nums.length === 0) return null;
  const sum = nums.reduce((acc, v) => acc + v, 0);
  return sum / nums.length;
}

export function calculateProgrammeMetrics(
  records: ProgrammeRecord[],
  metadata: ProgrammeMetadata = BRIGHTSTEPS_METADATA
): ProgrammeMetrics {
  const uniqueChildren = new Set(
    records.filter((r) => r.enrolled).map((r) => r.childId)
  );
  const totalEnrolled = uniqueChildren.size;
  const enrolmentVsTargetPct =
    metadata.targetEnrolment > 0
      ? (totalEnrolled / metadata.targetEnrolment) * 100
      : 0;

  const attendanceValues = records
    .map((r) => r.attendanceRate)
    .filter((v): v is number => v !== null && Number.isFinite(v));
  const overallAttendancePct = average(attendanceValues) ?? 0;

  // Sessions are tracked at centre-month level; to avoid multiplying by child count,
  // we take the max planned/completed per centre-month.
  const centreMonthMap = new Map<
    string,
    { planned: number; completed: number }
  >();
  for (const r of records) {
    const key = `${r.centre}__${r.monthIndex}`;
    const existing = centreMonthMap.get(key);
    if (!existing) {
      centreMonthMap.set(key, {
        planned: r.sessionsPlanned,
        completed: r.sessionsCompleted,
      });
    } else {
      centreMonthMap.set(key, {
        planned: Math.max(existing.planned, r.sessionsPlanned),
        completed: Math.max(existing.completed, r.sessionsCompleted),
      });
    }
  }

  let totalSessionsPlanned = 0;
  let totalSessionsCompleted = 0;
  for (const val of centreMonthMap.values()) {
    totalSessionsPlanned += val.planned;
    totalSessionsCompleted += val.completed;
  }
  const sessionCompletionPct =
    totalSessionsPlanned > 0
      ? (totalSessionsCompleted / totalSessionsPlanned) * 100
      : 0;

  // Child-level baseline & follow-up reading scores
  const childBaseline = new Map<string, number>();
  const childFollowup = new Map<string, number>();
  for (const r of records) {
    if (
      r.baselineReadingScore !== null &&
      Number.isFinite(r.baselineReadingScore) &&
      !childBaseline.has(r.childId)
    ) {
      childBaseline.set(r.childId, r.baselineReadingScore);
    }
    if (
      r.followupReadingScore !== null &&
      Number.isFinite(r.followupReadingScore)
    ) {
      childFollowup.set(r.childId, r.followupReadingScore);
    }
  }

  const avgBaselineReading = average(Array.from(childBaseline.values()));
  const avgFollowupReading = average(Array.from(childFollowup.values()));
  const readingScoreChange =
    avgBaselineReading !== null && avgFollowupReading !== null
      ? avgFollowupReading - avgBaselineReading
      : null;

  const missingFollowupCountTotal = totalEnrolled - childFollowup.size;
  const missingFollowupPct =
    totalEnrolled > 0 ? (missingFollowupCountTotal / totalEnrolled) * 100 : 0;

  const missingAttendanceCountTotal = records.filter(
    (r) => r.attendanceRate === null
  ).length;
  const missingAttendancePct =
    records.length > 0
      ? (missingAttendanceCountTotal / records.length) * 100
      : 0;

  // Centre summaries
  const centres = Array.from(new Set(records.map((r) => r.centre)));
  const centreSummaries: CentreSummary[] = centres.map((centre) => {
    const cRecords = records.filter((r) => r.centre === centre);
    const cChildren = new Set(
      cRecords.filter((r) => r.enrolled).map((r) => r.childId)
    );
    const cAttendance = cRecords
      .map((r) => r.attendanceRate)
      .filter((v): v is number => v !== null && Number.isFinite(v));

    const cMonthMap = new Map<number, { planned: number; completed: number }>();
    for (const r of cRecords) {
      const ex = cMonthMap.get(r.monthIndex);
      if (!ex) {
        cMonthMap.set(r.monthIndex, {
          planned: r.sessionsPlanned,
          completed: r.sessionsCompleted,
        });
      } else {
        cMonthMap.set(r.monthIndex, {
          planned: Math.max(ex.planned, r.sessionsPlanned),
          completed: Math.max(ex.completed, r.sessionsCompleted),
        });
      }
    }
    let cPlanned = 0;
    let cCompleted = 0;
    for (const v of cMonthMap.values()) {
      cPlanned += v.planned;
      cCompleted += v.completed;
    }

    const cBaselineVals: number[] = [];
    const cFollowupVals: number[] = [];
    for (const cid of cChildren) {
      const b = childBaseline.get(cid);
      if (b !== undefined) cBaselineVals.push(b);
      const f = childFollowup.get(cid);
      if (f !== undefined) cFollowupVals.push(f);
    }

    const avgB = average(cBaselineVals);
    const avgF = average(cFollowupVals);

    const observations = Array.from(
      new Set(
        cRecords
          .map((r) => r.fieldObservation)
          .filter((o): o is string => Boolean(o && o.trim()))
      )
    );

    return {
      centre,
      enrolledChildren: cChildren.size,
      targetShare:
        totalEnrolled > 0 ? (cChildren.size / totalEnrolled) * 100 : 0,
      avgAttendance: average(cAttendance) ?? 0,
      sessionsPlanned: cPlanned,
      sessionsCompleted: cCompleted,
      sessionCompletionRate: cPlanned > 0 ? (cCompleted / cPlanned) * 100 : 0,
      avgBaselineReading: avgB,
      avgFollowupReading: avgF,
      readingGain: avgB !== null && avgF !== null ? avgF - avgB : null,
      missingFollowupCount: cChildren.size - cFollowupVals.length,
      missingAttendanceCount: cRecords.filter((r) => r.attendanceRate === null)
        .length,
      observations,
    };
  });

  // Monthly trends
  const monthIndices = Array.from(
    new Set(records.map((r) => r.monthIndex))
  ).sort((a, b) => a - b);

  const monthlyTrends: MonthlyMetric[] = monthIndices.map((mIdx) => {
    const mRecords = records.filter((r) => r.monthIndex === mIdx);
    const monthLabel = mRecords[0]?.month ?? `Month ${mIdx}`;
    const mChildren = new Set(
      mRecords.filter((r) => r.enrolled).map((r) => r.childId)
    );
    const mAttendance = mRecords
      .map((r) => r.attendanceRate)
      .filter((v): v is number => v !== null && Number.isFinite(v));

    const mCentreMap = new Map<string, { planned: number; completed: number }>();
    for (const r of mRecords) {
      const ex = mCentreMap.get(r.centre);
      if (!ex) {
        mCentreMap.set(r.centre, {
          planned: r.sessionsPlanned,
          completed: r.sessionsCompleted,
        });
      } else {
        mCentreMap.set(r.centre, {
          planned: Math.max(ex.planned, r.sessionsPlanned),
          completed: Math.max(ex.completed, r.sessionsCompleted),
        });
      }
    }
    let mPlanned = 0;
    let mCompleted = 0;
    for (const v of mCentreMap.values()) {
      mPlanned += v.planned;
      mCompleted += v.completed;
    }

    const readingScores = mRecords
      .map((r) => r.followupReadingScore ?? r.baselineReadingScore)
      .filter((v): v is number => v !== null && Number.isFinite(v));

    return {
      month: monthLabel,
      monthIndex: mIdx,
      enrolledChildren: mChildren.size,
      avgAttendance: average(mAttendance) ?? 0,
      sessionsPlanned: mPlanned,
      sessionsCompleted: mCompleted,
      sessionCompletionRate: mPlanned > 0 ? (mCompleted / mPlanned) * 100 : 0,
      avgReadingScore: average(readingScores),
    };
  });

  // Overall data completeness across key fields
  const totalCells = records.length * 4; // attendance, planned, completed, baseline
  let presentCells = 0;
  for (const r of records) {
    if (r.attendanceRate !== null) presentCells++;
    if (Number.isFinite(r.sessionsPlanned)) presentCells++;
    if (Number.isFinite(r.sessionsCompleted)) presentCells++;
    if (r.baselineReadingScore !== null) presentCells++;
  }
  const dataCompletenessPct =
    totalCells > 0 ? (presentCells / totalCells) * 100 : 100;

  return {
    metadata: {
      ...metadata,
      centres,
    },
    totalEnrolled,
    enrolmentVsTargetPct,
    overallAttendancePct,
    totalSessionsPlanned,
    totalSessionsCompleted,
    sessionCompletionPct,
    avgBaselineReading,
    avgFollowupReading,
    readingScoreChange,
    missingFollowupPct,
    missingAttendancePct,
    centreSummaries,
    monthlyTrends,
    dataCompletenessPct,
  };
}
