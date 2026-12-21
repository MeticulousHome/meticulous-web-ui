export const MIN_PISTON_POSITION_FIRMWARE = "0.2.24-319";

const MIN_RELEASE: readonly [number, number, number] = [0, 2, 24];
const MIN_EXTRA_COMMITS = 319;

export interface LeverCapability {
  readonly supported: boolean;
  readonly runningFirmware: string | null;
  readonly reason?: string;
}

/**
 * Check whether an ESP32 firmware string supports `over: "piston_position"`
 * displacement dynamics, matching `meticulous-backend/crates/esp/src/version.rs`.
 */
export function supportsLeverFirmware(
  firmware: string | null | undefined,
): boolean {
  if (!firmware) return false;
  const trimmed = firmware.trim().replace(/^v/i, "");
  const match = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9a-zA-Z.]+))?/.exec(trimmed);
  if (!match) return false;

  const major = Number(match[1]);
  const minor = Number(match[2]);
  const patch = Number(match[3]);
  const suffix = match[4];

  if (major !== MIN_RELEASE[0]) return major > MIN_RELEASE[0];
  if (minor !== MIN_RELEASE[1]) return minor > MIN_RELEASE[1];
  if (patch !== MIN_RELEASE[2]) return patch > MIN_RELEASE[2];

  // Equal to 0.2.24: require numeric git-describe post-release commit count >= 319.
  if (!suffix || !/^\d+$/.test(suffix)) return false;
  return Number(suffix) >= MIN_EXTRA_COMMITS;
}

export function getLeverCapability(
  firmware: string | null | undefined,
): LeverCapability {
  const runningFirmware = firmware?.trim() || null;
  if (supportsLeverFirmware(runningFirmware)) {
    return { supported: true, runningFirmware };
  }
  return {
    supported: false,
    runningFirmware,
    reason: runningFirmware
      ? `Firmware ${runningFirmware} does not support Spring Lever profiles yet (${MIN_PISTON_POSITION_FIRMWARE}+ required). You can still edit and save; update firmware to load and brew.`
      : `Spring Lever execution requires firmware ${MIN_PISTON_POSITION_FIRMWARE}+. You can still edit and save profiles.`,
  };
}
