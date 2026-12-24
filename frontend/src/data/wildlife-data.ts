export type Modality = "audio" | "vision" | "multimodal";

export type ObservationStatus =
  | "verified"
  | "auto-identified"
  | "unknown-pending"
  | "novel-confirmed"
  | "field-review";

export type HabitatZone =
  | "Cloud Forest"
  | "River Wetland"
  | "Alpine Ridge"
  | "Lowland Canopy"
  | "Savanna Edge";

export type ScenePreset =
  | "owlet-night"
  | "hornbill-canopy"
  | "otter-wetland"
  | "leopard-ridge"
  | "frog-mist"
  | "deer-meadow"
  | "pangolin-night"
  | "macaque-canopy"
  | "fox-ridge"
  | "unknown-silhouette";

export interface BoundingBox {
  label: string;
  confidence: number;
  x: number; // % 0-100
  y: number; // % 0-100
  w: number; // % 0-100
  h: number; // % 0-100
}

export interface AudioAnalysis {
  clipName: string;
  durationSec: number;
  sampleRateHz: number;
  peakFreqHz: number;
  freqRangeHz: [number, number];
  snrDb: number;
  callPattern: "Trill" | "Whistle" | "Bark" | "Chorus" | "Low Pulse" | "Sweep" | "Click Train";
  topPrediction: string;
  confidence: number; // 0-1
  secondaryPrediction?: { species: string; confidence: number };
  embeddingDistance: number; // 0-1 novelty distance from known centroids
  harmonics: number[];
  audioDataUrl?: string;
}

export interface VisionAnalysis {
  imageName: string;
  cameraModel: string;
  lighting: "Daylight" | "Dusk" | "Infrared Night" | "Overcast Mist";
  resolution: string;
  temperatureC: number;
  topPrediction: string;
  confidence: number; // 0-1
  secondaryPrediction?: { species: string; confidence: number };
  embeddingDistance: number; // 0-1 novelty distance from known centroids
  scenePreset: ScenePreset;
  boundingBoxes: BoundingBox[];
  imageDataUrl?: string;
}

export interface WildlifeObservation {
  id: string;
  code: string;
  timestamp: string; // ISO
  hourOfDay: number; // 0-23
  stationId: string;
  stationName: string;
  habitat: HabitatZone;
  coordinates: [number, number];
  modality: Modality;
  status: ObservationStatus;
  speciesCommon: string;
  speciesScientific: string;
  taxon: "Bird" | "Mammal" | "Amphibian" | "Reptile" | "Unknown Taxon";
  conservationStatus: "LC" | "NT" | "VU" | "EN" | "CR" | "DD";
  fusedConfidence: number; // 0-1
  noveltyScore: number; // 0-1
  agreementState: "agree" | "partial" | "conflict" | "single-modal";
  notes: string;
  audio?: AudioAnalysis;
  vision?: VisionAnalysis;
  clusterId?: string;
  reviewedBy?: string;
  reviewedAt?: string;
}

export interface FieldStation {
  id: string;
  name: string;
  habitat: HabitatZone;
  status: "online" | "degraded" | "offline";
  batteryPct: number;
  modalities: Modality;
  lastSyncMinutes: number;
  observations24h: number;
}

export interface KnownSpecies {
  common: string;
  scientific: string;
  taxon: "Bird" | "Mammal" | "Amphibian" | "Reptile";
  conservationStatus: "LC" | "NT" | "VU" | "EN" | "CR";
  primaryHabitats: HabitatZone[];
}

export const HABITAT_ZONES: HabitatZone[] = [
  "Cloud Forest",
  "River Wetland",
  "Alpine Ridge",
  "Lowland Canopy",
  "Savanna Edge",
];

