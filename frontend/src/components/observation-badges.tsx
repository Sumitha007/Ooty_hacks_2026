import { AudioWaveform, Camera, CheckCircle2, GitMerge, HelpCircle, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { Modality, ObservationStatus } from "@/data/wildlife-data";
import { cn } from "@/lib/utils";

export function ModalityBadge({ modality }: { modality: Modality }) {
  if (modality === "multimodal") {
    return (
      <Badge
        variant="outline"
        className="gap-1 border-fusion/35 bg-fusion/12 text-fusion font-medium"
      >
        <GitMerge className="h-3 w-3" />
        Multimodal
      </Badge>
    );
  }
  if (modality === "audio") {
    return (
      <Badge
        variant="outline"
        className="gap-1 border-audio/35 bg-audio/12 text-audio font-medium"
      >
        <AudioWaveform className="h-3 w-3" />
        Audio
      </Badge>
    );
  }
  return (
    <Badge
      variant="outline"
      className="gap-1 border-vision/35 bg-vision/12 text-vision font-medium"
    >
      <Camera className="h-3 w-3" />
      Vision
    </Badge>
  );
}

export function StatusBadge({ status }: { status: ObservationStatus }) {
  switch (status) {
    case "verified":
      return (
        <Badge
          variant="outline"
          className="gap-1 border-emerald-500/35 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
        >
          <CheckCircle2 className="h-3 w-3" />
          Verified
        </Badge>
      );
    case "auto-identified":
      return (
        <Badge
          variant="outline"
          className="gap-1 border-sky-500/35 bg-sky-500/12 text-sky-700 dark:text-sky-300"
        >
          Auto-ID
        </Badge>
      );
    case "unknown-pending":
      return (
        <Badge
          variant="outline"
          className="gap-1 border-novelty/40 bg-novelty/15 text-novelty font-semibold"
        >
          <Sparkles className="h-3 w-3" />
          Unknown Pending
        </Badge>
      );
    case "novel-confirmed":
      return (
        <Badge
          variant="outline"
          className="gap-1 border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-300 font-semibold"
        >
          <Sparkles className="h-3 w-3" />
          Novel Candidate
        </Badge>
      );
    case "field-review":
      return (
        <Badge variant="outline" className="gap-1 border-muted-foreground/30 text-muted-foreground">
          <HelpCircle className="h-3 w-3" />
          Field Review
        </Badge>
      );
  }
}

export function ConfidencePill({ score }: { score: number }) {
  const pct = Math.round(score * 100);
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md px-2 py-0.5 font-mono text-xs font-semibold tabular-nums",
        pct >= 85
          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
          : pct >= 60
            ? "bg-sky-500/15 text-sky-700 dark:text-sky-300"
            : "bg-novelty/15 text-novelty",
      )}
    >
      {pct}%
    </span>
  );
}
