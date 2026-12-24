import { useEffect, useRef, useState } from "react";
import { AD_TUNING, type AdKind } from "@/lib/adManager";
import { earnCredits } from "@/lib/economy";
import { toast } from "@/lib/toast";
import { Button, Panel } from "@/components/vx/ui";
import { IconCheck, IconCredits, IconRight } from "@/lib/icons";

interface AdOverlayProps {
  kind: AdKind;
  onClose: () => void;
}

const KIND_LABEL: Record<AdKind, string> = {
  adsense: "Sponsored",
  interstitial: "Sponsored",
  rewarded: "Optional reward",
};

export default function AdOverlay({ kind, onClose }: AdOverlayProps) {
  const [remaining, setRemaining] = useState(AD_TUNING.skipDelaySeconds);
  const [rewardClaimed, setRewardClaimed] = useState(false);
  const adSlotRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const start = Date.now();
    const iv = setInterval(() => {
      const elapsed = (Date.now() - start) / 1000;
      const left = Math.max(0, Math.ceil(AD_TUNING.skipDelaySeconds - elapsed));
      setRemaining(left);
      if (left <= 0) clearInterval(iv);
    }, 200);
    return () => clearInterval(iv);
  }, []);

  useEffect(() => {
    if (kind !== "adsense") return;

    /* ─────────────────────────────────────────────────────────────
       GOOGLE ADSENSE INTEGRATION
       To enable real AdSense ads:
       1. Add this script tag to artifacts/3d-game/index.html <head>:
            <script async
              src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-XXXXXXXXXXXXXXXX"
              crossorigin="anonymous"></script>
       2. Replace the data-ad-client / data-ad-slot values below
          with your own publisher ID and ad-unit slot ID.
       3. Uncomment the (window.adsbygoogle = ...).push({}) line.
       ────────────────────────────────────────────────────────── */
    try {
      // (window as any).adsbygoogle = (window as any).adsbygoogle || [];
      // (window as any).adsbygoogle.push({});
    } catch {
      /* ignore */
    }
  }, [kind]);

  const handleSkip = () => {
    if (remaining > 0) return;
    onClose();
  };

  const handleClaimReward = () => {
    if (rewardClaimed) return;
    earnCredits(AD_TUNING.rewardedBonusCredits);
    setRewardClaimed(true);
    toast.success(`+${AD_TUNING.rewardedBonusCredits} CR earned`, "Bonus reward claimed.");
    setTimeout(() => onClose(), 600);
  };

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-void/95 p-4">
      <Panel className="flex max-h-[92vh] w-full max-w-[680px] flex-col" style={{ "--cut": "14px" } as React.CSSProperties}>
        <div className="flex items-center justify-between border-b border-line/60 px-5 py-3">
          <h2 className="vx-heading text-[15px]">Advertisement</h2>
          <span className="vx-label">{KIND_LABEL[kind]}</span>
        </div>

        <div className="flex min-h-[260px] flex-1 items-center justify-center p-6">
          {kind === "adsense" && <AdSenseSlot ref={adSlotRef} />}
          {kind === "interstitial" && <InterstitialSlot />}
          {kind === "rewarded" && <RewardedSlot claimed={rewardClaimed} onClaim={handleClaimReward} />}
        </div>

        <div className="flex items-center justify-between gap-4 border-t border-line/60 px-5 py-3">
          <span className="vx-label" role="status">
            {remaining > 0 ? `You can skip in ${remaining}s` : "You can skip now"}
          </span>
          <Button size="sm" onClick={handleSkip} disabled={remaining > 0} className="min-w-[116px]" data-testid="button-skip-ad">
            {remaining > 0 ? `Skip ${remaining}` : "Skip ad"}
            {remaining <= 0 && <IconRight size={16} />}
          </Button>
        </div>
      </Panel>
    </div>
  );
}

/* Ad slot variants */

const SLOT = "flex min-h-[210px] w-full flex-col items-center justify-center gap-3 border border-dashed border-line bg-void/50 p-6 text-center";

const AdSenseSlot = ({ ref }: { ref: React.RefObject<HTMLDivElement | null> }) => (
  <div ref={ref} className={SLOT}>
    {/*
      ─── PASTE GOOGLE ADSENSE AD UNIT BELOW ───
      Replace the placeholder block below with your real
      <ins class="adsbygoogle" .../> tag from AdSense.
      Example:

      <ins
        className="adsbygoogle"
        style={{ display: "block", width: "100%", height: 200 }}
        data-ad-client="ca-pub-XXXXXXXXXXXXXXXX"
        data-ad-slot="YYYYYYYYYY"
        data-ad-format="auto"
        data-full-width-responsive="true"
      />

      Then uncomment the .push({}) call inside the
      useEffect at the top of this file.
    */}
    <p className="vx-heading text-lg">Ad space</p>
  </div>
);

const InterstitialSlot = () => (
  <div className={SLOT}>
    {/*
      ─── INTERSTITIAL AD SLOT ───
      Drop a full-screen ad creative here from your ad network
      (e.g. AdMob / Unity Ads / IronSource / a custom <iframe>).
    */}
    <p className="vx-heading text-2xl">Your brand here</p>
    <p className="max-w-sm text-[17px] text-ink-2">Full-screen ad space between races.</p>
  </div>
);

const RewardedSlot = ({ claimed, onClaim }: { claimed: boolean; onClaim: () => void }) => (
  <div className={SLOT}>
    {/*
      ─── REWARDED AD SLOT ───
      Wire this button to your rewarded-ad SDK callback
      (e.g. AdMob rewardedAd.show()). On reward callback,
      call earnCredits(AD_TUNING.rewardedBonusCredits).
    */}
    <IconCredits size={40} color="var(--vx-gold)" strokeWidth={1.4} />
    <p className="vx-heading text-xl">Bonus: {AD_TUNING.rewardedBonusCredits} credits</p>
    <p className="max-w-sm text-[17px] text-ink-2">A one-time reward for watching this sponsor message. You can also skip it after the timer.</p>
    <Button variant="primary" onClick={onClaim} disabled={claimed} className="mt-1" data-testid="button-claim-reward">
      {claimed && <IconCheck size={17} />}
      {claimed ? "Reward claimed" : `Claim +${AD_TUNING.rewardedBonusCredits} CR`}
    </Button>
  </div>
);