export const KNOWN_SPECIES: KnownSpecies[] = [
  {
    common: "Malabar Whistling Thrush",
    scientific: "Myophonus horsfieldii",
    taxon: "Bird",
    conservationStatus: "LC",
    primaryHabitats: ["Cloud Forest", "River Wetland"],
  },
  {
    common: "Great Hornbill",
    scientific: "Buceros bicornis",
    taxon: "Bird",
    conservationStatus: "VU",
    primaryHabitats: ["Lowland Canopy", "Cloud Forest"],
  },
  {
    common: "Smooth-Coated Otter",
    scientific: "Lutrogale perspicillata",
    taxon: "Mammal",
    conservationStatus: "VU",
    primaryHabitats: ["River Wetland"],
  },
  {
    common: "Clouded Leopard",
    scientific: "Neofelis nebulosa",
    taxon: "Mammal",
    conservationStatus: "VU",
    primaryHabitats: ["Cloud Forest", "Alpine Ridge"],
  },
  {
    common: "Night Bush Frog",
    scientific: "Raorchestes akroparallagi",
    taxon: "Amphibian",
    conservationStatus: "LC",
    primaryHabitats: ["Cloud Forest", "River Wetland"],
  },
  {
    common: "Lion-Tailed Macaque",
    scientific: "Macaca silenus",
    taxon: "Mammal",
    conservationStatus: "EN",
    primaryHabitats: ["Lowland Canopy", "Cloud Forest"],
  },
  {
    common: "Spotted Deer",
    scientific: "Axis axis",
    taxon: "Mammal",
    conservationStatus: "LC",
    primaryHabitats: ["Savanna Edge"],
  },
  {
    common: "Indian Pangolin",
    scientific: "Manis crassicaudata",
    taxon: "Mammal",
    conservationStatus: "EN",
    primaryHabitats: ["Savanna Edge", "Lowland Canopy"],
  },
  {
    common: "Forest Owlet",
    scientific: "Athene blewitti",
    taxon: "Bird",
    conservationStatus: "EN",
    primaryHabitats: ["Lowland Canopy", "Savanna Edge"],
  },
  {
    common: "Red Fox",
    scientific: "Vulpes vulpes",
    taxon: "Mammal",
    conservationStatus: "LC",
    primaryHabitats: ["Alpine Ridge"],
  },
  {
    common: "Nilgiri Marten",
    scientific: "Martes gwatkinsii",
    taxon: "Mammal",
    conservationStatus: "VU",
    primaryHabitats: ["Cloud Forest", "Alpine Ridge"],
  },
  {
    common: "Malabar Giant Squirrel",
    scientific: "Ratufa indica",
    taxon: "Mammal",
    conservationStatus: "LC",
    primaryHabitats: ["Lowland Canopy"],
  },
];

export const FIELD_STATIONS: FieldStation[] = [
  {
    id: "STN-CF01",
    name: "Misty Crest Node",
    habitat: "Cloud Forest",
    status: "online",
    batteryPct: 92,
    modalities: "multimodal",
    lastSyncMinutes: 2,
    observations24h: 34,
  },
  {
    id: "STN-CF04",
    name: "Moss Ravine Array",
    habitat: "Cloud Forest",
    status: "online",
    batteryPct: 86,
    modalities: "multimodal",
    lastSyncMinutes: 4,
    observations24h: 29,
  },
  {
    id: "STN-RW02",
    name: "Estuary Bend Cam",
    habitat: "River Wetland",
    status: "online",
    batteryPct: 78,
    modalities: "multimodal",
    lastSyncMinutes: 3,
    observations24h: 41,
  },
  {
    id: "STN-RW07",
    name: "Reed Marsh Mic",
    habitat: "River Wetland",
    status: "online",
    batteryPct: 64,
    modalities: "audio",
    lastSyncMinutes: 6,
    observations24h: 22,
  },
  {
    id: "STN-AR03",
    name: "High Saddle Trail",
    habitat: "Alpine Ridge",
    status: "online",
    batteryPct: 81,
    modalities: "multimodal",
    lastSyncMinutes: 5,
    observations24h: 19,
  },
  {
    id: "STN-LC05",
    name: "Emergent Crown Tower",
    habitat: "Lowland Canopy",
    status: "online",
    batteryPct: 95,
    modalities: "multimodal",
    lastSyncMinutes: 1,
    observations24h: 37,
  },
  {
    id: "STN-SE02",
    name: "Acacia Corridor",
    habitat: "Savanna Edge",
    status: "degraded",
    batteryPct: 31,
    modalities: "vision",
    lastSyncMinutes: 28,
    observations24h: 14,
  },
  {
    id: "STN-SE08",
    name: "Waterhole South",
    habitat: "Savanna Edge",
    status: "online",
    batteryPct: 88,
    modalities: "multimodal",
    lastSyncMinutes: 2,
    observations24h: 31,
  },
];

