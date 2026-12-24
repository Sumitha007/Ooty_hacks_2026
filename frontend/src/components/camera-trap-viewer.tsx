import { Camera, Eye, EyeOff, Thermometer } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { ScenePreset, VisionAnalysis } from "@/data/wildlife-data";
import { cn } from "@/lib/utils";

const PRESET_GRADIENTS: Record<ScenePreset, string> = {
  "owlet-night": "from-slate-900 via-emerald-950 to-slate-950",
  "hornbill-canopy": "from-emerald-900 via-teal-950 to-slate-900",
  "otter-wetland": "from-cyan-950 via-slate-900 to-emerald-950",
  "leopard-ridge": "from-zinc-900 via-slate-900 to-neutral-950",
  "frog-mist": "from-emerald-950 via-cyan-950 to-slate-900",
  "deer-meadow": "from-amber-950 via-emerald-950 to-stone-900",
  "pangolin-night": "from-neutral-950 via-stone-900 to-zinc-950",
  "macaque-canopy": "from-teal-950 via-emerald-900 to-stone-950",
  "fox-ridge": "from-orange-950 via-stone-900 to-slate-950",
  "unknown-silhouette": "from-amber-950/90 via-slate-900 to-zinc-950",
};

function AnimalSilhouette({ preset }: { preset: ScenePreset }) {
  if (preset === "hornbill-canopy" || preset === "owlet-night") {
    return (
      <svg viewBox="0 0 200 140" className="h-full w-full opacity-45">
        <path
          d="M30 118 Q95 96 175 112"
          stroke="currentColor"
          strokeWidth="6"
          fill="none"
          className="text-emerald-300/40"
        />
        <path
          d="M88 94 C84 72, 92 48, 108 42 C116 39, 128 36, 138 42 C128 48, 122 54, 118 66 C116 78, 110 92, 98 96 Z"
          fill="currentColor"
          className="text-emerald-100/80"
        />
        <circle cx="110" cy="48" r="2.2" fill="#0f172a" />
      </svg>
    );
  }
  if (preset === "frog-mist" || preset === "unknown-silhouette") {
    return (
      <svg viewBox="0 0 200 140" className="h-full w-full opacity-55">
        <ellipse cx="100" cy="98" rx="46" ry="12" fill="currentColor" className="text-amber-200/20" />
        <path
          d="M72 88 C74 68, 92 58, 106 60 C120 62, 130 74, 126 88 C114 92, 86 92, 72 88 Z"
          fill="currentColor"
          className="text-amber-200/75"
        />
        <circle cx="114" cy="68" r="3" fill="#0f172a" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 200 140" className="h-full w-full opacity-50">
      <path
        d="M48 96 C54 74, 72 62, 96 62 C116 62, 132 54, 144 48 C150 45, 156 50, 152 58 C148 66, 142 74, 142 96 L132 96 L130 78 L110 78 L106 96 L96 96 L94 78 L72 78 L66 96 Z"
        fill="currentColor"
        className="text-emerald-100/80"
      />
    </svg>
  );
}

export function CameraTrapViewer({
  vision,
  compact = false,
}: {
  vision: VisionAnalysis;
  compact?: boolean;
}) {
  const [showBoxes, setShowBoxes] = useState(true);

  return (
    <div className="rounded-xl border bg-card p-3.5">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-vision/15 text-vision">
            <Camera className="h-3.5 w-3.5" />
          </div>
          <div>
            <div className="font-mono text-xs font-semibold">{vision.imageName}</div>
            <div className="text-[11px] text-muted-foreground">
              {vision.cameraModel} · {vision.resolution}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <Badge variant="outline" className="border-vision/30 bg-vision/10 text-vision text-[11px]">
            {vision.lighting}
          </Badge>
          <Badge variant="outline" className="font-mono text-[11px] tabular-nums">
            <Thermometer className="mr-1 h-3 w-3" />
            {vision.temperatureC.toFixed(1)}°C
          </Badge>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            onClick={() => setShowBoxes((v) => !v)}
            title={showBoxes ? "Hide detection boxes" : "Show detection boxes"}
          >
            {showBoxes ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
          </Button>
        </div>
      </div>

      {/* Camera Trap Frame */}
      <div
        className={cn(
          "relative overflow-hidden rounded-lg border bg-gradient-to-br",
          PRESET_GRADIENTS[vision.scenePreset],
          compact ? "h-40" : "h-56",
        )}
      >
        {vision.imageDataUrl ? (
          <img
            src={vision.imageDataUrl}
            alt={vision.topPrediction}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="relative h-full w-full">
            {/* Subtle foliage & terrain grid */}
            <div className="observatory-grid-bg absolute inset-0 opacity-25" />
            <AnimalSilhouette preset={vision.scenePreset} />
          </div>
        )}

        {/* Bounding boxes */}
        {showBoxes &&
          vision.boundingBoxes.map((box, idx) => (
            <div
              key={idx}
              className="pointer-events-none absolute rounded-sm border-2 border-emerald-400 bg-emerald-400/10"
              style={{
                left: `${box.x}%`,
                top: `${box.y}%`,
                width: `${box.w}%`,
                height: `${box.h}%`,
              }}
            >
              <span className="absolute -top-5 left-0 whitespace-nowrap rounded bg-emerald-500 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-950 shadow">
                {box.label} {(box.confidence * 100).toFixed(0)}%
              </span>
            </div>
          ))}

        {/* Camera EXIF stamp */}
        <div className="pointer-events-none absolute inset-x-2 bottom-2 flex items-center justify-between rounded bg-black/55 px-2 py-1 font-mono text-[10px] text-emerald-200/90 backdrop-blur-xs">
          <span>CAM-TRAP · {vision.lighting.toUpperCase()}</span>
          <span>TOP: {vision.topPrediction}</span>
        </div>
      </div>
    </div>
  );
}
