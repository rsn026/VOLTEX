export type AdKind = "adsense" | "interstitial" | "rewarded";

export const AD_TUNING = {
  showChance: 0.7,
  skipDelaySeconds: 5,
  rewardedBonusCredits: 50,
  weights: {
    adsense: 0.4,
    interstitial: 0.4,
    rewarded: 0.2,
  } as Record<AdKind, number>,
};

export function shouldShowAd(): boolean {
  return Math.random() < AD_TUNING.showChance;
}

export function pickAdKind(): AdKind {
  const entries = Object.entries(AD_TUNING.weights) as [AdKind, number][];
  const total = entries.reduce((s, [, w]) => s + w, 0);
  let r = Math.random() * total;
  for (const [kind, w] of entries) {
    r -= w;
    if (r <= 0) return kind;
  }
  return entries[0][0];
}
