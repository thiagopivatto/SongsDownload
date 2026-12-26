export type MatchEvidence = {
  isrcExact?: boolean;
  musicbrainzIdExact?: boolean;
  fingerprintStrong?: boolean;
  titleMatch?: boolean;
  artistMatch?: boolean;
  albumMatch?: boolean;
  durationClose?: boolean;
};

export function scoreMatchConfidence(evidence: MatchEvidence): {
  score: number;
  label: "very_high" | "high" | "moderate" | "low";
} {
  if (evidence.isrcExact || evidence.musicbrainzIdExact) {
    return { score: 0.98, label: "very_high" };
  }
  if (evidence.fingerprintStrong) {
    return { score: 0.9, label: "high" };
  }
  const parts = [
    evidence.titleMatch,
    evidence.artistMatch,
    evidence.albumMatch,
    evidence.durationClose,
  ].filter(Boolean).length;
  if (parts >= 4) return { score: 0.82, label: "high" };
  if (parts === 3) return { score: 0.68, label: "moderate" };
  if (evidence.titleMatch && evidence.artistMatch) return { score: 0.6, label: "moderate" };
  if (evidence.titleMatch) return { score: 0.35, label: "low" };
  return { score: 0.15, label: "low" };
}

export function canAutoApply(score: number, ambiguous: boolean): boolean {
  return score >= 0.9 && !ambiguous;
}