export const INITIAL_OBSERVATIONS: WildlifeObservation[] = [
  {
    id: "obs-1001",
    code: "WS-2026-1042",
    timestamp: "2026-12-23T05:14:00Z",
    hourOfDay: 5,
    stationId: "STN-CF01",
    stationName: "Misty Crest Node",
    habitat: "Cloud Forest",
    coordinates: [10.4214, 76.9381],
    modality: "multimodal",
    status: "verified",
    speciesCommon: "Malabar Whistling Thrush",
    speciesScientific: "Myophonus horsfieldii",
    taxon: "Bird",
    conservationStatus: "LC",
    fusedConfidence: 0.96,
    noveltyScore: 0.08,
    agreementState: "agree",
    notes: "Dawn chorus territorial whistle synced cleanly with perched silhouette at stream edge.",
    audio: {
      clipName: "cf01_20261223_0514.wav",
      durationSec: 6.4,
      sampleRateHz: 48000,
      peakFreqHz: 2420,
      freqRangeHz: [1400, 3900],
      snrDb: 18.6,
      callPattern: "Whistle",
      topPrediction: "Malabar Whistling Thrush",
      confidence: 0.94,
      secondaryPrediction: { species: "Night Bush Frog", confidence: 0.04 },
      embeddingDistance: 0.11,
      harmonics: [1420, 2420, 3150, 3810],
    },
    vision: {
      imageName: "cf01_img_8842.jpg",
      cameraModel: "Reconyx HyperFire 2",
      lighting: "Dusk",
      resolution: "1920x1080",
      temperatureC: 14.2,
      topPrediction: "Malabar Whistling Thrush",
      confidence: 0.91,
      secondaryPrediction: { species: "Forest Owlet", confidence: 0.05 },
      embeddingDistance: 0.12,
      scenePreset: "owlet-night",
      boundingBoxes: [{ label: "M. horsfieldii", confidence: 0.91, x: 42, y: 31, w: 19, h: 33 }],
    },
  },
  {
    id: "obs-1002",
    code: "WS-2026-1041",
    timestamp: "2026-12-23T04:42:00Z",
    hourOfDay: 4,
    stationId: "STN-CF04",
    stationName: "Moss Ravine Array",
    habitat: "Cloud Forest",
    coordinates: [10.4189, 76.9412],
    modality: "multimodal",
    status: "unknown-pending",
    speciesCommon: "Unclassified Anuran (Cluster U-04)",
    speciesScientific: "Raorchestes sp. nov.?",
    taxon: "Unknown Taxon",
    conservationStatus: "DD",
    fusedConfidence: 0.41,
    noveltyScore: 0.89,
    agreementState: "partial",
    clusterId: "U-04",
    notes:
      "Metallic double-pulse harmonic sweep at 4.8–6.1 kHz absent from reference library. Visual shows translucent dorsal stripe.",
    audio: {
      clipName: "cf04_20261223_0442.wav",
      durationSec: 4.8,
      sampleRateHz: 48000,
      peakFreqHz: 5340,
      freqRangeHz: [4200, 6800],
      snrDb: 15.2,
      callPattern: "Sweep",
      topPrediction: "Unknown Anuran U-04",
      confidence: 0.39,
      secondaryPrediction: { species: "Night Bush Frog", confidence: 0.28 },
      embeddingDistance: 0.88,
      harmonics: [4280, 5340, 6410],
    },
    vision: {
      imageName: "cf04_img_3319.jpg",
      cameraModel: "Bushnell Core DS-4K",
      lighting: "Overcast Mist",
      resolution: "2560x1440",
      temperatureC: 13.8,
      topPrediction: "Unknown Anuran U-04",
      confidence: 0.44,
      secondaryPrediction: { species: "Night Bush Frog", confidence: 0.29 },
      embeddingDistance: 0.84,
      scenePreset: "unknown-silhouette",
      boundingBoxes: [{ label: "Novel Candidate (U-04)", confidence: 0.44, x: 37, y: 44, w: 26, h: 28 }],
    },
  },
  {
    id: "obs-1003",
    code: "WS-2026-1040",
    timestamp: "2026-12-23T03:18:00Z",
    hourOfDay: 3,
    stationId: "STN-AR03",
    stationName: "High Saddle Trail",
    habitat: "Alpine Ridge",
    coordinates: [10.451, 76.9124],
    modality: "multimodal",
    status: "auto-identified",
    speciesCommon: "Clouded Leopard",
    speciesScientific: "Neofelis nebulosa",
    taxon: "Mammal",
    conservationStatus: "VU",
    fusedConfidence: 0.92,
    noveltyScore: 0.14,
    agreementState: "agree",
    notes: "Low contact growl paired with clear lateral rosette pattern on IR ridge trap.",
    audio: {
      clipName: "ar03_20261223_0318.wav",
      durationSec: 5.2,
      sampleRateHz: 48000,
      peakFreqHz: 410,
      freqRangeHz: [140, 1180],
      snrDb: 12.9,
      callPattern: "Low Pulse",
      topPrediction: "Clouded Leopard",
      confidence: 0.84,
      secondaryPrediction: { species: "Red Fox", confidence: 0.09 },
      embeddingDistance: 0.17,
      harmonics: [210, 410, 820],
    },
    vision: {
      imageName: "ar03_img_5920.jpg",
      cameraModel: "Reconyx HyperFire 2",
      lighting: "Infrared Night",
      resolution: "1920x1080",
      temperatureC: 7.4,
      topPrediction: "Clouded Leopard",
      confidence: 0.94,
      secondaryPrediction: { species: "Nilgiri Marten", confidence: 0.03 },
      embeddingDistance: 0.12,
      scenePreset: "leopard-ridge",
      boundingBoxes: [{ label: "N. nebulosa", confidence: 0.94, x: 24, y: 38, w: 48, h: 36 }],
    },
  },
  {
    id: "obs-1004",
    code: "WS-2026-1039",
    timestamp: "2026-12-23T06:50:00Z",
    hourOfDay: 6,
    stationId: "STN-LC05",
    stationName: "Emergent Crown Tower",
    habitat: "Lowland Canopy",
    coordinates: [10.3982, 76.9605],
    modality: "multimodal",
    status: "verified",
    speciesCommon: "Great Hornbill",
    speciesScientific: "Buceros bicornis",
    taxon: "Bird",
    conservationStatus: "VU",
    fusedConfidence: 0.98,
    noveltyScore: 0.05,
    agreementState: "agree",
    notes: "Wing-beat whoosh and resonant bark matched unmistakable casque silhouette.",
    audio: {
      clipName: "lc05_20261223_0650.wav",
      durationSec: 7.1,
      sampleRateHz: 48000,
      peakFreqHz: 980,
      freqRangeHz: [320, 2100],
      snrDb: 21.3,
      callPattern: "Bark",
      topPrediction: "Great Hornbill",
      confidence: 0.96,
      secondaryPrediction: { species: "Lion-Tailed Macaque", confidence: 0.02 },
      embeddingDistance: 0.06,
      harmonics: [480, 980, 1480, 1960],
    },
    vision: {
      imageName: "lc05_img_9102.jpg",
      cameraModel: "Sony A7R Canopy Rig",
      lighting: "Daylight",
      resolution: "3840x2160",
      temperatureC: 21.5,
      topPrediction: "Great Hornbill",
      confidence: 0.95,
      secondaryPrediction: { species: "Malabar Giant Squirrel", confidence: 0.02 },
      embeddingDistance: 0.07,
      scenePreset: "hornbill-canopy",
      boundingBoxes: [{ label: "B. bicornis", confidence: 0.95, x: 32, y: 20, w: 34, h: 42 }],
    },
  },
  {
    id: "obs-1005",
    code: "WS-2026-1038",
    timestamp: "2026-12-23T01:22:00Z",
    hourOfDay: 1,
    stationId: "STN-SE08",
    stationName: "Waterhole South",
    habitat: "Savanna Edge",
    coordinates: [10.3612, 77.0112],
    modality: "multimodal",
    status: "auto-identified",
    speciesCommon: "Indian Pangolin",
    speciesScientific: "Manis crassicaudata",
    taxon: "Mammal",
    conservationStatus: "EN",
    fusedConfidence: 0.87,
    noveltyScore: 0.22,
    agreementState: "conflict",
    notes:
      "Audio picked up nocturnal insect-foraging rustle (low confidence); IR camera resolved overlapping scales clearly. Fusion favored visual modality.",
    audio: {
      clipName: "se08_20261223_0122.wav",
      durationSec: 6.0,
      sampleRateHz: 48000,
      peakFreqHz: 1850,
      freqRangeHz: [600, 3400],
      snrDb: 8.1,
      callPattern: "Click Train",
      topPrediction: "Spotted Deer",
      confidence: 0.42,
      secondaryPrediction: { species: "Indian Pangolin", confidence: 0.37 },
      embeddingDistance: 0.41,
      harmonics: [920, 1850, 2780],
    },
    vision: {
      imageName: "se08_img_4018.jpg",
      cameraModel: "Reconyx HyperFire 2",
      lighting: "Infrared Night",
      resolution: "1920x1080",
      temperatureC: 17.6,
      topPrediction: "Indian Pangolin",
      confidence: 0.93,
      secondaryPrediction: { species: "Red Fox", confidence: 0.03 },
      embeddingDistance: 0.14,
      scenePreset: "pangolin-night",
      boundingBoxes: [{ label: "M. crassicaudata", confidence: 0.93, x: 28, y: 47, w: 42, h: 27 }],
    },
  },
  {
    id: "obs-1006",
    code: "WS-2026-1037",
    timestamp: "2026-12-22T18:35:00Z",
    hourOfDay: 18,
    stationId: "STN-RW02",
    stationName: "Estuary Bend Cam",
    habitat: "River Wetland",
    coordinates: [10.4094, 76.9822],
    modality: "multimodal",
    status: "verified",
    speciesCommon: "Smooth-Coated Otter",
    speciesScientific: "Lutrogale perspicillata",
    taxon: "Mammal",
    conservationStatus: "VU",
    fusedConfidence: 0.94,
    noveltyScore: 0.09,
    agreementState: "agree",
    notes: "Playful raft chirps synchronized with two individuals entering shallow bank.",
    audio: {
      clipName: "rw02_20261222_1835.wav",
      durationSec: 8.2,
      sampleRateHz: 48000,
      peakFreqHz: 3120,
      freqRangeHz: [1800, 5200],
      snrDb: 16.4,
      callPattern: "Trill",
      topPrediction: "Smooth-Coated Otter",
      confidence: 0.9,
      secondaryPrediction: { species: "Malabar Whistling Thrush", confidence: 0.06 },
      embeddingDistance: 0.13,
      harmonics: [1650, 3120, 4420],
    },
    vision: {
      imageName: "rw02_img_7211.jpg",
      cameraModel: "Browning Spec Ops Edge",
      lighting: "Dusk",
      resolution: "1920x1080",
      temperatureC: 22.1,
      topPrediction: "Smooth-Coated Otter",
      confidence: 0.92,
      secondaryPrediction: { species: "Nilgiri Marten", confidence: 0.04 },
      embeddingDistance: 0.1,
      scenePreset: "otter-wetland",
      boundingBoxes: [
        { label: "L. perspicillata", confidence: 0.92, x: 20, y: 48, w: 30, h: 24 },
        { label: "L. perspicillata", confidence: 0.85, x: 52, y: 52, w: 22, h: 19 },
      ],
    },
  },
  {
    id: "obs-1007",
    code: "WS-2026-1036",
    timestamp: "2026-12-22T22:14:00Z",
    hourOfDay: 22,
    stationId: "STN-RW07",
    stationName: "Reed Marsh Mic",
    habitat: "River Wetland",
    coordinates: [10.4112, 76.989],
    modality: "audio",
    status: "unknown-pending",
    speciesCommon: "Unclassified Nocturnal Bird (Cluster U-09)",
    speciesScientific: "Caprimulgiformes indet.",
    taxon: "Unknown Taxon",
    conservationStatus: "DD",
    fusedConfidence: 0.34,
    noveltyScore: 0.93,
    agreementState: "single-modal",
    clusterId: "U-09",
    notes:
      "Repeating syncopated 3-note hollow pulse every 4.2s with zero matches >0.35 in regional acoustic index.",
    audio: {
      clipName: "rw07_20261222_2214.wav",
      durationSec: 9.6,
      sampleRateHz: 48000,
      peakFreqHz: 1120,
      freqRangeHz: [680, 1890],
      snrDb: 19.7,
      callPattern: "Low Pulse",
      topPrediction: "Unknown Avian U-09",
      confidence: 0.34,
      secondaryPrediction: { species: "Forest Owlet", confidence: 0.21 },
      embeddingDistance: 0.93,
      harmonics: [710, 1120, 1580],
    },
  },
  {
    id: "obs-1008",
    code: "WS-2026-1035",
    timestamp: "2026-12-22T11:08:00Z",
    hourOfDay: 11,
    stationId: "STN-LC05",
    stationName: "Emergent Crown Tower",
    habitat: "Lowland Canopy",
    coordinates: [10.3982, 76.9605],
    modality: "multimodal",
    status: "verified",
    speciesCommon: "Lion-Tailed Macaque",
    speciesScientific: "Macaca silenus",
    taxon: "Mammal",
    conservationStatus: "EN",
    fusedConfidence: 0.95,
    noveltyScore: 0.06,
    agreementState: "agree",
    notes: "Troop of 6 foraging in fig canopy; contact whoops corroborated by facial mane detection.",
    audio: {
      clipName: "lc05_20261222_1108.wav",
      durationSec: 5.5,
      sampleRateHz: 48000,
      peakFreqHz: 1640,
      freqRangeHz: [700, 3200],
      snrDb: 17.8,
      callPattern: "Chorus",
      topPrediction: "Lion-Tailed Macaque",
      confidence: 0.91,
      secondaryPrediction: { species: "Great Hornbill", confidence: 0.05 },
      embeddingDistance: 0.09,
      harmonics: [820, 1640, 2460],
    },
    vision: {
      imageName: "lc05_img_9021.jpg",
      cameraModel: "Sony A7R Canopy Rig",
      lighting: "Daylight",
      resolution: "3840x2160",
      temperatureC: 25.4,
      topPrediction: "Lion-Tailed Macaque",
      confidence: 0.96,
      secondaryPrediction: { species: "Malabar Giant Squirrel", confidence: 0.02 },
      embeddingDistance: 0.06,
      scenePreset: "macaque-canopy",
      boundingBoxes: [
        { label: "M. silenus", confidence: 0.96, x: 26, y: 26, w: 28, h: 42 },
        { label: "M. silenus", confidence: 0.89, x: 58, y: 34, w: 22, h: 32 },
      ],
    },
  },
  {
    id: "obs-1009",
    code: "WS-2026-1034",
    timestamp: "2026-12-22T20:05:00Z",
    hourOfDay: 20,
    stationId: "STN-CF01",
    stationName: "Misty Crest Node",
    habitat: "Cloud Forest",
    coordinates: [10.4214, 76.9381],
    modality: "audio",
    status: "auto-identified",
    speciesCommon: "Night Bush Frog",
    speciesScientific: "Raorchestes akroparallagi",
    taxon: "Amphibian",
    conservationStatus: "LC",
    fusedConfidence: 0.89,
    noveltyScore: 0.16,
    agreementState: "single-modal",
    notes: "High-density monsoon-edge chorus logged across 12-minute acoustic window.",
    audio: {
      clipName: "cf01_20261222_2005.wav",
      durationSec: 6.0,
      sampleRateHz: 48000,
      peakFreqHz: 4180,
      freqRangeHz: [3200, 5600],
      snrDb: 14.9,
      callPattern: "Chorus",
      topPrediction: "Night Bush Frog",
      confidence: 0.89,
      secondaryPrediction: { species: "Unknown Anuran U-04", confidence: 0.07 },
      embeddingDistance: 0.16,
      harmonics: [3400, 4180, 5120],
    },
  },
  {
    id: "obs-1010",
    code: "WS-2026-1033",
    timestamp: "2026-12-22T07:28:00Z",
    hourOfDay: 7,
    stationId: "STN-SE02",
    stationName: "Acacia Corridor",
    habitat: "Savanna Edge",
    coordinates: [10.3544, 77.0021],
    modality: "vision",
    status: "verified",
    speciesCommon: "Spotted Deer",
    speciesScientific: "Axis axis",
    taxon: "Mammal",
    conservationStatus: "LC",
    fusedConfidence: 0.97,
    noveltyScore: 0.04,
    agreementState: "single-modal",
    notes: "Herd of 4 grazing near northern acacia edge. Audio node offline for battery swap.",
    vision: {
      imageName: "se02_img_1194.jpg",
      cameraModel: "Browning Spec Ops Edge",
      lighting: "Daylight",
      resolution: "1920x1080",
      temperatureC: 23.8,
      topPrediction: "Spotted Deer",
      confidence: 0.97,
      secondaryPrediction: { species: "Red Fox", confidence: 0.01 },
      embeddingDistance: 0.05,
      scenePreset: "deer-meadow",
      boundingBoxes: [
        { label: "A. axis", confidence: 0.97, x: 22, y: 36, w: 30, h: 38 },
        { label: "A. axis", confidence: 0.91, x: 56, y: 41, w: 24, h: 31 },
      ],
    },
  },
  {
    id: "obs-1011",
    code: "WS-2026-1032",
    timestamp: "2026-12-21T23:41:00Z",
    hourOfDay: 23,
    stationId: "STN-AR03",
    stationName: "High Saddle Trail",
    habitat: "Alpine Ridge",
    coordinates: [10.451, 76.9124],
    modality: "multimodal",
    status: "unknown-pending",
    speciesCommon: "Unclassified Mustelid (Cluster U-12)",
    speciesScientific: "Martes sp.?",
    taxon: "Unknown Taxon",
    conservationStatus: "DD",
    fusedConfidence: 0.46,
    noveltyScore: 0.82,
    agreementState: "conflict",
    clusterId: "U-12",
    notes:
      "Elongated body proportion exceeds Nilgiri Marten reference envelope; pale throat band atypical. Vocalization chittering.",
    audio: {
      clipName: "ar03_20261221_2341.wav",
      durationSec: 4.1,
      sampleRateHz: 48000,
      peakFreqHz: 2940,
      freqRangeHz: [1900, 4600],
      snrDb: 11.4,
      callPattern: "Trill",
      topPrediction: "Nilgiri Marten",
      confidence: 0.56,
      secondaryPrediction: { species: "Unknown Mustelid U-12", confidence: 0.38 },
      embeddingDistance: 0.69,
      harmonics: [1980, 2940, 4120],
    },
    vision: {
      imageName: "ar03_img_5898.jpg",
      cameraModel: "Reconyx HyperFire 2",
      lighting: "Infrared Night",
      resolution: "1920x1080",
      temperatureC: 6.1,
      topPrediction: "Unknown Mustelid U-12",
      confidence: 0.37,
      secondaryPrediction: { species: "Nilgiri Marten", confidence: 0.33 },
      embeddingDistance: 0.86,
      scenePreset: "unknown-silhouette",
      boundingBoxes: [{ label: "Novel Candidate (U-12)", confidence: 0.37, x: 30, y: 40, w: 40, h: 29 }],
    },
  },
  {
    id: "obs-1012",
    code: "WS-2026-1031",
    timestamp: "2026-12-21T16:12:00Z",
    hourOfDay: 16,
    stationId: "STN-AR03",
    stationName: "High Saddle Trail",
    habitat: "Alpine Ridge",
    coordinates: [10.451, 76.9124],
    modality: "multimodal",
    status: "verified",
    speciesCommon: "Red Fox",
    speciesScientific: "Vulpes vulpes",
    taxon: "Mammal",
    conservationStatus: "LC",
    fusedConfidence: 0.91,
    noveltyScore: 0.12,
    agreementState: "agree",
    notes: "Brief bark sequence followed by solitary ridge crossing in golden-hour light.",
    audio: {
      clipName: "ar03_20261221_1612.wav",
      durationSec: 3.9,
      sampleRateHz: 48000,
      peakFreqHz: 1520,
      freqRangeHz: [620, 2900],
      snrDb: 13.7,
      callPattern: "Bark",
      topPrediction: "Red Fox",
      confidence: 0.87,
      secondaryPrediction: { species: "Spotted Deer", confidence: 0.06 },
      embeddingDistance: 0.15,
      harmonics: [760, 1520, 2280],
    },
    vision: {
      imageName: "ar03_img_5812.jpg",
      cameraModel: "Reconyx HyperFire 2",
      lighting: "Daylight",
      resolution: "1920x1080",
      temperatureC: 12.9,
      topPrediction: "Red Fox",
      confidence: 0.92,
      secondaryPrediction: { species: "Nilgiri Marten", confidence: 0.04 },
      embeddingDistance: 0.11,
      scenePreset: "fox-ridge",
      boundingBoxes: [{ label: "V. vulpes", confidence: 0.92, x: 35, y: 39, w: 34, h: 31 }],
    },
  },
  {
    id: "obs-1013",
    code: "WS-2026-1030",
    timestamp: "2026-12-21T02:18:00Z",
    hourOfDay: 2,
    stationId: "STN-CF04",
    stationName: "Moss Ravine Array",
    habitat: "Cloud Forest",
    coordinates: [10.4189, 76.9412],
    modality: "multimodal",
    status: "novel-confirmed",
    speciesCommon: "Cryptic Bush Frog (Candidate U-04)",
    speciesScientific: "Raorchestes cf. ravinsis",
    taxon: "Unknown Taxon",
    conservationStatus: "DD",
    fusedConfidence: 0.38,
    noveltyScore: 0.91,
    agreementState: "agree",
    clusterId: "U-04",
    reviewedBy: "Dr. A. Nair",
    reviewedAt: "2026-12-22T09:10:00Z",
    notes: "Second independent capture matching U-04 acoustic fingerprint. Escalated for field specimen confirmation.",
    audio: {
      clipName: "cf04_20261221_0218.wav",
      durationSec: 5.1,
      sampleRateHz: 48000,
      peakFreqHz: 5410,
      freqRangeHz: [4300, 6750],
      snrDb: 16.0,
      callPattern: "Sweep",
      topPrediction: "Unknown Anuran U-04",
      confidence: 0.36,
      secondaryPrediction: { species: "Night Bush Frog", confidence: 0.25 },
      embeddingDistance: 0.91,
      harmonics: [4350, 5410, 6490],
    },
    vision: {
      imageName: "cf04_img_3290.jpg",
      cameraModel: "Bushnell Core DS-4K",
      lighting: "Overcast Mist",
      resolution: "2560x1440",
      temperatureC: 13.1,
      topPrediction: "Unknown Anuran U-04",
      confidence: 0.41,
      secondaryPrediction: { species: "Night Bush Frog", confidence: 0.24 },
      embeddingDistance: 0.87,
      scenePreset: "frog-mist",
      boundingBoxes: [{ label: "U-04 Confirmed", confidence: 0.41, x: 40, y: 46, w: 22, h: 22 }],
    },
  },
  {
    id: "obs-1014",
    code: "WS-2026-1029",
    timestamp: "2026-12-20T19:47:00Z",
    hourOfDay: 19,
    stationId: "STN-SE08",
    stationName: "Waterhole South",
    habitat: "Savanna Edge",
    coordinates: [10.3612, 77.0112],
    modality: "multimodal",
    status: "auto-identified",
    speciesCommon: "Forest Owlet",
    speciesScientific: "Athene blewitti",
    taxon: "Bird",
    conservationStatus: "EN",
    fusedConfidence: 0.86,
    noveltyScore: 0.19,
    agreementState: "partial",
    notes: "Partial branch occlusion lowered camera score to 0.72; crisp whistle lifted fused score to 0.86.",
    audio: {
      clipName: "se08_20261220_1947.wav",
      durationSec: 6.2,
      sampleRateHz: 48000,
      peakFreqHz: 2050,
      freqRangeHz: [1300, 3100],
      snrDb: 17.1,
      callPattern: "Whistle",
      topPrediction: "Forest Owlet",
      confidence: 0.91,
      secondaryPrediction: { species: "Malabar Whistling Thrush", confidence: 0.05 },
      embeddingDistance: 0.13,
      harmonics: [1380, 2050, 2750],
    },
    vision: {
      imageName: "se08_img_3988.jpg",
      cameraModel: "Reconyx HyperFire 2",
      lighting: "Dusk",
      resolution: "1920x1080",
      temperatureC: 19.4,
      topPrediction: "Forest Owlet",
      confidence: 0.72,
      secondaryPrediction: { species: "Malabar Whistling Thrush", confidence: 0.19 },
      embeddingDistance: 0.24,
      scenePreset: "owlet-night",
      boundingBoxes: [{ label: "A. blewitti", confidence: 0.72, x: 45, y: 28, w: 20, h: 30 }],
    },
  },
];

