import type { HighScoreData } from "./types";

const STORAGE_KEY = "void-drift-v1";

const DEFAULT_DATA: HighScoreData = {
  bestScore: 0,
  bestWave: 1,
  muted: false,
};

export function loadProgress(): HighScoreData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_DATA };
    const parsed = JSON.parse(raw) as Partial<HighScoreData>;
    return {
      bestScore: typeof parsed.bestScore === "number" ? Math.max(0, Math.round(parsed.bestScore)) : 0,
      bestWave: typeof parsed.bestWave === "number" ? Math.max(1, Math.round(parsed.bestWave)) : 1,
      muted: Boolean(parsed.muted),
    };
  } catch {
    return { ...DEFAULT_DATA };
  }
}

export function saveProgress(data: HighScoreData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota or private-browsing errors cleanly.
  }
}
