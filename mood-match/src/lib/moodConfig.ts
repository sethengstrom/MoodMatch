export type MoodId =
  | "relaxed"
  | "social"
  | "creative"
  | "sleepy"
  | "focused"
  | "energetic";

export interface CannabinoidProfile {
  THC: number;
  CBD: number;
  CBN: number;
  CBG: number;
  THCv: number;
}

export interface MoodConfig {
  id: MoodId;
  label: string;
  description: string;
  emoji: string;
  profile: CannabinoidProfile;
}

// Max 3 cannabinoids per profile, values rounded to nearest 10%
// Uses simple ratios: 1:1, 1:2, 2:1, 3:1, etc.
export const MOODS: MoodConfig[] = [
  {
    id: "relaxed",
    label: "Relaxed",
    description: "Unwind and de-stress without heavy intoxication",
    emoji: "🌿",
    profile: { THC: 20, CBD: 80, CBN: 0, CBG: 0, THCv: 0 },
  },
  {
    id: "social",
    label: "Social",
    description: "Mild euphoria, easy conversation, reduced anxiety",
    emoji: "💬",
    profile: { THC: 50, CBD: 50, CBN: 0, CBG: 0, THCv: 0 },
  },
  {
    id: "creative",
    label: "Creative",
    description: "Flow state, ideas, artistic inspiration",
    emoji: "🎨",
    profile: { THC: 70, CBD: 0, CBN: 0, CBG: 30, THCv: 0 },
  },
  {
    id: "sleepy",
    label: "Sleepy",
    description: "Wind down, rest, drift off peacefully",
    emoji: "😴",
    profile: { THC: 20, CBD: 40, CBN: 40, CBG: 0, THCv: 0 },
  },
  {
    id: "focused",
    label: "Focused",
    description: "Mental clarity, concentration, alertness",
    emoji: "🎯",
    profile: { THC: 0, CBD: 0, CBN: 0, CBG: 50, THCv: 50 },
  },
  {
    id: "energetic",
    label: "Energetic",
    description: "Uplifted, motivated, daytime buzz",
    emoji: "⚡",
    profile: { THC: 0, CBD: 0, CBN: 0, CBG: 30, THCv: 70 },
  },
];

export const CANNABINOID_LABELS: Record<keyof CannabinoidProfile, string> = {
  THC: "THC",
  CBD: "CBD",
  CBN: "CBN",
  CBG: "CBG",
  THCv: "THCv",
};

export function getMoodById(id: MoodId): MoodConfig | undefined {
  return MOODS.find((m) => m.id === id);
}

/** Round to nearest 10 */
function roundTo10(n: number): number {
  return Math.round(n / 10) * 10;
}

/** Simplify profile: max 3 cannabinoids, rounded to nearest 10% */
export function simplifyProfile(profile: CannabinoidProfile): CannabinoidProfile {
  const keys: (keyof CannabinoidProfile)[] = [
    "THC",
    "CBD",
    "CBN",
    "CBG",
    "THCv",
  ];
  const entries = keys
    .map((key) => ({ key, value: profile[key] ?? 0 }))
    .filter((e) => e.value > 0)
    .sort((a, b) => b.value - a.value)
    .slice(0, 3);

  const result: CannabinoidProfile = {
    THC: 0,
    CBD: 0,
    CBN: 0,
    CBG: 0,
    THCv: 0,
  };

  if (entries.length === 0) return result;

  const rounded = entries.map((e) => ({
    key: e.key,
    value: roundTo10(e.value),
  }));
  const total = rounded.reduce((sum, e) => sum + e.value, 0);
  const diff = 100 - total;

  for (const { key, value } of rounded) {
    result[key] = value;
  }
  if (diff !== 0 && rounded.length > 0) {
    const adjustKey = rounded[0]!.key;
    result[adjustKey] = Math.max(0, Math.min(100, result[adjustKey]! + diff));
  }

  return result;
}

/** Blend multiple mood profiles into one, simplified (max 3 cannabinoids, rounded to 10%) */
export function blendProfiles(
  profiles: CannabinoidProfile[]
): CannabinoidProfile {
  if (profiles.length === 0) {
    return { THC: 0, CBD: 0, CBN: 0, CBG: 0, THCv: 0 };
  }
  const keys: (keyof CannabinoidProfile)[] = [
    "THC",
    "CBD",
    "CBN",
    "CBG",
    "THCv",
  ];
  const blended: CannabinoidProfile = {
    THC: 0,
    CBD: 0,
    CBN: 0,
    CBG: 0,
    THCv: 0,
  };
  for (const key of keys) {
    blended[key] =
      profiles.reduce((sum, p) => sum + (p[key] ?? 0), 0) / profiles.length;
  }
  const total = Object.values(blended).reduce((a, b) => a + b, 0);
  if (total > 0) {
    for (const key of keys) {
      blended[key] = (blended[key]! / total) * 100;
    }
  }
  return simplifyProfile(blended);
}

/** Display order for chart and ratio (left-to-right) */
export const CANNABINOID_ORDER: (keyof CannabinoidProfile)[] = [
  "THC",
  "CBD",
  "CBN",
  "CBG",
  "THCv",
];

/** Get simplified ratio numbers for each cannabinoid (e.g. [["THC", 1], ["CBD", 1]]). */
export function getProfileRatioPairs(
  profile: CannabinoidProfile
): [keyof CannabinoidProfile, number][] {
  const entries = CANNABINOID_ORDER.filter(
    (key) => (profile[key] ?? 0) > 0
  ).map((key) => [key, profile[key]!] as [keyof CannabinoidProfile, number]);

  if (entries.length === 0) return [];
  if (entries.length === 1) return [[entries[0]![0], 1]];

  const gcd = (a: number, b: number): number =>
    b === 0 ? a : gcd(b, a % b);
  const values = entries.map(([, v]) => Math.round(v));
  let g = values[0]!;
  for (let i = 1; i < values.length; i++) {
    g = gcd(g, values[i]!);
  }
  return entries.map(([key], i) => [key, values[i]! / g]);
}

/** Format profile as ratio string (e.g. "1:1 THC:CBD"). Kept for backwards compatibility. */
export function formatProfileRatio(profile: CannabinoidProfile): string {
  const pairs = getProfileRatioPairs(profile);
  if (pairs.length === 0) return "";
  if (pairs.length === 1 && pairs[0]![1] === 1)
    return `${pairs[0]![0]} dominant`;

  const ratio = pairs.map(([, v]) => v).join(":");
  const labels = pairs.map(([k]) => k).join(":");
  return `${ratio} ${labels}`;
}
