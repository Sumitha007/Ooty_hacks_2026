import { createFileRoute, Link } from "@tanstack/react-router";
import {
  AudioWaveform,
  Camera,
  CheckCircle2,
  GitMerge,
  Sparkles,
  Trees,
  Upload,
} from "lucide-react";
import { useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CameraTrapViewer } from "@/components/camera-trap-viewer";
import { ConfidencePill, ModalityBadge, StatusBadge } from "@/components/observation-badges";
import { ObservatoryShell } from "@/components/observatory-shell";
import { SpectrogramViewer } from "@/components/spectrogram-viewer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useObservatory } from "@/context/observatory-context";
import { DAILY_DETECTION_TREND, HABITAT_ZONES } from "@/data/wildlife-data";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [{ title: "Overview — WildSense Observatory" }],
  }),
  component: OverviewPage,
});

function OverviewPage() {
  const { observations, stats, habitatCounts, selectedObservationId, setSelectedObservationId } =
    useObservatory();
  const [modalityFilter, setModalityFilter] = useState<"all" | "multimodal" | "audio" | "vision">(
    "all",
  );

  const filtered = observations.filter((o) =>
    modalityFilter === "all" ? true : o.modality === modalityFilter,
  );
  const activeObs =
    observations.find((o) => o.id === selectedObservationId) ?? filtered[0] ?? observations[0];

  const habitatChartData = HABITAT_ZONES.map((zone) => ({
    zone: zone.replace(" ", "\n"),
    shortZone: zone.split(" ")[0],
    count: habitatCounts[zone] ?? 0,
  }));

  return (
    <ObservatoryShell
      title="Biodiversity Observatory"
      subtitle="Multimodal wildlife monitoring · Bioacoustics, camera-trap vision & novel species discovery"
      actions={
        <div className="flex items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <Link to="/discovery">
              <Sparkles className="h-3.5 w-3.5 text-novelty" />
              <span className="hidden sm:inline">Unknown Queue</span>
              <Badge variant="secondary" className="ml-1 bg-novelty/15 text-novelty">
                {stats.unknownPendingCount}
              </Badge>
            </Link>
          </Button>
          <Button asChild size="sm">
            <Link to="/ingest">
              <Upload className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Ingest Observation</span>
            </Link>
          </Button>
        </div>
      }
    >
      {/* KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Total Observations
            </CardTitle>
            <Trees className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold tabular-nums">{stats.totalObservations}</div>
            <p className="mt-1 text-xs text-muted-foreground">
              {stats.distinctSpeciesCount} distinct known species
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Multimodal Fusion
            </CardTitle>
            <GitMerge className="h-4 w-4 text-fusion" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold tabular-nums">{stats.multimodalCount}</div>
            <p className="mt-1 text-xs text-muted-foreground">
              Avg fused confidence {(stats.avgFusedConfidence * 100).toFixed(1)}%
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Unknown / Novel Queue
            </CardTitle>
            <Sparkles className="h-4 w-4 text-novelty" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold tabular-nums text-novelty">
              {stats.unknownPendingCount}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              +{stats.novelConfirmedCount} confirmed novel candidate
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Verified Records
            </CardTitle>
            <CheckCircle2 className="h-4 w-4 text-vision" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold tabular-nums">{stats.verifiedCount}</div>
            <p className="mt-1 text-xs text-muted-foreground">
              {stats.onlineStationsCount} active field stations
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">14-Day Detection Stream</CardTitle>
            <CardDescription>
              Daily detections across audio, camera-trap vision, and fused multimodal events
            </CardDescription>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={DAILY_DETECTION_TREND}>
                <defs>
                  <linearGradient id="gradMultimodal" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--chart-4)" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="var(--chart-4)" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="gradAudio" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--chart-2)" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="var(--chart-2)" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" />
                <YAxis tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--card)",
                    borderColor: "var(--border)",
                    borderRadius: "8px",
                    fontSize: "12px",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="multimodal"
                  name="Multimodal Fused"
                  stroke="var(--chart-4)"
                  fill="url(#gradMultimodal)"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="audio"
                  name="Audio Only"
                  stroke="var(--chart-2)"
                  fill="url(#gradAudio)"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="vision"
                  name="Vision Only"
                  stroke="var(--chart-1)"
                  fill="transparent"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Habitat Distribution</CardTitle>
            <CardDescription>Observations by monitored ecological zone</CardDescription>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={habitatChartData} layout="vertical" margin={{ left: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" />
                <YAxis
                  type="category"
                  dataKey="shortZone"
                  width={68}
                  tick={{ fontSize: 11 }}
                  stroke="var(--muted-foreground)"
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--card)",
                    borderColor: "var(--border)",
                    borderRadius: "8px",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="count" name="Observations" fill="var(--chart-1)" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Live Observation Feed + Quick Inspector */}
      <div className="mt-6 grid gap-6 xl:grid-cols-5">
        <Card className="xl:col-span-3">
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-base">Recent Wildlife Observations</CardTitle>
              <CardDescription>
                Select any observation to inspect its audio spectrogram and camera-trap frame
              </CardDescription>
            </div>
            <div className="flex flex-wrap gap-1">
              {(["all", "multimodal", "audio", "vision"] as const).map((m) => (
                <Button
                  key={m}
                  size="xs"
                  variant={modalityFilter === m ? "default" : "outline"}
                  onClick={() => setModalityFilter(m)}
                  className="capitalize"
                >
                  {m}
                </Button>
              ))}
            </div>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {filtered.slice(0, 7).map((obs) => {
              const isSelected = activeObs?.id === obs.id;
              return (
                <button
                  key={obs.id}
                  type="button"
                  onClick={() => setSelectedObservationId(obs.id)}
                  className={`flex w-full flex-col gap-2 rounded-xl border p-3 text-left transition-colors sm:flex-row sm:items-center sm:justify-between ${
                    isSelected
                      ? "border-primary bg-accent/60"
                      : "bg-card hover:bg-accent/35"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs text-muted-foreground">{obs.code}</span>
                      <span className="truncate text-sm font-semibold">{obs.speciesCommon}</span>
                      <StatusBadge status={obs.status} />
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span className="italic">{obs.speciesScientific}</span>
                      <span>·</span>
                      <span>{obs.stationName}</span>
                      <span>·</span>
                      <span>{obs.habitat}</span>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <ModalityBadge modality={obs.modality} />
                    <ConfidencePill score={obs.fusedConfidence} />
                  </div>
                </button>
              );
            })}
          </CardContent>
        </Card>

        <Card className="xl:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">
                {activeObs ? activeObs.speciesCommon : "Observation Inspector"}
              </CardTitle>
              {activeObs && <ConfidencePill score={activeObs.fusedConfidence} />}
            </div>
            {activeObs && (
              <CardDescription>
                {activeObs.code} · {activeObs.stationName} ({activeObs.habitat})
              </CardDescription>
            )}
          </CardHeader>
          <CardContent className="space-y-4">
            {activeObs ? (
              <>
                <p className="text-xs leading-relaxed text-muted-foreground">{activeObs.notes}</p>
                {activeObs.vision && <CameraTrapViewer vision={activeObs.vision} compact />}
                {activeObs.audio && <SpectrogramViewer audio={activeObs.audio} compact />}
                <div className="flex flex-wrap gap-2 pt-1">
                  <Button asChild variant="outline" size="xs">
                    <Link to="/fusion">
                      <GitMerge className="h-3 w-3" />
                      Open in Fusion Engine
                    </Link>
                  </Button>
                  {activeObs.audio && (
                    <Button asChild variant="outline" size="xs">
                      <Link to="/audio">
                        <AudioWaveform className="h-3 w-3" />
                        Audio Workbench
                      </Link>
                    </Button>
                  )}
                  {activeObs.vision && (
                    <Button asChild variant="outline" size="xs">
                      <Link to="/vision">
                        <Camera className="h-3 w-3" />
                        Vision Gallery
                      </Link>
                    </Button>
                  )}
                </div>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">No observation selected.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </ObservatoryShell>
  );
}
