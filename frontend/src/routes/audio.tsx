import { createFileRoute } from "@tanstack/react-router";
import { AudioWaveform, Search, Upload } from "lucide-react";
import { useState, type ChangeEvent } from "react";
import { toast } from "sonner";
import { ConfidencePill, StatusBadge } from "@/components/observation-badges";
import { ObservatoryShell } from "@/components/observatory-shell";
import { SpectrogramViewer } from "@/components/spectrogram-viewer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useObservatory } from "@/context/observatory-context";
import { callAudioModelEndpoint, loadModelConfig } from "@/lib/model-integration";

export const Route = createFileRoute("/audio")({
  head: () => ({
    meta: [{ title: "Audio Bioacoustics — WildSense Observatory" }],
  }),
  component: AudioBioacousticsPage,
});

function AudioBioacousticsPage() {
  const { observations, addObservation, stations } = useObservatory();
  const audioObs = observations.filter((o) => o.audio);
  const [query, setQuery] = useState("");
  const [patternFilter, setPatternFilter] = useState<string>("all");
  const [selectedId, setSelectedId] = useState<string>(audioObs[0]?.id ?? "");
  const [isUploading, setIsUploading] = useState(false);

  const handleAudioUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploading(true);
    const reader = new FileReader();
    reader.onload = async () => {
      const audioDataUrl = typeof reader.result === "string" ? reader.result : undefined;
      const station = stations[0]!;
      const config = loadModelConfig();
      let topPrediction = "Unclassified Acoustic Signal (Sample)";
      let confidence = 0.42;
      let embeddingDistance = 0.78;
      let peakFreqHz = 2850;
      let snrDb = 14.5;
      let callPattern: "Whistle" | "Trill" | "Bark" | "Chorus" | "Low Pulse" | "Sweep" | "Click Train" = "Whistle";
      let notes = "Uploaded audio recording queued for acoustic feature extraction (sample placeholder).";

      if (config.useLiveModels) {
        try {
          const pred = await callAudioModelEndpoint(config.audioModelUrl, file, {
            stationId: station.id,
            habitat: station.habitat,
          });
          topPrediction = pred.topPrediction;
          confidence = pred.confidence;
          embeddingDistance = pred.embeddingDistance;
          peakFreqHz = pred.peakFreqHz;
          snrDb = pred.snrDb;
          callPattern = pred.callPattern;
          notes = pred.explanation;
        } catch (err) {
          toast.error(
            `Audio model endpoint unreachable (${err instanceof Error ? err.message : "network error"}). Showing sample placeholder.`,
          );
        }
      }

      const id = `obs-audio-${Date.now()}`;
      const code = `ECN-${Math.floor(1050 + Math.random() * 890)}`;
      const isNovel = embeddingDistance >= 0.72;

      addObservation({
        id,
        code,
        timestamp: new Date().toISOString(),
        hourOfDay: new Date().getHours(),
        stationId: station.id,
        stationName: station.name,
        habitat: station.habitat,
        coordinates: [10.42, 76.94],
        modality: "audio",
        status: isNovel ? "unknown-pending" : "auto-identified",
        speciesCommon: topPrediction,
        speciesScientific: isNovel ? "Species indet." : "Acoustic prediction",
        taxon: isNovel ? "Unknown Taxon" : "Bird",
        conservationStatus: "DD",
        fusedConfidence: confidence,
        noveltyScore: embeddingDistance,
        agreementState: "single-modal",
        notes,
        audio: {
          clipName: file.name,
          durationSec: 5.0,
          sampleRateHz: 48000,
          peakFreqHz,
          freqRangeHz: [400, 6000],
          snrDb,
          callPattern,
          topPrediction,
          confidence,
          embeddingDistance,
          harmonics: [peakFreqHz],
          audioDataUrl,
        },
      });
      setSelectedId(id);
      setIsUploading(false);
      toast.success(`Processed ${file.name} (${code})`);
    };
    reader.readAsDataURL(file);
  };

  const patterns = ["all", "Whistle", "Trill", "Bark", "Chorus", "Low Pulse", "Sweep"];

  const filtered = audioObs.filter((o) => {
    const matchesQuery =
      o.speciesCommon.toLowerCase().includes(query.toLowerCase()) ||
      o.stationName.toLowerCase().includes(query.toLowerCase()) ||
      (o.audio?.clipName.toLowerCase().includes(query.toLowerCase()) ?? false);
    const matchesPattern =
      patternFilter === "all" || o.audio?.callPattern === patternFilter;
    return matchesQuery && matchesPattern;
  });

  const active = filtered.find((o) => o.id === selectedId) ?? filtered[0] ?? audioObs[0];

  return (
    <ObservatoryShell
      title="Acoustic Analysis"
      subtitle="EcoNex · Wildlife audio upload, waveform & spectrogram analysis, and noise separation"
      actions={
        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground shadow hover:bg-primary/90">
          <Upload className="h-3.5 w-3.5" />
          <span>{isUploading ? "Processing..." : "Upload Audio"}</span>
          <input
            type="file"
            accept="audio/*"
            className="hidden"
            onChange={handleAudioUpload}
            disabled={isUploading}
          />
        </label>
      }
    >
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-sm flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search species, station, or .wav clip..."
            className="pl-9"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {patterns.map((p) => (
            <Button
              key={p}
              size="xs"
              variant={patternFilter === p ? "default" : "outline"}
              onClick={() => setPatternFilter(p)}
            >
              {p === "all" ? "All Calls" : p}
            </Button>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <AudioWaveform className="h-4 w-4 text-audio" />
              Acoustic Captures ({filtered.length})
            </CardTitle>
            <CardDescription>Click a recording to inspect its spectrogram</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {filtered.map((obs) => (
              <button
                key={obs.id}
                type="button"
                onClick={() => setSelectedId(obs.id)}
                className={`w-full rounded-xl border p-3 text-left transition-colors ${
                  active?.id === obs.id
                    ? "border-audio bg-audio/10"
                    : "bg-card hover:bg-accent/40"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm font-semibold">{obs.speciesCommon}</span>
                  {obs.audio && <ConfidencePill score={obs.audio.confidence} />}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span className="font-mono">{obs.audio?.clipName}</span>
                  <span>·</span>
                  <span>{obs.audio?.callPattern}</span>
                  <span>·</span>
                  <span className="tabular-nums">{obs.audio?.peakFreqHz} Hz</span>
                </div>
              </button>
            ))}
          </CardContent>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base">
                  {active ? active.speciesCommon : "No Audio Selected"}
                </CardTitle>
                {active && (
                  <CardDescription>
                    {active.code} · {active.stationName} · {active.habitat}
                  </CardDescription>
                )}
              </div>
              {active && <StatusBadge status={active.status} />}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {active?.audio ? (
              <>
                <SpectrogramViewer audio={active.audio} />
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="rounded-lg border bg-muted/40 p-3">
                    <div className="text-[11px] font-medium text-muted-foreground">
                      Audio Top Prediction
                    </div>
                    <div className="mt-1 text-sm font-semibold">{active.audio.topPrediction}</div>
                    <div className="mt-0.5 font-mono text-xs text-audio">
                      {(active.audio.confidence * 100).toFixed(1)}% confidence
                    </div>
                  </div>
                  <div className="rounded-lg border bg-muted/40 p-3">
                    <div className="text-[11px] font-medium text-muted-foreground">
                      Embedding Novelty Distance
                    </div>
                    <div className="mt-1 font-mono text-sm font-semibold tabular-nums">
                      {active.audio.embeddingDistance.toFixed(2)}
                    </div>
                    <div className="mt-0.5 text-xs text-muted-foreground">
                      {active.audio.embeddingDistance > 0.65
                        ? "High novelty — outside known clusters"
                        : "Within known species manifold"}
                    </div>
                  </div>
                  <div className="rounded-lg border bg-muted/40 p-3">
                    <div className="text-[11px] font-medium text-muted-foreground">
                      Secondary Candidate
                    </div>
                    <div className="mt-1 text-sm font-semibold">
                      {active.audio.secondaryPrediction?.species ?? "None"}
                    </div>
                    <div className="mt-0.5 font-mono text-xs text-muted-foreground">
                      {active.audio.secondaryPrediction
                        ? `${(active.audio.secondaryPrediction.confidence * 100).toFixed(1)}%`
                        : "—"}
                    </div>
                  </div>
                </div>
                <div className="rounded-lg border bg-card p-3 text-xs text-muted-foreground">
                  <span className="font-semibold text-foreground">Field Notes: </span>
                  {active.notes}
                </div>
                <div className="flex flex-wrap gap-2">
                  {active.audio.harmonics.map((h) => (
                    <Badge key={h} variant="secondary" className="font-mono text-xs">
                      Harmonic {h} Hz
                    </Badge>
                  ))}
                </div>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">Select an audio observation.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </ObservatoryShell>
  );
}
