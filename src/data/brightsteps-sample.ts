import { ProgrammeMetadata, ProgrammeRecord } from "@/types/programme";

export const BRIGHTSTEPS_METADATA: ProgrammeMetadata = {
  organisation: "BrightSteps Foundation",
  programme: "After-School Reading Clubs",
  location: "Pune, Maharashtra",
  duration: "6 Months (Jul – Dec)",
  targetEnrolment: 200,
  centres: ["Shivajinagar", "Kothrud", "Hadapsar", "Yerwada"],
};

const MONTHS = [
  "Month 1 (Jul)",
  "Month 2 (Aug)",
  "Month 3 (Sep)",
  "Month 4 (Oct)",
  "Month 5 (Nov)",
  "Month 6 (Dec)",
];

// Deterministic PRNG (Mulberry32) so sample data is 100% reproducible
function createRng(seed: number) {
  let a = seed;
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface CentreProfile {
  name: string;
  prefix: string;
  childCount: number;
  baseAttendance: number;
  attendanceTrend: number[]; // per month offset
  sessionCompletionRate: number;
  baselineMean: number;
  gainMean: number;
  missingFollowupRate: number;
  observations: Record<number, string>;
}

const CENTRE_PROFILES: CentreProfile[] = [
  {
    name: "Shivajinagar",
    prefix: "SHV",
    childCount: 52,
    baseAttendance: 86,
    attendanceTrend: [2, 1, 0, -1, 1, 2],
    sessionCompletionRate: 0.94,
    baselineMean: 2.2,
    gainMean: 1.7,
    missingFollowupRate: 0.02,
    observations: {
      2: "Strong parent engagement during monthly reading showcase.",
      5: "Peer-reading pairs improved fluency in older cohort.",
    },
  },
  {
    name: "Kothrud",
    prefix: "KTH",
    childCount: 48,
    baseAttendance: 82,
    attendanceTrend: [1, 2, 0, -2, 0, 1],
    sessionCompletionRate: 0.9,
    baselineMean: 2.3,
    gainMean: 1.4,
    missingFollowupRate: 0.04,
    observations: {
      3: "Consistent facilitator attendance; library corner well utilised.",
      6: "Endline assessments completed on schedule.",
    },
  },
  {
    name: "Hadapsar",
    prefix: "HDP",
    childCount: 44,
    baseAttendance: 66,
    attendanceTrend: [4, 0, -4, -10, -12, -6],
    sessionCompletionRate: 0.72,
    baselineMean: 1.9,
    gainMean: 0.7,
    missingFollowupRate: 0.09,
    observations: {
      3: "Heavy rain disrupted afternoon travel for several families.",
      4: "Two sessions cancelled due to community hall maintenance.",
      5: "Facilitator noted irregular attendance among migrant-worker households.",
    },
  },
  {
    name: "Yerwada",
    prefix: "YRW",
    childCount: 40,
    baseAttendance: 75,
    attendanceTrend: [1, 0, -2, -3, -1, 0],
    sessionCompletionRate: 0.85,
    baselineMean: 2.0,
    gainMean: 1.1,
    missingFollowupRate: 0.25,
    observations: {
      4: "New volunteer joined; assessment forms pending digitisation.",
      6: "Follow-up reading tests incomplete for afternoon batch.",
    },
  },
];

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

export function generateBrightStepsDataset(): ProgrammeRecord[] {
  const rng = createRng(202607);
  const records: ProgrammeRecord[] = [];

  for (const profile of CENTRE_PROFILES) {
    for (let c = 1; c <= profile.childCount; c++) {
      const childId = `BS-${profile.prefix}-${String(c).padStart(3, "0")}`;
      const baseline = clamp(
        round1(profile.baselineMean + (rng() - 0.5) * 1.4),
        1,
        4.5
      );
      const isMissingFollowup = rng() < profile.missingFollowupRate;
      const followup = isMissingFollowup
        ? null
        : clamp(
            round1(baseline + profile.gainMean + (rng() - 0.5) * 0.8),
            1,
            5
          );

      for (let m = 0; m < MONTHS.length; m++) {
        const monthIndex = m + 1;
        const sessionsPlanned = 12;
        const completedFloat =
          sessionsPlanned * profile.sessionCompletionRate + (rng() - 0.5) * 1.5;
        const sessionsCompleted = clamp(Math.round(completedFloat), 6, sessionsPlanned);

        const rawAttendance =
          profile.baseAttendance +
          profile.attendanceTrend[m] +
          (rng() - 0.5) * 16;
        const attendanceRate = clamp(Math.round(rawAttendance), 25, 100);

        records.push({
          childId,
          centre: profile.name,
          month: MONTHS[m],
          monthIndex,
          enrolled: true,
          attendanceRate,
          sessionsPlanned,
          sessionsCompleted,
          baselineReadingScore: baseline,
          followupReadingScore: monthIndex === 6 ? followup : null,
          fieldObservation:
            c === 1 && profile.observations[monthIndex]
              ? profile.observations[monthIndex]
              : undefined,
        });
      }
    }
  }

  return records;
}

export const DEFAULT_PROGRAMME_RECORDS: ProgrammeRecord[] =
  generateBrightStepsDataset();
