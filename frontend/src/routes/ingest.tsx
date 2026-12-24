import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { AudioWaveform, Camera, GitMerge, Server, Sparkles, Upload } from "lucide-react";
import { useState, type ChangeEvent } from "react";
import { toast } from "sonner";
import { ObservatoryShell } from "@/components/observatory-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useObservatory } from "@/context/observatory-context";
import {
  KNOWN_SPECIES,
  type Modality,
  type WildlifeObservation,
} from "@/data/wildlife-data";
import {
  callAudioModelEndpoint,
  callVisionModelEndpoint,
  loadModelConfig,
  saveModelConfig,
} from "@/lib/model-integration";

export const Route = createFileRoute("/ingest")({
  head: () => ({
    meta: [{ title: "Ingest & Analyze — WildSense Observatory" }],
  }),
  component: IngestAnalyzePage,
});

function IngestAnalyzePage() {
  const { stations, addObservation } = useObservatory();
  const navigate = useNavigate();

  const [stationId, setStationId] = useState(stations[0]?.id ?? "STN-CF01");
  const [scenario, setScenario] = useState<"known-hornbill" | "known-leopard" | "novel-anuran">(
    "known-hornbill",
  );
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioFileName, setAudioFileName] = useState<string>("");
  const [audioDataUrl, setAudioDataUrl] = useState<string | undefined>(undefined);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageFileName, setImageFileName] = useState<string>("");
  const [imageDataUrl, setImageDataUrl] = useState<string | undefined>(undefined);
  const [notes, setNotes] = useState<string>(
    "Field upload processed through WildSense multimodal pipeline.",
  );
  const [modelConfig, setModelConfig] = useState(() => loadModelConfig());
  const [isRunning, setIsRunning] = useState(false);

  const handleAudioUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAudioFile(file);
    setAudioFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setAudioDataUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleImageUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setImageFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setImageDataUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const updateModelConfig = (patch: Partial<typeof modelConfig>) => {
    const next = { ...modelConfig, ...patch };
    setModelConfig(next);
    saveModelConfig(next);
  };

  const handleRunAnalysis = async () => {
    setIsRunning(true);
    const station = stations.find((s) => s.id === stationId) ?? stations[0]!;

    if (modelConfig.useLiveModels) {
      try {
        const [audioPred, visionPred] = await Promise.all([
          audioFile
            ? callAudioModelEndpoint(modelConfig.audioModelUrl, audioFile, {
                stationId: station.id,
                habitat: station.habitat,
              })
            : Promise.resolve(null),
          imageFile
            ? callVisionModelEndpoint(modelConfig.visionModelUrl, imageFile, {
                stationId: station.id,
                habitat: station.habitat,
              })
            : Promise.resolve(null),
        ]);

        const modality: Modality =
          audioPred && visionPred ? "multimodal" : audioPred ? "audio" : "vision";
        const fusedConfidence =
          audioPred && visionPred
            ? audioPred.confidence * 0.45 + visionPred.confidence * 0.55
            : (audioPred?.confidence ?? visionPred?.confidence ?? 0.5);
        const noveltyScore = Math.max(
          audioPred?.embeddingDistance ?? 0,
          visionPred?.embeddingDistance ?? 0,
        );
        const isNovel = noveltyScore >= 0.72;
        const now = new Date();
        const code = `WS-2026-${Math.floor(1050 + Math.random() * 890)}`;

        addObservation({
          id: `obs-${Date.now()}`,
          code,
          timestamp: now.toISOString(),
          hourOfDay: now.getHours(),
          stationId: station.id,
          stationName: station.name,
          habitat: station.habitat,
          coordinates: [10.415, 76.948],
          modality,
          status: isNovel ? "unknown-pending" : "auto-identified",
          speciesCommon:
            visionPred?.topPrediction ?? audioPred?.topPrediction ?? "Unclassified Signal",
          speciesScientific: isNovel ? "Species indet." : "Model-predicted taxon",
          taxon: isNovel ? "Unknown Taxon" : "Bird",
          conservationStatus: "DD",
          fusedConfidence,
          noveltyScore,
          agreementState:
            audioPred && visionPred
              ? audioPred.topPrediction === visionPred.topPrediction
                ? "agree"
                : "conflict"
              : "single-modal",
          notes: `${notes} [Live API: ${audioPred?.explanation ?? ""} ${visionPred?.explanation ?? ""}]`,
          audio: audioPred
            ? {
                clipName: audioFileName,
                durationSec: 5.0,
                sampleRateHz: 32000,
                peakFreqHz: audioPred.peakFreqHz ?? 2400,
                freqRangeHz: [300, 6000],
                snrDb: audioPred.snrDb ?? 15.0,
                callPattern: audioPred.callPattern ?? "Whistle",
                topPrediction: audioPred.topPrediction,
                confidence: audioPred.confidence,
                embeddingDistance: audioPred.embeddingDistance ?? 1 - audioPred.confidence,
                harmonics: [audioPred.peakFreqHz ?? 2400],
                audioDataUrl,
              }
            : undefined,
          vision: visionPred
            ? {
                imageName: imageFileName,
                cameraModel: "Live Field Upload",
                lighting: "Daylight",
                resolution: "1920x1080",
                temperatureC: 19.0,
                topPrediction: visionPred.topPrediction,
                confidence: visionPred.confidence,
                embeddingDistance: visionPred.embeddingDistance,
                scenePreset: "hornbill-canopy",
                boundingBoxes: visionPred.boundingBoxes,
                imageDataUrl,
              }
            : undefined,
        });
        toast.success(`Live model inference logged (${code})`);
        setIsRunning(false);
        navigate({ to: isNovel ? "/discovery" : "/" });
        return;
      } catch (err) {
        setIsRunning(false);
        toast.error(
          `Live model inference failed: ${err instanceof Error ? err.message : "network error"}`,
        );
        return;
      }
    }
    const hasAudio = Boolean(audioFileName) || scenario !== "known-leopard";
    const hasVision = Boolean(imageFileName) || true;
    const modality: Modality =
      hasAudio && hasVision ? "multimodal" : hasAudio ? "audio" : "vision";

    const isNovel = scenario === "novel-anuran";
    const species =
      scenario === "known-hornbill"
        ? KNOWN_SPECIES[1]!
        : KNOWN_SPECIES[3]!;

    const now = new Date();
    const code = `WS-2026-${Math.floor(1050 + Math.random() * 890)}`;

    const newObs: WildlifeObservation = {
      id: `obs-${Date.now()}`,
      code,
      timestamp: now.toISOString(),
      hourOfDay: now.getHours(),
      stationId: station.id,
      stationName: station.name,
      habitat: station.habitat,
      coordinates: [10.415, 76.948],
      modality,
      status: isNovel ? "unknown-pending" : "auto-identified",
      speciesCommon: isNovel ? "Unclassified Acoustic-Visual Taxon (U-15)" : species.common,
      speciesScientific: isNovel ? "Species indet." : species.scientific,
      taxon: isNovel ? "Unknown Taxon" : species.taxon,
      conservationStatus: isNovel ? "DD" : species.conservationStatus,
      fusedConfidence: isNovel ? 0.39 : 0.93,
      noveltyScore: isNovel ? 0.88 : 0.09,
      agreementState: isNovel ? "partial" : "agree",
      clusterId: isNovel ? "U-15" : undefined,
      notes,
      audio: hasAudio
        ? {
            clipName: audioFileName || `${station.id.toLowerCase()}_capture.wav`,
            durationSec: 5.8,
            sampleRateHz: 48000,
            peakFreqHz: isNovel ? 5120 : 1140,
            freqRangeHz: isNovel ? [3800, 6600] : [350, 2400],
            snrDb: 16.8,
            callPattern: isNovel ? "Sweep" : "Bark",
            topPrediction: isNovel ? "Unknown Taxon U-15" : species.common,
            confidence: isNovel ? 0.38 : 0.91,
            embeddingDistance: isNovel ? 0.87 : 0.1,
            harmonics: isNovel ? [3950, 5120, 6240] : [580, 1140, 1720],
            audioDataUrl,
          }
        : undefined,
      vision: hasVision
        ? {
            imageName: imageFileName || `${station.id.toLowerCase()}_frame.jpg`,
            cameraModel: "Reconyx HyperFire 2",
            lighting: isNovel ? "Overcast Mist" : "Daylight",
            resolution: "1920x1080",
            temperatureC: 18.4,
            topPrediction: isNovel ? "Unknown Taxon U-15" : species.common,
            confidence: isNovel ? 0.41 : 0.94,
            embeddingDistance: isNovel ? 0.85 : 0.08,
            scenePreset: isNovel
              ? "unknown-silhouette"
              : scenario === "known-hornbill"
                ? "hornbill-canopy"
                : "leopard-ridge",
            boundingBoxes: [
              {
                label: isNovel ? "Novel Candidate (U-15)" : species.scientific,
                confidence: isNovel ? 0.41 : 0.94,
                x: 32,
                y: 30,
                w: 34,
                h: 38,
              },
            ],
            imageDataUrl,
          }
        : undefined,
    };

    addObservation(newObs);
    setIsRunning(false);
    toast.success(`Analyzed & logged ${newObs.code} (${newObs.speciesCommon})`);
    if (isNovel) {
      navigate({ to: "/discovery" });
    } else {
      navigate({ to: "/" });
    }
  };

  return (
    <ObservatoryShell
      title="Ingest & Multimodal Analysis"
      subtitle="Upload wildlife audio & camera-trap images or run a simulated field capture"
    >
      <div className="mx-auto max-w-3xl space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Upload className="h-4 w-4 text-primary" />
              New Field Observation
            </CardTitle>
            <CardDescription>
              Provide audio and/or camera-trap files, or choose a preset inference scenario
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Field Station</Label>
                <Select value={stationId} onValueChange={setStationId}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {stations.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.name} ({s.habitat})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Inference Scenario</Label>
                <Select
                  value={scenario}
                  onValueChange={(v) =>
                    setScenario(v as "known-hornbill" | "known-leopard" | "novel-anuran")
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="known-hornbill">
                      Known Species — Great Hornbill (Multimodal)
                    </SelectItem>
                    <SelectItem value="known-leopard">
                      Known Species — Clouded Leopard (IR Vision)
                    </SelectItem>
                    <SelectItem value="novel-anuran">
                      Unknown / Novel Species Candidate (Out-of-Distribution)
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2 rounded-xl border bg-muted/30 p-4">
                <Label className="flex items-center gap-1.5 text-audio">
                  <AudioWaveform className="h-4 w-4" />
                  Audio Recording (.wav / .mp3)
                </Label>
                <Input type="file" accept="audio/*" onChange={handleAudioUpload} />
                <p className="text-[11px] text-muted-foreground">
                  {audioFileName
                    ? `Loaded: ${audioFileName}`
                    : "Optional — uses scenario acoustic signature if omitted"}
                </p>
              </div>

              <div className="space-y-2 rounded-xl border bg-muted/30 p-4">
                <Label className="flex items-center gap-1.5 text-vision">
                  <Camera className="h-4 w-4" />
                  Camera-Trap Image (.jpg / .png)
                </Label>
                <Input type="file" accept="image/*" onChange={handleImageUpload} />
                <p className="text-[11px] text-muted-foreground">
                  {imageFileName
                    ? `Loaded: ${imageFileName}`
                    : "Optional — uses scenario camera-trap frame if omitted"}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Researcher / Field Notes</Label>
              <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <GitMerge className="h-4 w-4 text-fusion" />
                <span>Runs audio + vision embedding fusion & novelty check</span>
              </div>
              <Button onClick={handleRunAnalysis} disabled={isRunning}>
                <Sparkles className="h-4 w-4" />
                {isRunning ? "Running Inference..." : "Run Multimodal Analysis"}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Two Model-Training Integration Endpoints */}
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Server className="h-4 w-4 text-fusion" />
                  Trained Model Integration (Audio & Vision APIs)
                </CardTitle>
                <CardDescription>
                  Connect your team&apos;s trained bioacoustic and camera-trap model endpoints
                </CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-xs">
                  {modelConfig.useLiveModels ? "Live API Mode" : "Simulation Mode"}
                </Badge>
                <Switch
                  checked={modelConfig.useLiveModels}
                  onCheckedChange={(checked) => updateModelConfig({ useLiveModels: checked })}
                />
              </div>
            </div>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label className="text-audio">1. Bioacoustic Model Endpoint (POST)</Label>
              <Input
                value={modelConfig.audioModelUrl}
                onChange={(e) => updateModelConfig({ audioModelUrl: e.target.value })}
                placeholder="http://localhost:8000/predict/audio"
                className="font-mono text-xs"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-vision">2. Camera-Trap Vision Endpoint (POST)</Label>
              <Input
                value={modelConfig.visionModelUrl}
                onChange={(e) => updateModelConfig({ visionModelUrl: e.target.value })}
                placeholder="http://localhost:8001/predict/vision"
                className="font-mono text-xs"
              />
            </div>
          </CardContent>
        </Card>
      </div>
    </ObservatoryShell>
  );
}
