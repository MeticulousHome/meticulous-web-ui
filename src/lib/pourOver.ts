// Types and pure helpers for Meticulous Pour Over profiles (schema v1).

export type ProfileBrewType = "espresso" | "pour_over";

export type PourOverPattern =
  | "center"
  | "spiral_out"
  | "spiral_in"
  | "spiral_in_out"
  | "concentric_rings"
  | "edge"
  | "pulse"
  | "custom";

export type PourOverDirection =
  | "clockwise"
  | "counterclockwise"
  | "alternating";

export interface PourOverDisplay {
  image?: string;
  accentColor?: string;
  shortDescription?: string;
  description?: string;
}

export interface PourOverRecipe {
  coffee_dose_g: number;
  total_water_g: number;
  water_temperature_c: number;
  target_total_time_s: number;
  target_total_time_max_s?: number;
  brewer?: {
    name: string;
    size?: string;
    material?: string;
  };
  filter?: {
    name: string;
    preparation?: string;
  };
  grind?: {
    description: string;
    target_microns?: number;
    reference_grinder?: string;
    reference_setting?: string;
  };
  water?: {
    name?: string;
    total_hardness_ppm?: number;
    alkalinity_ppm?: number;
  };
  preparation?: string;
}

export interface PourOverStage {
  key: string;
  name: string;
  starts_at_s: number;
  temperature_c?: number;
  pour: {
    water_g: number;
    duration_s: number;
    target_cumulative_water_g: number;
    flow_rate_g_s: number;
    flow_range_g_s?: [number, number];
    pattern?: PourOverPattern;
    direction?: PourOverDirection;
    height_cm?: number;
  };
  note?: string;
}

export interface PourOverProfile {
  version: 1;
  brew_type: "pour_over";
  id: string;
  name: string;
  author: string;
  author_id: string;
  previous_authors?: Array<{
    name: string;
    author_id: string;
    profile_id: string;
  }>;
  display?: PourOverDisplay;
  recipe: PourOverRecipe;
  stages: PourOverStage[];
}

export const isPourOverProfile = (value: unknown): value is PourOverProfile =>
  typeof value === "object" &&
  value !== null &&
  (value as { brew_type?: unknown }).brew_type === "pour_over";

export const pourOverImageUrl = (machineUrl: string, id: string) =>
  `${machineUrl}/api/v1/pour-over/profile/image/${encodeURIComponent(id)}`;

export const sanitizeProfileFilename = (name: string) =>
  `${name.replace(/[^\w\- ]+/g, "").trim() || "profile"}.json`;

export const formatBrewTime = (seconds: number) => {
  const rounded = Math.max(0, Math.round(seconds));
  const mins = Math.floor(rounded / 60);
  const secs = rounded % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
};

export const formatBrewTimeRange = (targetS: number, maxS?: number) => {
  const start = formatBrewTime(targetS);
  if (typeof maxS === "number" && maxS > targetS) {
    return `${start}–${formatBrewTime(maxS)}`;
  }
  return start;
};

export const formatNumber = (value: number, maxDecimals = 1) =>
  Number.isInteger(value)
    ? String(value)
    : Number(value.toFixed(maxDecimals)).toString();

export const formatRatio = (doseG: number, waterG: number) => {
  if (!(doseG > 0) || !(waterG > 0)) return "—";
  return `1:${formatNumber(waterG / doseG, 1)}`;
};

const PATTERN_LABELS: Record<PourOverPattern, string> = {
  center: "Center",
  spiral_out: "Spiral out",
  spiral_in: "Spiral in",
  spiral_in_out: "Spiral in & out",
  concentric_rings: "Concentric rings",
  edge: "Edge",
  pulse: "Pulse",
  custom: "Custom",
};

export const formatPourPattern = (pattern?: string) => {
  if (!pattern) return null;
  if (pattern in PATTERN_LABELS) {
    return PATTERN_LABELS[pattern as PourOverPattern];
  }
  return pattern.replace(/_/g, " ");
};

// Formats a backend JSON error body, including Pour Over 422 validation details.
export const formatApiErrorData = (
  data: unknown,
  fallback?: string,
): string | null => {
  if (!data || typeof data !== "object") return fallback ?? null;
  const record = data as Record<string, unknown>;
  const details = Array.isArray(record.details) ? record.details : null;
  if (details && details.length > 0) {
    const first = details[0];
    if (first && typeof first === "object") {
      const path = (first as { path?: unknown }).path;
      const msg = (first as { message?: unknown }).message;
      if (typeof msg === "string" && msg) {
        const prefix =
          typeof path === "string" && path && path !== "$" ? `${path}: ` : "";
        const extra =
          details.length > 1 ? ` (+${details.length - 1} more)` : "";
        return `${prefix}${msg}${extra}`;
      }
    }
  }
  const text = record.description ?? record.message ?? record.error;
  if (typeof text === "string" && text) return text;
  return fallback ?? null;
};

export const filterPourOverProfiles = (
  profiles: PourOverProfile[],
  query: string,
) => {
  const needle = query.trim().toLowerCase();
  if (!needle) return profiles;
  return profiles.filter(
    (profile) =>
      profile.name.toLowerCase().includes(needle) ||
      profile.author?.toLowerCase().includes(needle) ||
      profile.display?.shortDescription?.toLowerCase().includes(needle) ||
      profile.recipe.brewer?.name?.toLowerCase().includes(needle),
  );
};
