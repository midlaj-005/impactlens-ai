import {
  AIInsight,
  DataQualityReport,
  ProgrammeMetrics,
} from "@/types/programme";
import { formatPercent } from "./utils";

export function generateDeterministicInsights(
  metrics: ProgrammeMetrics,
  quality: DataQualityReport
): AIInsight[] {
  const insights: AIInsight[] = [];

  // 1. Lowest attendance centre / centre-wise performance gap
  const sortedByAttendance = [...metrics.centreSummaries].sort(
    (a, b) => a.avgAttendance - b.avgAttendance
  );
  const lowestCentre = sortedByAttendance[0];
  const highestCentre = sortedByAttendance[sortedByAttendance.length - 1];

  if (lowestCentre && highestCentre && lowestCentre.centre !== highestCentre.centre) {
    const gap = highestCentre.avgAttendance - lowestCentre.avgAttendance;
    if (gap >= 8 || lowestCentre.avgAttendance < 70) {
      insights.push({
        id: "insight-low-attendance",
        title: `Low Attendance & Session Delivery Gap at ${lowestCentre.centre}`,
        category: "attendance",
        severity: lowestCentre.avgAttendance < 65 ? "high" : "medium",
        finding: `${lowestCentre.centre} recorded an average attendance of ${formatPercent(
          lowestCentre.avgAttendance
        )}, which is ${formatPercent(gap)} lower than ${highestCentre.centre} (${formatPercent(
          highestCentre.avgAttendance
        )}). Session completion at ${lowestCentre.centre} was ${formatPercent(
          lowestCentre.sessionCompletionRate
        )} (${lowestCentre.sessionsCompleted} of ${lowestCentre.sessionsPlanned} planned sessions).`,
        supportingData: [
          `${lowestCentre.centre} avg attendance: ${formatPercent(lowestCentre.avgAttendance)}`,
          `${highestCentre.centre} avg attendance: ${formatPercent(highestCentre.avgAttendance)}`,
          `Programme-wide avg attendance: ${formatPercent(metrics.overallAttendancePct)}`,
          `${lowestCentre.centre} session completion: ${lowestCentre.sessionsCompleted}/${lowestCentre.sessionsPlanned} (${formatPercent(lowestCentre.sessionCompletionRate)})`,
        ],
        whyItMatters:
          "Consistent participation in after-school reading clubs is associated with stronger literacy gains. Lower session completion also reduces total instructional hours available to enrolled children.",
        hypotheses: [
          "Hypothesis: Seasonal weather (monsoon travel disruptions) or local transport barriers may have reduced afternoon attendance.",
          "Hypothesis: Facility or scheduling disruptions (such as hall maintenance) may have contributed to missed sessions and lower student turnout.",
          "Hypothesis: Household mobility or competing after-school responsibilities could affect regular attendance.",
        ],
        recommendedNextSteps: [
          `Conduct a brief field check-in with the ${lowestCentre.centre} facilitator to review attendance registers and identify specific weeks with sharp drops.`,
          "Verify whether session cancellations were rescheduled or communicated to parents in advance.",
          "Speak with a sample of families whose children attended <50% of sessions to understand practical barriers.",
        ],
        missingInformation: [
          "Reason-for-absence codes (illness, travel, weather, work) are not captured in the monthly attendance dataset.",
          "Individual session-level dates are not included, so exact cancellation dates cannot be verified from this table alone.",
        ],
      });
    }
  }

  // 2. Missing assessment data
  const centresWithMissingFollowup = metrics.centreSummaries
    .filter((c) => c.missingFollowupCount > 0)
    .sort((a, b) => b.missingFollowupCount - a.missingFollowupCount);

  if (metrics.missingFollowupPct > 5 || centresWithMissingFollowup.length > 0) {
    const topMissing = centresWithMissingFollowup[0];
    insights.push({
      id: "insight-missing-assessments",
      title: "Incomplete Endline Reading Assessments",
      category: "data_gap",
      severity: metrics.missingFollowupPct > 15 ? "high" : "medium",
      finding: `${formatPercent(
        metrics.missingFollowupPct
      )} of enrolled children across the programme are missing follow-up reading scores.${
        topMissing
          ? ` ${topMissing.centre} accounts for the highest gap with ${topMissing.missingFollowupCount} of ${topMissing.enrolledChildren} children missing follow-up scores.`
          : ""
      }`,
      supportingData: [
        `Programme-wide missing follow-up rate: ${formatPercent(metrics.missingFollowupPct)}`,
        ...centresWithMissingFollowup.slice(0, 3).map(
          (c) =>
            `${c.centre}: ${c.missingFollowupCount} missing out of ${c.enrolledChildren} enrolled`
        ),
        `Overall dataset completeness: ${formatPercent(quality.completenessScore)}`,
      ],
      whyItMatters:
        "Missing endline scores can bias programme-level reading progress averages upward or downward if non-assessed children differ systematically from assessed peers.",
      hypotheses: [
        "Hypothesis: Children who were absent on assessment days may not have been re-tested.",
        "Hypothesis: Paper assessment forms from recent batches may still be awaiting digitisation.",
      ],
      recommendedNextSteps: [
        `Prioritise catch-up reading assessments at ${
          topMissing ? topMissing.centre : "centres with missing records"
        } before closing the reporting cycle.`,
        "Cross-check paper registers against the digital dataset to confirm whether scores exist offline.",
      ],
      missingInformation: [
        "Dates of assessment administration and whether absentees were offered a second testing window.",
      ],
    });
  }

  // 3. Reading progress & centre-wise reading gap
  const centresWithReading = metrics.centreSummaries.filter(
    (c) => c.readingGain !== null
  );
  if (centresWithReading.length > 0 && metrics.readingScoreChange !== null) {
    const sortedByGain = [...centresWithReading].sort(
      (a, b) => (b.readingGain ?? 0) - (a.readingGain ?? 0)
    );
    const bestReading = sortedByGain[0];
    const lowestReading = sortedByGain[sortedByGain.length - 1];

    insights.push({
      id: "insight-reading-progress",
      title: "Reading Level Gains & Centre-Wise Variation",
      category: "reading_progress",
      severity: "low",
      finding: `Across assessed children, average reading scores increased from ${
        metrics.avgBaselineReading?.toFixed(2) ?? "N/A"
      } at baseline to ${
        metrics.avgFollowupReading?.toFixed(2) ?? "N/A"
      } at follow-up (+${metrics.readingScoreChange.toFixed(
        2
      )} levels on a 1–5 scale). ${bestReading.centre} showed the largest average gain (+${bestReading.readingGain?.toFixed(
        2
      )}), while ${lowestReading.centre} showed the smallest (+${lowestReading.readingGain?.toFixed(
        2
      )}).`,
      supportingData: [
        `Programme baseline avg: ${metrics.avgBaselineReading?.toFixed(2) ?? "N/A"} / 5.0`,
        `Programme follow-up avg: ${metrics.avgFollowupReading?.toFixed(2) ?? "N/A"} / 5.0`,
        `${bestReading.centre} gain: +${bestReading.readingGain?.toFixed(2)}`,
        `${lowestReading.centre} gain: +${lowestReading.readingGain?.toFixed(2)}`,
      ],
      whyItMatters:
        "Understanding which centres achieve stronger literacy gains helps programme managers identify effective facilitation practices and target coaching where gains are slower.",
      hypotheses: [
        "Hypothesis: Higher attendance and session completion at top-performing centres may have provided more consistent reading practice.",
        "Hypothesis: Differences in baseline reading levels or facilitator experience across centres could influence the pace of improvement.",
      ],
      recommendedNextSteps: [
        `Facilitate peer learning between ${bestReading.centre} and ${lowestReading.centre} facilitators to compare reading activities.`,
        "Review whether children starting at level 1–2 need additional small-group phonics support.",
      ],
      missingInformation: [
        "No control/comparison group is present in this dataset, so observed gains cannot be attributed solely to the programme without external benchmarks.",
        "Facilitator-to-child ratios and instructional hours per child are not recorded.",
      ],
    });
  }

  // 4. Monthly attendance trend / unusual dip
  if (metrics.monthlyTrends.length >= 3) {
    const sortedMonths = [...metrics.monthlyTrends].sort(
      (a, b) => a.avgAttendance - b.avgAttendance
    );
    const lowestMonth = sortedMonths[0];
    const firstMonth = metrics.monthlyTrends[0];
    const lastMonth = metrics.monthlyTrends[metrics.monthlyTrends.length - 1];

    insights.push({
      id: "insight-monthly-trend",
      title: `Monthly Attendance Dip in ${lowestMonth.month}`,
      category: "trend",
      severity: lowestMonth.avgAttendance < 72 ? "medium" : "low",
      finding: `Programme-wide attendance dipped to its lowest point in ${lowestMonth.month} at ${formatPercent(
        lowestMonth.avgAttendance
      )}, compared to ${formatPercent(firstMonth.avgAttendance)} in ${
        firstMonth.month
      } and ${formatPercent(lastMonth.avgAttendance)} in ${lastMonth.month}.`,
      supportingData: metrics.monthlyTrends.map(
        (m) => `${m.month}: ${formatPercent(m.avgAttendance)} attendance (${m.sessionsCompleted}/${m.sessionsPlanned} sessions)`
      ),
      whyItMatters:
        "Identifying seasonal or mid-programme dips allows teams to plan buffer sessions and family outreach before attendance drops become chronic.",
      hypotheses: [
        "Hypothesis: School exam periods, festivals, or monsoon weather during mid-programme months may have reduced afternoon club attendance.",
      ],
      recommendedNextSteps: [
        `Compare ${lowestMonth.month} against the local school calendar and community events in Pune.`,
        "Plan lighter, engagement-focused reading activities or flexible timings during known peak-absence months.",
      ],
      missingInformation: [
        "Local school holiday and exam schedules are not linked to the dataset.",
      ],
    });
  }

  return insights;
}
