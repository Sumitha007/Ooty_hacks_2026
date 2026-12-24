import { createFileRoute } from "@tanstack/react-router";
import { AlertTriangle, CheckCircle2, GitMerge } from "lucide-react";
import { useState } from "react";
import { CameraTrapViewer } from "@/components/camera-trap-viewer";
import { ConfidencePill } from "@/components/observation-badges";
import { ObservatoryShell } from "@/components/observatory-shell";
import { SpectrogramViewer } from "@/components/spectrogram-viewer";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { useObservatory } from "@/context/observatory-context";
import { computeFusedConfidence } from "@/data/wildlife-data";

export const Route = createFileRoute("/fusion")({
  head: () => ({
    meta: [{ title: "Multimodal Fusion — WildSense Observatory" }],
  }),
  component: MultimodalFusionPage,
});

function MultimodalFusionPage() {
  const { observations, audioWeight, setAudioWeight } = useObservatory();
  const multimodalObs = observations.filter((o) => o.audio && o.vision);
  const [selectedId, setSelectedId] = useState<string>(multimodalObs[0]?.id ?? "");

  const active = multimodalObs.find((o) => o.id === selectedId) ?? multimodalObs[0];
  const fusion = active ? computeFusedConfidence(active, audioWeight) : null;

  return (
    <ObservatoryShell
      title="Multimodal Fusion Engine"
      subtitle="Combine complementary bioacoustic and camera-trap evidence for reliable identification"
    >
      {/* Interactive Fusion Weight Control */}
      <Card className="mb-6">
        <CardHeader className="pb-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <GitMerge className="h-4 w-4 text-fusion" />
                Modality Fusion Weighting
              </CardTitle>
              <CardDescription>
                Adjust how strongly acoustic vs. visual evidence contributes to the fused decision
              </CardDescription>
            </div>
            <div className="flex items-center gap-3 font-mono text-xs">
              <Badge variant="outline" className="border-audio/40 bg-audio/10 text-audio">
                Audio {Math.round(audioWeight * 100)}%
              </Badge>
              <Badge variant="outline" className="border-vision/40 bg-vision/10 text-vision">
                Vision {Math.round((1 - audioWeight) * 100)}%
              </Badge>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Slider
            value={[Math.round(audioWeight * 100)]}
            min={10}
            max={90}
            step={5}
            onValueChange={([val]) => {
              if (val !== undefined) setAudioWeight(val / 100);
            }}
          />
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">
              Paired Multimodal Events ({multimodalObs.length})
            </CardTitle>
            <CardDescription>
              Events with synchronized audio and camera-trap captures
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {multimodalObs.map((obs) => {
              const live = computeFusedConfidence(obs, audioWeight);
              return (
                <button
                  key={obs.id}
                  type="button"
                  onClick={() => setSelectedId(obs.id)}
                  className={`w-full rounded-xl border p-3 text-left transition-colors ${
                    active?.id === obs.id
                      ? "border-fusion bg-fusion/10"
                      : "bg-card hover:bg-accent/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-semibold">{obs.speciesCommon}</span>
                    <ConfidencePill score={live.score} />
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-xs text-muted-foreground">
                    <span>
                      Audio {Math.round((obs.audio?.confidence ?? 0) * 100)}% · Vision{" "}
                      {Math.round((obs.vision?.confidence ?? 0) * 100)}%
                    </span>
                    <Badge variant="outline" className="text-[10px] capitalize">
                      {obs.agreementState}
                    </Badge>
                  </div>
                </button>
              );
            })}
          </CardContent>
        </Card>

        <div className="space-y-4 lg:col-span-3">
          {active && fusion ? (
            <>
              <Card>
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <CardTitle className="text-base">Fused Decision: {fusion.predicted}</CardTitle>
                      <CardDescription>
                        {active.code} · {active.stationName} · Favored modality:{" "}
                        <span className="font-semibold capitalize text-foreground">
                          {fusion.favoredModality}
                        </span>
                      </CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                      {active.agreementState === "agree" ? (
                        <Badge className="gap-1 bg-emerald-600 text-white">
                          <CheckCircle2 className="h-3 w-3" />
                          Modalities Agree
                        </Badge>
                      ) : (
                        <Badge
                          variant="outline"
                          className="gap-1 border-novelty/50 bg-novelty/10 text-novelty"
                        >
                          <AlertTriangle className="h-3 w-3" />
                          {active.agreementState === "conflict"
                            ? "Modality Conflict Resolved"
                            : "Partial Agreement"}
                        </Badge>
                      )}
                      <ConfidencePill score={fusion.score} />
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="text-xs text-muted-foreground">{active.notes}</CardContent>
              </Card>

              <div className="grid gap-4 md:grid-cols-2">
                {active.audio && <SpectrogramViewer audio={active.audio} compact />}
                {active.vision && <CameraTrapViewer vision={active.vision} compact />}
              </div>
            </>
          ) : (
            <Card>
              <CardContent className="py-10 text-center text-sm text-muted-foreground">
                No paired multimodal observations available.
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </ObservatoryShell>
  );
}
