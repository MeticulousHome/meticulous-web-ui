import { formatApiErrorData, type PourOverProfile } from "../lib/pourOver";

const parseJsonSafe = async (response: Response): Promise<unknown> => {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
};

const requestJson = async <T>(
  url: string,
  init?: RequestInit,
  fallbackError = "Request failed",
): Promise<T> => {
  const response = await fetch(url, {
    headers: {
      Accept: "application/json",
      ...init?.headers,
    },
    ...init,
  });
  const data = await parseJsonSafe(response);
  if (!response.ok) {
    throw new Error(
      formatApiErrorData(data, `${fallbackError} (${response.status})`) ??
        fallbackError,
    );
  }
  return data as T;
};

export const fetchPourOverProfiles = async (
  machineUrl: string,
): Promise<PourOverProfile[]> => {
  const data = await requestJson<{ profiles?: PourOverProfile[] }>(
    `${machineUrl}/api/v1/pour-over/profile/list`,
    undefined,
    "Couldn't load Pour Over profiles",
  );
  return Array.isArray(data?.profiles) ? data.profiles : [];
};

export const fetchPourOverProfile = (
  machineUrl: string,
  id: string,
  includeImage = true,
): Promise<PourOverProfile> =>
  requestJson<PourOverProfile>(
    `${machineUrl}/api/v1/pour-over/profile/get/${encodeURIComponent(id)}?include_image=${includeImage ? "true" : "false"}`,
    undefined,
    "Couldn't load Pour Over profile",
  );

export const deletePourOverProfile = (
  machineUrl: string,
  id: string,
): Promise<{ profile: PourOverProfile; change_id: string }> =>
  requestJson<{ profile: PourOverProfile; change_id: string }>(
    `${machineUrl}/api/v1/pour-over/profile/delete/${encodeURIComponent(id)}`,
    { method: "DELETE" },
    "Couldn't delete Pour Over profile",
  );
