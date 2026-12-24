export interface ModelEndpointConfig {
  audioModelUrl: string;
  visionModelUrl: string;
  useLiveModels: boolean;
}

export interface AudioModelPrediction {
  topPrediction: string;
  confidence: number;
  embeddingDistance: number;
  isEnvironmentalNoise: boolean;
  callPattern: "Trill" | "Whistle" | "Bark" | "Chorus" | "Low Pulse" | "Sweep" | "Click Train";
  peakFreqHz: number;
  snrDb: number;
  explanation: string;
}

export interface VisionModelPrediction {
  topPrediction: string;
  confidence: number;
  embeddingDistance: number;
  isBlurredOrOccluded: boolean;
  boundingBoxes: Array<{
    label: string;
    confidence: number;
    x: number;
    y: number;
    w: number;
    h: number;
  }>;
  explanation: string;
}

const STORAGE_KEY = "wildsense_model_endpoints_v1";

export function loadModelConfig(): ModelEndpointConfig {
  if (typeof window === "undefined") {
    return {
      audioModelUrl: "http://127.0.0.1:8000/api/audio/analyze",
      visionModelUrl: "http://127.0.0.1:8000/api/visual/analyze",
      useLiveModels: true,
    };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as ModelEndpointConfig;
    }
  } catch {
    // ignore storage errors
  }
  return {
    audioModelUrl: "http://127.0.0.1:8000/api/audio/analyze",
    visionModelUrl: "http://127.0.0.1:8000/api/visual/analyze",
    useLiveModels: true,
  };
}

export function saveModelConfig(config: ModelEndpointConfig): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch {
    // ignore storage errors
  }
}

export async function callAudioModelEndpoint(
  url: string,
  file: File | null,
  metadata: { stationId: string; habitat: string },
): Promise<AudioModelPrediction> {
  const form = new FormData();
  if (file) form.append("file", file);
  form.append("station_id", metadata.stationId);
  form.append("habitat", metadata.habitat);

  const res = await fetch(url, { method: "POST", body: form });
  if (!res.ok) {
    throw new Error(`Audio model returned HTTP ${res.status}`);
  }
  return (await res.json()) as AudioModelPrediction;
}

export async function callVisionModelEndpoint(
  url: string,
  file: File | null,
  metadata: { stationId: string; habitat: string },
): Promise<VisionModelPrediction> {
  const form = new FormData();
  if (file) form.append("file", file);
  form.append("station_id", metadata.stationId);
  form.append("habitat", metadata.habitat);

  const res = await fetch(url, { method: "POST", body: form });
  if (!res.ok) {
    throw new Error(`Vision model returned HTTP ${res.status}`);
  }
  return (await res.json()) as VisionModelPrediction;
}
