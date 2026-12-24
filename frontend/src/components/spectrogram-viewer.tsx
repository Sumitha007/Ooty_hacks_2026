import { Pause, Play, Volume2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { AudioAnalysis } from "@/data/wildlife-data";
import { cn } from "@/lib/utils";

export function SpectrogramViewer({
  audio,
  compact = false,
}: {
  audio: AudioAnalysis;
  compact?: boolean;
}) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const synthCtxRef = useRef<AudioContext | null>(null);

  // Deterministic pseudo-random spectrogram matrix based on clipName & harmonics
  const columns = compact ? 34 : 52;
  const rows = compact ? 14 : 20;

  const matrix = useMemo(() => {
    let seed = 0;
    for (let i = 0; i < audio.clipName.length; i++) {
      seed = (seed * 31 + audio.clipName.charCodeAt(i)) % 99991;
    }
    const grid: number[][] = [];
    for (let c = 0; c < columns; c++) {
      const col: number[] = [];
      // Pulse envelope based on callPattern
      const t = c / columns;
      let env = 0.35;
      if (audio.callPattern === "Whistle" || audio.callPattern === "Sweep") {
        env = Math.sin(t * Math.PI) * 0.85 + 0.15;
      } else if (audio.callPattern === "Trill" || audio.callPattern === "Click Train") {
        env = (Math.sin(t * Math.PI * 10) * 0.5 + 0.5) * 0.9;
      } else if (audio.callPattern === "Low Pulse" || audio.callPattern === "Bark") {
        env = t % 0.32 < 0.14 ? 0.95 : 0.12;
      } else {
        env = 0.45 + 0.45 * Math.sin(t * Math.PI * 4);
      }

      for (let r = 0; r < rows; r++) {
        const freqNorm = 1 - r / rows; // top = high freq
        const freqHz = freqNorm * 8000;
        let harmonicEnergy = 0;
        for (const h of audio.harmonics ?? [audio.peakFreqHz ?? 2400]) {
          const dist = Math.abs(freqHz - h) / 700;
          harmonicEnergy = Math.max(harmonicEnergy, Math.exp(-dist * dist));
        }
        seed = (seed * 48271) % 2147483647;
        const noise = (seed % 100) / 500;
        const intensity = Math.min(1, Math.max(0.04, harmonicEnergy * env + noise));
        col.push(intensity);
      }
      grid.push(col);
    }
    return grid;
  }, [audio.clipName, audio.callPattern, audio.harmonics, columns, rows]);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (synthCtxRef.current) {
        synthCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  const togglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
      if (audioRef.current) audioRef.current.pause();
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (synthCtxRef.current) {
        synthCtxRef.current.close().catch(() => {});
        synthCtxRef.current = null;
      }
      return;
    }

    if (audio.audioDataUrl) {
      if (!audioRef.current) {
        audioRef.current = new Audio(audio.audioDataUrl);
        audioRef.current.onended = () => {
          setIsPlaying(false);
          setProgress(0);
        };
      }
      audioRef.current.play().catch(() => {});
      setIsPlaying(true);
      const tick = () => {
        if (audioRef.current && audioRef.current.duration) {
          setProgress((audioRef.current.currentTime / audioRef.current.duration) * 100);
        }
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
      return;
    }

    // Synthesize representative bioacoustic tone via Web Audio API
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      synthCtxRef.current = ctx;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = audio.callPattern === "Low Pulse" ? "triangle" : "sine";
      const baseFreq = Math.min(2800, Math.max(240, audio.peakFreqHz * 0.65));
      osc.frequency.setValueAtTime(baseFreq, ctx.currentTime);
      if (audio.callPattern === "Sweep") {
        osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.45, ctx.currentTime + 1.8);
      } else if (audio.callPattern === "Whistle") {
        osc.frequency.linearRampToValueAtTime(baseFreq * 1.15, ctx.currentTime + 0.9);
        osc.frequency.linearRampToValueAtTime(baseFreq * 0.92, ctx.currentTime + 1.8);
      }
      gain.gain.setValueAtTime(0.001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.14, ctx.currentTime + 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 2.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 2.2);

      setIsPlaying(true);
      const start = performance.now();
      const durationMs = 2200;
      const tick = (now: number) => {
        const pct = Math.min(100, ((now - start) / durationMs) * 100);
        setProgress(pct);
        if (pct < 100) {
          rafRef.current = requestAnimationFrame(tick);
        } else {
          setIsPlaying(false);
          setProgress(0);
        }
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch {
      setIsPlaying(false);
    }
  };

  return (
    <div className="rounded-xl border bg-card p-3.5">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="icon-sm"
            onClick={togglePlay}
            title={isPlaying ? "Pause audio" : "Play vocalization"}
          >
            {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          </Button>
          <div>
            <div className="flex items-center gap-1.5 text-xs font-semibold">
              <Volume2 className="h-3.5 w-3.5 text-audio" />
              <span className="font-mono">{audio.clipName}</span>
            </div>
            <div className="text-[11px] text-muted-foreground tabular-nums">
              {(audio.durationSec ?? 5.0).toFixed(1)}s · {((audio.sampleRateHz ?? 32000) / 1000).toFixed(0)} kHz · SNR{" "}
              {(audio.snrDb ?? 15.0).toFixed(1)} dB
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <Badge variant="outline" className="border-audio/30 bg-audio/10 text-audio text-[11px]">
            {audio.callPattern}
          </Badge>
          <Badge variant="outline" className="font-mono text-[11px] tabular-nums">
            Peak {audio.peakFreqHz} Hz
          </Badge>
        </div>
      </div>

      {/* Spectrogram Grid */}
      <div className="relative overflow-hidden rounded-lg border bg-slate-950 p-2">
        <div
          className={cn("grid gap-[2px]", compact ? "h-24" : "h-36")}
          style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
        >
          {matrix.map((col, cIdx) => (
            <div key={cIdx} className="flex flex-col gap-[1px]">
              {col.map((val, rIdx) => (
                <div
                  key={rIdx}
                  className="flex-1 rounded-[1px]"
                  style={{
                    backgroundColor: `oklch(${0.22 + val * 0.62} ${0.06 + val * 0.14} ${
                      215 - val * 145
                    })`,
                    opacity: 0.35 + val * 0.65,
                  }}
                />
              ))}
            </div>
          ))}
        </div>

        {/* Playhead */}
        {isPlaying && (
          <div
            className="pointer-events-none absolute inset-y-0 w-0.5 bg-amber-300 shadow-[0_0_8px_rgba(252,211,77,0.9)]"
            style={{ left: `${progress}%` }}
          />
        )}

        <div className="mt-1.5 flex items-center justify-between font-mono text-[10px] text-slate-400">
          <span>{(audio.freqRangeHz ?? [300, 6000])[0]} Hz</span>
          <span>Harmonics: {(audio.harmonics ?? [2400]).slice(0, 3).join(" / ")} Hz</span>
          <span>{(audio.freqRangeHz ?? [300, 6000])[1]} Hz</span>
        </div>
      </div>
    </div>
  );
}
