import { createFileRoute } from "@tanstack/react-router";
import { Camera, Upload } from "lucide-react";
import { useState, type ChangeEvent } from "react";
import { toast } from "sonner";
import { CameraTrapViewer } from "@/components/camera-trap-viewer";
import { ConfidencePill, StatusBadge } from "@/components/observation-badges";
import { ObservatoryShell } from "@/components/observatory-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useObservatory } from "@/context/observatory-context";
import { loadModelConfig } from "@/lib/model-integration";

export const Route = createFileRoute("/vision")({
  head: () => ({
    meta: [{ title: "Camera-Trap Vision — WildSense Observatory" }],
  }),
  component: CameraTrapVisionPage,
});

function CameraTrapVisionPage() {
  const { observations, addObservation, stations } = useObservatory();
  const visionObs = observations.filter((o) => o.vision);
  const [lightingFilter, setLightingFilter] = useState<string>("all");
  const [selectedId, setSelectedId] = useState<string>(visionObs[0]?.id ?? "");
  const [isUploading, setIsUploading] = useState(false);

  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setIsUploading(true);
    const reader = new FileReader();
    reader.onload = async () => {
      const imageDataUrl = typeof reader.result === "string" ? reader.result : undefined;
      const station = stations[0]!;
      const config = loadModelConfig();
      const apiUrl =
        config.visionModelUrl && !config.visionModelUrl.includes("/predict/vision")
          ? config.visionModelUrl
          : "http://127.0.0.1:8000/api/visual/analyze";

      let topPrediction = "Unclassified Visual Subject";
      let rawTaxonomy = "";
      let confidence = 0.0;
      let status: "auto-identified" | "unknown-pending" = "unknown-pending";
      let boundingBoxes: Array<{
        label: string;
        confidence: number;
        x: number;
        y: number;
        w: number;
        h: number;
      }> = [];
      let notes = "Uploaded camera-trap image analyzed via VanaVerse Vision API.";

      try {
        const form = new FormData();
        form.append("file", file);
        form.append("confidence_threshold", "0.5");
        const res = await fetch(apiUrl, { method: "POST", body: form, cache: "no-store" });
        if (!res.ok) {
          const errText = await res.text();
          throw new Error(`HTTP ${res.status}: ${errText}`);
        }
        const pred = (await res.json()) as {
          topPrediction: string;
          rawTaxonomy?: string;
          confidence: number;
          status: "recognized_species" | "uncertain_classification" | "no_animal_detected";
          detectionsCount: number;
          boundingBoxes: typeof boundingBoxes;
        };
        topPrediction = pred.topPrediction;
        rawTaxonomy = pred.rawTaxonomy ?? "";
        confidence = pred.confidence;
        boundingBoxes = pred.boundingBoxes ?? [];
        status = pred.status === "recognized_species" ? "auto-identified" : "unknown-pending";
        notes = `SpeciesNet + MegaDetector (${pred.status.replaceAll("_", " ")}) · ${pred.detectionsCount} detection(s)`;
      } catch (err) {
        setIsUploading(false);
        toast.error(
          `Visual analysis failed: ${err instanceof Error ? err.message : "Backend unreachable"}`,
        );
        return;
      }

      const id = `obs-vision-${Date.now()}`;
      const code = `ECN-${Math.floor(1050 + Math.random() * 890)}`;
      const isUncertain = status === "unknown-pending";

      addObservation({
        id,
        code,
        timestamp: new Date().toISOString(),
        hourOfDay: new Date().getHours(),
        stationId: station.id,
        stationName: station.name,
        habitat: station.habitat,
        coordinates: [10.42, 76.94],
        modality: "vision",
        status,
        speciesCommon: topPrediction,
        speciesScientific: rawTaxonomy || (isUncertain ? "Species indet." : "Visual prediction"),
        taxon: isUncertain ? "Unknown Taxon" : "Mammal",
        conservationStatus: "DD",
        fusedConfidence: confidence,
        noveltyScore: isUncertain ? 1 - confidence : 0.1,
        agreementState: "single-modal",
        notes,
        vision: {
          imageName: file.name,
          cameraModel: "Uploaded Camera-Trap",
          lighting: "Daylight",
          resolution: "1920x1080",
          temperatureC: 20.0,
          topPrediction,
          confidence,
          embeddingDistance: isUncertain ? 1 - confidence : 0.1,
          scenePreset: "unknown-silhouette",
          boundingBoxes,
          imageDataUrl,
        },
      });
      setLightingFilter("all");
      setSelectedId(id);
      setIsUploading(false);
      toast.success(`Processed ${file.name} (${code})`);
    };
    reader.readAsDataURL(file);
  };

  const lightingModes = ["all", "Daylight", "Dusk", "Infrared Night", "Overcast Mist"];

  const filtered = visionObs.filter(
    (o) => lightingFilter === "all" || o.vision?.lighting === lightingFilter,
  );
  const active = filtered.find((o) => o.id === selectedId) ?? filtered[0] ?? visionObs[0];

  return (
    <ObservatoryShell
      title="Visual Analysis"
      subtitle="VanaVerse · Camera-trap image upload, species detection & low-quality/occlusion handling"
      actions={
        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground shadow hover:bg-primary/90">
          <Upload className="h-3.5 w-3.5" />
          <span>{isUploading ? "Processing..." : "Upload Image"}</span>
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleImageUpload}
            disabled={isUploading}
          />
        </label>
      }
    >
      <div className="mb-5 flex flex-wrap gap-1.5">
        {lightingModes.map((mode) => (
          <Button
            key={mode}
            size="xs"
            variant={lightingFilter === mode ? "default" : "outline"}
            onClick={() => setLightingFilter(mode)}
          >
            {mode === "all" ? "All Lighting" : mode}
          </Button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Camera className="h-4 w-4 text-vision" />
              Camera-Trap Frames ({filtered.length})
            </CardTitle>
            <CardDescription>Select a frame to inspect bounding boxes</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {filtered.map((obs) => (
              <button
                key={obs.id}
                type="button"
                onClick={() => setSelectedId(obs.id)}
                className={`w-full rounded-xl border p-3 text-left transition-colors ${
                  active?.id === obs.id
                    ? "border-vision bg-vision/10"
                    : "bg-card hover:bg-accent/40"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm font-semibold">{obs.speciesCommon}</span>
                  {obs.vision && <ConfidencePill score={obs.vision.confidence} />}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span className="font-mono">{obs.vision?.imageName}</span>
                  <span>·</span>
                  <span>{obs.vision?.lighting}</span>
                  <span>·</span>
                  <span>{obs.stationName}</span>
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
                  {active ? active.speciesCommon : "No Frame Selected"}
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
            {active?.vision ? (
              <>
                <CameraTrapViewer vision={active.vision} />
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="rounded-lg border bg-muted/40 p-3">
                    <div className="text-[11px] font-medium text-muted-foreground">
                      Vision Top Prediction
                    </div>
                    <div className="mt-1 text-sm font-semibold">{active.vision.topPrediction}</div>
                    <div className="mt-0.5 font-mono text-xs text-vision">
                      {(active.vision.confidence * 100).toFixed(1)}% confidence
                    </div>
                  </div>
                  <div className="rounded-lg border bg-muted/40 p-3">
                    <div className="text-[11px] font-medium text-muted-foreground">
                      Detected Subjects
                    </div>
                    <div className="mt-1 font-mono text-sm font-semibold tabular-nums">
                      {active.vision.boundingBoxes.length}
                    </div>
                    <div className="mt-0.5 text-xs text-muted-foreground">
                      Ambient {active.vision.temperatureC.toFixed(1)}°C
                    </div>
                  </div>
                  <div className="rounded-lg border bg-muted/40 p-3">
                    <div className="text-[11px] font-medium text-muted-foreground">
                      Embedding Novelty
                    </div>
                    <div className="mt-1 font-mono text-sm font-semibold tabular-nums">
                      {active.vision.embeddingDistance.toFixed(2)}
                    </div>
                    <div className="mt-0.5 text-xs text-muted-foreground">
                      {active.vision.embeddingDistance > 0.65
                        ? "Out-of-distribution morphology"
                        : "Matches known visual class"}
                    </div>
                  </div>
                </div>
                <div className="rounded-lg border bg-card p-3 text-xs text-muted-foreground">
                  <span className="font-semibold text-foreground">Observation Notes: </span>
                  {active.notes}
                </div>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">Select a camera-trap frame.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </ObservatoryShell>
  );
}
