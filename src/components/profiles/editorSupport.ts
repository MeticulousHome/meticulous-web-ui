import type { Profile } from "@meticulous-home/espresso-profile";
import { PROFILE_EDITOR_AVAILABLE } from "virtual:meticulous-profile-editor";
import type { LeverCapability } from "../../lib/leverCapability";
import type { PourOverProfile } from "../../lib/pourOver";

export { PROFILE_EDITOR_AVAILABLE };

export type ProfileEditorRequest =
  | { method: "espresso"; profile: Profile; isNew?: boolean }
  | { method: "pour_over"; profile: PourOverProfile; isNew?: boolean };

export interface ProfileEditorSaveResult {
  ok: boolean;
  error?: string;
}

export interface ProfileEditorSlotProps {
  request: ProfileEditorRequest | null;
  leverCapability: LeverCapability;
  onClose: () => void;
  onSaveEspresso: (
    profile: Profile,
    andLoad: boolean,
  ) => Promise<ProfileEditorSaveResult>;
  onSavePourOver: (
    profile: PourOverProfile,
  ) => Promise<ProfileEditorSaveResult>;
  onToast?: (message: string, tone: "success" | "error" | "info") => void;
}

const newUuid = () =>
  typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `local-${Date.now()}-${Math.random().toString(36).slice(2)}`;

export function createBlankEspressoProfile(): Profile {
  return {
    name: "New Espresso Profile",
    id: newUuid(),
    author: "Local",
    author_id: "00000000-0000-0000-0000-000000000000",
    previous_authors: [],
    temperature: 90.5,
    final_weight: 40,
    variables: [],
    stages: [
      {
        name: "Infusion",
        key: "infusion_1",
        type: "pressure",
        dynamics: {
          points: [
            [0, 0],
            [4, 6],
            [25, 4.5],
          ],
          over: "time",
          interpolation: "curve",
        },
        exit_triggers: [
          { type: "time", value: 25, relative: true, comparison: ">=" },
        ],
        limits: [{ type: "flow", value: 10 }],
      },
    ],
  };
}

export function createBlankPourOverProfile(): PourOverProfile {
  return {
    version: 1,
    brew_type: "pour_over",
    id: newUuid(),
    name: "New Pour-Over Profile",
    author: "Local",
    author_id: "00000000-0000-0000-0000-000000000000",
    recipe: {
      coffee_dose_g: 15,
      total_water_g: 250,
      water_temperature_c: 93,
      target_total_time_s: 180,
      brewer: { name: "Hario V60", size: "02" },
      filter: { name: "Hario V60 02 Paper" },
    },
    stages: [
      {
        key: "bloom",
        name: "Bloom",
        starts_at_s: 0,
        pour: {
          water_g: 50,
          duration_s: 10,
          target_cumulative_water_g: 50,
          flow_rate_g_s: 5,
          pattern: "spiral_out",
        },
      },
      {
        key: "pour_2",
        name: "Main Pour",
        starts_at_s: 45,
        pour: {
          water_g: 100,
          duration_s: 20,
          target_cumulative_water_g: 150,
          flow_rate_g_s: 5,
          pattern: "spiral_out",
        },
      },
      {
        key: "pour_3",
        name: "Final Pour",
        starts_at_s: 95,
        pour: {
          water_g: 100,
          duration_s: 20,
          target_cumulative_water_g: 250,
          flow_rate_g_s: 5,
          pattern: "center",
        },
      },
    ],
  };
}