export const DAILY_DETECTION_TREND = [
  { date: "Dec 10", audio: 42, vision: 35, multimodal: 61, unknown: 2 },
  { date: "Dec 11", audio: 48, vision: 31, multimodal: 67, unknown: 1 },
  { date: "Dec 12", audio: 53, vision: 39, multimodal: 72, unknown: 3 },
  { date: "Dec 13", audio: 46, vision: 44, multimodal: 69, unknown: 2 },
  { date: "Dec 14", audio: 61, vision: 48, multimodal: 78, unknown: 4 },
  { date: "Dec 15", audio: 55, vision: 42, multimodal: 74, unknown: 2 },
  { date: "Dec 16", audio: 58, vision: 46, multimodal: 81, unknown: 3 },
  { date: "Dec 17", audio: 64, vision: 51, multimodal: 86, unknown: 1 },
  { date: "Dec 18", audio: 69, vision: 49, multimodal: 92, unknown: 3 },
  { date: "Dec 19", audio: 62, vision: 54, multimodal: 88, unknown: 2 },
  { date: "Dec 20", audio: 71, vision: 52, multimodal: 95, unknown: 4 },
  { date: "Dec 21", audio: 68, vision: 57, multimodal: 98, unknown: 3 },
  { date: "Dec 22", audio: 74, vision: 60, multimodal: 104, unknown: 5 },
  { date: "Dec 23", audio: 79, vision: 63, multimodal: 112, unknown: 3 },
];

