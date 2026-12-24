import { createFileRoute } from "@tanstack/react-router";
import { CheckCircle2, Flag, Sparkles } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { CameraTrapViewer } from "@/components/camera-trap-viewer";
import { StatusBadge } from "@/components/observation-badges";
import { ObservatoryShell } from "@/components/observatory-shell";
import { SpectrogramViewer } from "@/components/spectrogram-viewer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { useObservatory } from "@/context/observatory-context";

export const Route = createFileRoute("/discovery")({
  head: () => ({
    meta: [{ title: "Unknown Species Discovery — WildSense Observatory" }],
  }),
  component: UnknownDiscoveryPage,
});

function UnknownDiscoveryPage() {
  const {
    observations,
    knownSpecies,
    noveltyThreshold,
    setNoveltyThreshold,
    updateObservationStatus,
  } = useObservatory();

  const candidates = observations.filter(
    (o) =>
      o.noveltyScore >= noveltyThreshold ||
      o.status === "unknown-pending" ||
      o.status === "novel-confirmed",
  );

  const [selectedId, setSelectedId] = useState<string>(candidates[0]?.id ?? "");
  const [assignSpecies, setAssignSpecies] = useState<string>(knownSpecies[0]?.common ?? "");

  const active = candidates.find((o) => o.id === selectedId) ?? candidates[0];

  const handleConfirmNovel = () => {
    if (!active) return;
    updateObservationStatus(active.id, "novel-confirmed", {
      notes: `${active.notes} [Escalated as confirmed novel candidate]`,
    });
    toast.success(`Confirmed ${active.code} as a novel species candidate`);
  };

  const handleAssignKnown = () => {
    if (!active) return;
    const match = knownSpecies.find((s) => s.common === assignSpecies);
    if (!match) return;
    updateObservationStatus(active.id, "verified", {
      speciesCommon: match.common,
      speciesScientific: match.scientific,
      taxon: match.taxon,
      notes: `${active.notes} [Re-assigned to ${match.common} by researcher]`,
    });
    toast.success(`Re-assigned ${active.code} to ${match.common}`);
  };

  const handleFieldReview = () => {
    if (!active) return;
    updateObservationStatus(active.id, "field-review");
    toast.info(`Flagged ${active.code} for field verification`);
  };

  return (
    <ObservatoryShell
      title="Unknown Species Discovery"
      subtitle="Out-of-distribution detection, acoustic/visual clustering & researcher verification"
    >
      <Card className="mb-6">
        <CardHeader className="pb-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <Sparkles className="h-4 w-4 text-novelty" />
                Novelty Detection Threshold
              </CardTitle>
              <CardDescription>
                Observations with embedding distance above this threshold are queued for review
              </CardDescription>
            </div>
            <Badge
              variant="outline"
              className="w-fit border-novelty/40 bg-novelty/10 font-mono text-xs text-novelty"
            >
              Threshold: {noveltyThreshold.toFixed(2)}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <Slider
            value={[Math.round(noveltyThreshold * 100)]}
            min={35}
            max={95}
            step={1}
            onValueChange={([v]) => {
              if (v !== undefined) setNoveltyThreshold(v / 100);
            }}
          />
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Novelty Queue ({candidates.length})</CardTitle>
            <CardDescription>Unfamiliar vocalizations & visual anomalies</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {candidates.map((obs) => (
              <button
                key={obs.id}
                type="button"
                onClick={() => setSelectedId(obs.id)}
                className={`w-full rounded-xl border p-3 text-left transition-colors ${
                  active?.id === obs.id
                    ? "border-novelty bg-novelty/10"
                    : "bg-card hover:bg-accent/40"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm font-semibold">{obs.speciesCommon}</span>
                  <Badge
                    variant="outline"
                    className="border-novelty/40 bg-novelty/15 font-mono text-xs text-novelty tabular-nums"
                  >
                    Novelty {(obs.noveltyScore * 100).toFixed(0)}%
                  </Badge>
                </div>
                <div className="mt-1.5 flex items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span>
                    {obs.clusterId ? `Cluster ${obs.clusterId}` : "Unclustered"} · {obs.habitat}
                  </span>
                  <StatusBadge status={obs.status} />
                </div>
              </button>
            ))}
            {candidates.length === 0 && (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No observations exceed the current novelty threshold.
              </p>
            )}
          </CardContent>
        </Card>

        <div className="space-y-4 lg:col-span-3">
          {active ? (
            <>
              <Card>
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <CardTitle className="text-base">{active.speciesCommon}</CardTitle>
                      <CardDescription>
                        {active.code} · {active.stationName} · Embedding novelty{" "}
                        <span className="font-mono font-semibold text-novelty">
                          {active.noveltyScore.toFixed(2)}
                        </span>
                      </CardDescription>
                    </div>
                    <StatusBadge status={active.status} />
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-xs leading-relaxed text-muted-foreground">{active.notes}</p>

                  <div className="flex flex-wrap items-center gap-2 border-t pt-3">
                    <Button size="sm" onClick={handleConfirmNovel}>
                      <Sparkles className="h-3.5 w-3.5" />
                      Confirm Novel Candidate
                    </Button>
                    <Button size="sm" variant="outline" onClick={handleFieldReview}>
                      <Flag className="h-3.5 w-3.5" />
                      Flag for Field Review
                    </Button>
                  </div>

                  <div className="flex flex-col gap-2 rounded-lg border bg-muted/40 p-3 sm:flex-row sm:items-center">
                    <span className="text-xs font-medium">Or assign to known species:</span>
                    <div className="flex flex-1 items-center gap-2">
                      <Select value={assignSpecies} onValueChange={setAssignSpecies}>
                        <SelectTrigger className="h-8 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {knownSpecies.map((s) => (
                            <SelectItem key={s.scientific} value={s.common}>
                              {s.common} ({s.scientific})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Button size="sm" variant="secondary" onClick={handleAssignKnown}>
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Assign
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <div className="grid gap-4 md:grid-cols-2">
                {active.audio && <SpectrogramViewer audio={active.audio} compact />}
                {active.vision && <CameraTrapViewer vision={active.vision} compact />}
              </div>
            </>
          ) : (
            <Card>
              <CardContent className="py-10 text-center text-sm text-muted-foreground">
                Select a candidate from the novelty queue.
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </ObservatoryShell>
  );
}
