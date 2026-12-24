import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import {
  FIELD_STATIONS,
  INITIAL_OBSERVATIONS,
  type FieldStation,
  type HabitatZone,
  type KnownSpecies,
  KNOWN_SPECIES,
  type Modality,
  type ObservationStatus,
  type WildlifeObservation,
} from "@/data/wildlife-data";

interface ObservatoryContextValue {
  observations: WildlifeObservation[];
  stations: FieldStation[];
  knownSpecies: KnownSpecies[];
  audioWeight: number;
  setAudioWeight: (weight: number) => void;
  noveltyThreshold: number;
  setNoveltyThreshold: (threshold: number) => void;
  selectedObservationId: string | null;
  setSelectedObservationId: (id: string | null) => void;
  addObservation: (obs: WildlifeObservation) => void;
  updateObservationStatus: (
    id: string,
    status: ObservationStatus,
    updates?: Partial<
      Pick<
        WildlifeObservation,
        "speciesCommon" | "speciesScientific" | "taxon" | "notes" | "reviewedBy" | "reviewedAt"
      >
    >,
  ) => void;
  stats: {
    totalObservations: number;
    multimodalCount: number;
    unknownPendingCount: number;
    novelConfirmedCount: number;
    verifiedCount: number;
    avgFusedConfidence: number;
    distinctSpeciesCount: number;
    onlineStationsCount: number;
  };
  habitatCounts: Record<HabitatZone, number>;
  modalityCounts: Record<Modality, number>;
}

const ObservatoryContext = createContext<ObservatoryContextValue | null>(null);

const OBSERVATIONS_STORAGE_KEY = "vanaverse_observations_v1";
const API_BASE = "http://127.0.0.1:8000";

export function ObservatoryProvider({ children }: { children: React.ReactNode }) {
  const [observations, setObservations] = useState<WildlifeObservation[]>(INITIAL_OBSERVATIONS);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function hydrate() {
      try {
        const res = await fetch(`${API_BASE}/api/observations`, { cache: "no-store" });
        if (res.ok) {
          const data = (await res.json()) as { observations?: WildlifeObservation[] };
          if (!cancelled && Array.isArray(data.observations) && data.observations.length > 0) {
            const dbIds = new Set(data.observations.map((o) => o.id));
            const merged = [
              ...data.observations,
              ...INITIAL_OBSERVATIONS.filter((o) => !dbIds.has(o.id)),
            ];
            setObservations(merged);
            setSelectedObservationId(merged[0]?.id ?? null);
            setHydrated(true);
            return;
          }
        }
      } catch {
        // Fallback to localStorage if backend is offline
      }

      try {
        const saved = window.localStorage.getItem(OBSERVATIONS_STORAGE_KEY);
        if (!cancelled && saved) {
          const parsed = JSON.parse(saved) as WildlifeObservation[];
          if (Array.isArray(parsed) && parsed.length > 0) {
            setObservations(parsed);
            setSelectedObservationId(parsed[0]?.id ?? null);
          }
        }
      } catch {
        // ignore storage errors
      } finally {
        if (!cancelled) setHydrated(true);
      }
    }
    hydrate();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(OBSERVATIONS_STORAGE_KEY, JSON.stringify(observations));
    } catch {
      // ignore storage quota errors (e.g. large base64 media)
    }
  }, [observations, hydrated]);
  const [audioWeight, setAudioWeight] = useState<number>(0.45);
  const [noveltyThreshold, setNoveltyThreshold] = useState<number>(0.72);
  const [selectedObservationId, setSelectedObservationId] = useState<string | null>(
    INITIAL_OBSERVATIONS[0]?.id ?? null,
  );

  const addObservation = (obs: WildlifeObservation) => {
    setObservations((prev) => [obs, ...prev]);
    setSelectedObservationId(obs.id);
    fetch(`${API_BASE}/api/observations`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(obs),
    }).catch(() => {});
  };

  const updateObservationStatus = (
    id: string,
    status: ObservationStatus,
    updates?: Partial<
      Pick<
        WildlifeObservation,
        "speciesCommon" | "speciesScientific" | "taxon" | "notes" | "reviewedBy" | "reviewedAt"
      >
    >,
  ) => {
    const patch = {
      status,
      ...updates,
      reviewedAt: updates?.reviewedAt ?? new Date().toISOString(),
      reviewedBy: updates?.reviewedBy ?? "Dr. S. Menon",
    };
    setObservations((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );
    fetch(`${API_BASE}/api/observations/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    }).catch(() => {});
  };

  const stats = useMemo(() => {
    const totalObservations = observations.length;
    const multimodalCount = observations.filter((o) => o.modality === "multimodal").length;
    const unknownPendingCount = observations.filter((o) => o.status === "unknown-pending").length;
    const novelConfirmedCount = observations.filter((o) => o.status === "novel-confirmed").length;
    const verifiedCount = observations.filter((o) => o.status === "verified").length;
    const avgFusedConfidence =
      totalObservations > 0
        ? observations.reduce((sum, o) => sum + o.fusedConfidence, 0) / totalObservations
        : 0;
    const distinctSpeciesCount = new Set(
      observations
        .filter((o) => o.taxon !== "Unknown Taxon")
        .map((o) => o.speciesScientific),
    ).size;
    const onlineStationsCount = FIELD_STATIONS.filter((s) => s.status === "online").length;

    return {
      totalObservations,
      multimodalCount,
      unknownPendingCount,
      novelConfirmedCount,
      verifiedCount,
      avgFusedConfidence,
      distinctSpeciesCount,
      onlineStationsCount,
    };
  }, [observations]);

  const habitatCounts = useMemo(() => {
    const counts: Record<HabitatZone, number> = {
      "Cloud Forest": 0,
      "River Wetland": 0,
      "Alpine Ridge": 0,
      "Lowland Canopy": 0,
      "Savanna Edge": 0,
    };
    for (const obs of observations) {
      counts[obs.habitat] = (counts[obs.habitat] ?? 0) + 1;
    }
    return counts;
  }, [observations]);

  const modalityCounts = useMemo(() => {
    const counts: Record<Modality, number> = {
      audio: 0,
      vision: 0,
      multimodal: 0,
    };
    for (const obs of observations) {
      counts[obs.modality] += 1;
    }
    return counts;
  }, [observations]);

  return (
    <ObservatoryContext.Provider
      value={{
        observations,
        stations: FIELD_STATIONS,
        knownSpecies: KNOWN_SPECIES,
        audioWeight,
        setAudioWeight,
        noveltyThreshold,
        setNoveltyThreshold,
        selectedObservationId,
        setSelectedObservationId,
        addObservation,
        updateObservationStatus,
        stats,
        habitatCounts,
        modalityCounts,
      }}
    >
      {children}
    </ObservatoryContext.Provider>
  );
}

export function useObservatory() {
  const ctx = useContext(ObservatoryContext);
  if (!ctx) {
    throw new Error("useObservatory must be used inside ObservatoryProvider");
  }
  return ctx;
}