export const DIURNAL_ACTIVITY = [
  { hour: "00h", mammals: 18, birds: 4, amphibians: 24 },
  { hour: "02h", mammals: 22, birds: 3, amphibians: 28 },
  { hour: "04h", mammals: 19, birds: 12, amphibians: 20 },
  { hour: "06h", mammals: 14, birds: 34, amphibians: 8 },
  { hour: "08h", mammals: 9, birds: 28, amphibians: 3 },
  { hour: "10h", mammals: 7, birds: 22, amphibians: 2 },
  { hour: "12h", mammals: 5, birds: 15, amphibians: 2 },
  { hour: "14h", mammals: 6, birds: 18, amphibians: 3 },
  { hour: "16h", mammals: 12, birds: 26, amphibians: 7 },
  { hour: "18h", mammals: 21, birds: 29, amphibians: 16 },
  { hour: "20h", mammals: 25, birds: 10, amphibians: 26 },
  { hour: "22h", mammals: 20, birds: 6, amphibians: 29 },
];

export function computeFusedConfidence(
  obs: WildlifeObservation,
  audioWeight: number,
): { score: number; favoredModality: "audio" | "vision" | "balanced"; predicted: string } {
  const visionWeight = 1 - audioWeight;
  if (obs.audio && obs.vision) {
    // Boost slightly when both modalities agree on top species
    const agreeBonus = obs.audio.topPrediction === obs.vision.topPrediction ? 0.045 : 0;
    const raw = obs.audio.confidence * audioWeight + obs.vision.confidence * visionWeight + agreeBonus;
    const score = Math.min(0.99, Math.max(0.05, raw));
    const audioContrib = obs.audio.confidence * audioWeight;
    const visionContrib = obs.vision.confidence * visionWeight;
    const favoredModality =
      Math.abs(audioContrib - visionContrib) < 0.05
        ? "balanced"
        : audioContrib > visionContrib
          ? "audio"
          : "vision";
    const predicted =
      obs.audio.topPrediction === obs.vision.topPrediction
        ? obs.audio.topPrediction
        : audioContrib >= visionContrib
          ? obs.audio.topPrediction
          : obs.vision.topPrediction;
    return { score, favoredModality, predicted };
  }
  if (obs.audio) {
    return {
      score: obs.audio.confidence,
      favoredModality: "audio",
      predicted: obs.audio.topPrediction,
    };
  }
  if (obs.vision) {
    return {
      score: obs.vision.confidence,
      favoredModality: "vision",
      predicted: obs.vision.topPrediction,
    };
  }
  return { score: obs.fusedConfidence, favoredModality: "balanced", predicted: obs.speciesCommon };
}
