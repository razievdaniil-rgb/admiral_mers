export const PRIVACY_KEY = "admiral-privacy-preferences-v2";
export const PRIVACY_EVENT = "admiral-privacy-change";
export const PRIVACY_SETTINGS_EVENT = "admiral-privacy-settings";
export const PREFERENCE_LIFETIME = 180 * 24 * 60 * 60 * 1000;
export type PrivacyPreference = {
  version: 2;
  maps: boolean;
  analytics: boolean;
  savedAt: number;
};

export function parsePreference(
  raw: string | null,
  now = Date.now(),
): PrivacyPreference | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw);
    return value?.version === 2 &&
      typeof value.maps === "boolean" &&
      typeof value.analytics === "boolean" &&
      Number.isFinite(value.savedAt) &&
      value.savedAt <= now &&
      now - value.savedAt < PREFERENCE_LIFETIME
      ? value
      : null;
  } catch {
    return null;
  }
}

let memory: PrivacyPreference | null = null;
export function readPreference(): PrivacyPreference | null {
  try {
    return parsePreference(localStorage.getItem(PRIVACY_KEY));
  } catch {
    return memory && parsePreference(JSON.stringify(memory));
  }
}
export function savePreference(
  maps: boolean,
  analytics = readPreference()?.analytics ?? false,
) {
  memory = { version: 2, maps, analytics, savedAt: Date.now() };
  try {
    localStorage.setItem(PRIVACY_KEY, JSON.stringify(memory));
  } catch {
    /* privacy mode */
  }
  window.dispatchEvent(new Event(PRIVACY_EVENT));
}
export function openPrivacySettings() {
  window.dispatchEvent(new Event(PRIVACY_SETTINGS_EVENT));
}
