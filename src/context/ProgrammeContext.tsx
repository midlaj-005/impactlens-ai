"use client";

import React, { createContext, useContext, useMemo, useState } from "react";
import {
  BRIGHTSTEPS_METADATA,
  DEFAULT_PROGRAMME_RECORDS,
} from "@/data/brightsteps-sample";
import { calculateProgrammeMetrics } from "@/lib/metrics";
import { validateProgrammeRecords } from "@/lib/data-quality";
import { generateDeterministicInsights } from "@/lib/ai-insights";
import {
  AIInsight,
  DataQualityReport,
  ProgrammeMetadata,
  ProgrammeMetrics,
  ProgrammeRecord,
} from "@/types/programme";

interface ProgrammeContextValue {
  records: ProgrammeRecord[];
  filteredRecords: ProgrammeRecord[];
  metadata: ProgrammeMetadata;
  selectedCentre: string;
  setSelectedCentre: (centre: string) => void;
  metrics: ProgrammeMetrics;
  fullMetrics: ProgrammeMetrics;
  quality: DataQualityReport;
  insights: AIInsight[];
  isCustomDataset: boolean;
  setDataset: (newRecords: ProgrammeRecord[], newMeta?: Partial<ProgrammeMetadata>) => void;
  resetToSampleData: () => void;
}

const ProgrammeContext = createContext<ProgrammeContextValue | null>(null);

export function ProgrammeProvider({ children }: { children: React.ReactNode }) {
  const [records, setRecords] = useState<ProgrammeRecord[]>(
    DEFAULT_PROGRAMME_RECORDS
  );
  const [metadata, setMetadata] =
    useState<ProgrammeMetadata>(BRIGHTSTEPS_METADATA);
  const [selectedCentre, setSelectedCentre] = useState<string>("All");
  const [isCustomDataset, setIsCustomDataset] = useState(false);

  const filteredRecords = useMemo(() => {
    if (selectedCentre === "All") return records;
    return records.filter((r) => r.centre === selectedCentre);
  }, [records, selectedCentre]);

  const fullMetrics = useMemo(
    () => calculateProgrammeMetrics(records, metadata),
    [records, metadata]
  );

  const metrics = useMemo(
    () => calculateProgrammeMetrics(filteredRecords, metadata),
    [filteredRecords, metadata]
  );

  const quality = useMemo(() => validateProgrammeRecords(records), [records]);

  const insights = useMemo(
    () => generateDeterministicInsights(fullMetrics, quality),
    [fullMetrics, quality]
  );

  const setDataset = (
    newRecords: ProgrammeRecord[],
    newMeta?: Partial<ProgrammeMetadata>
  ) => {
    setRecords(newRecords);
    if (newMeta) {
      setMetadata((prev) => ({ ...prev, ...newMeta }));
    }
    setSelectedCentre("All");
    setIsCustomDataset(true);
  };

  const resetToSampleData = () => {
    setRecords(DEFAULT_PROGRAMME_RECORDS);
    setMetadata(BRIGHTSTEPS_METADATA);
    setSelectedCentre("All");
    setIsCustomDataset(false);
  };

  return (
    <ProgrammeContext.Provider
      value={{
        records,
        filteredRecords,
        metadata,
        selectedCentre,
        setSelectedCentre,
        metrics,
        fullMetrics,
        quality,
        insights,
        isCustomDataset,
        setDataset,
        resetToSampleData,
      }}
    >
      {children}
    </ProgrammeContext.Provider>
  );
}

export function useProgramme() {
  const ctx = useContext(ProgrammeContext);
  if (!ctx) {
    throw new Error("useProgramme must be used within a ProgrammeProvider");
  }
  return ctx;
}
