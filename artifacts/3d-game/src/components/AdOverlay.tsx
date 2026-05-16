import { useEffect, useRef, useState } from "react";
import { AD_TUNING, type AdKind } from "@/lib/adManager";
import { earnCredits } from "@/lib/economy";

interface AdOverlayProps {
  kind: AdKind;
  onClose: () => void;
}

const NEON_CYAN = "#00e5ff";
const NEON_PURPLE = "#b964ff";
const NEON_GOLD = "#ffd24a";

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
    setTimeout(() => onClose(), 600);
  };

  const accent =
    kind === "rewarded" ? NEON_GOLD : kind === "interstitial" ? NEON_PURPLE : NEON_CYAN;

  return (
    <div
      className="absolute inset-0 z-40 flex items-center justify-center"
      style={{
        background: "rgba(4, 6, 12, 0.92)",
        backdropFilter: "blur(8px)",
        padding: "16px",
      }}
    >
      <style>{`
        @keyframes adGlowPulse {
          0%, 100% { box-shadow: 0 0 24px ${accent}55, 0 0 60px ${accent}22, inset 0 0 30px ${accent}10; }
          50%      { box-shadow: 0 0 36px ${accent}88, 0 0 90px ${accent}33, inset 0 0 40px ${accent}18; }
        }
        @keyframes adScan {
          0%   { transform: translateY(-100%); }
          100% { transform: translateY(100%); }
        }
      `}</style>

      <div
        className="relative flex flex-col items-stretch w-full"
        style={{
          maxWidth: 720,
          maxHeight: "92vh",
          background: "linear-gradient(180deg, #0a0d18 0%, #06080f 100%)",
          border: `1px solid ${accent}88`,
          clipPath:
            "polygon(16px 0%, 100% 0%, 100% calc(100% - 16px), calc(100% - 16px) 100%, 0% 100%, 0% 16px)",
          animation: "adGlowPulse 2.6s ease-in-out infinite",
          overflow: "hidden",
        }}
      >
        {/* Top label bar */}
        <div
          className="flex items-center justify-between px-5 py-2.5"
          style={{
            background: `linear-gradient(90deg, ${accent}22, transparent 60%, ${accent}22)`,
            borderBottom: `1px solid ${accent}55`,
          }}
        >
          <div className="flex items-center gap-2.5">
            <div
              style={{
                width: 8,
                height: 8,
                background: accent,
                boxShadow: `0 0 10px ${accent}`,
                transform: "rotate(45deg)",
              }}
            />
            <span
              className="font-display"
              style={{
                color: accent,
                fontSize: 11,
                letterSpacing: "0.36em",
                fontWeight: 700,
                textShadow: `0 0 10px ${accent}88`,
              }}
            >
              ADVERTISEMENT
            </span>
          </div>
          <span
            className="font-hud"
            style={{
              color: "#7a8294",
              fontSize: 10,
              letterSpacing: "0.22em",
            }}
          >
            {kind === "rewarded"
              ? "REWARDED"
              : kind === "interstitial"
                ? "INTERSTITIAL"
                : "SPONSORED"}
          </span>
        </div>

        {/* Ad body */}
        <div
          className="relative flex-1 flex items-center justify-center"
          style={{
            minHeight: 280,
            background:
              "radial-gradient(circle at 50% 40%, rgba(255,255,255,0.04), transparent 70%), #05070d",
            padding: "28px 24px",
          }}
        >
          {/* moving scanline accent */}
          <div
            aria-hidden
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              height: 80,
              background: `linear-gradient(180deg, transparent, ${accent}10, transparent)`,
              animation: "adScan 4s linear infinite",
              pointerEvents: "none",
            }}
          />

          {kind === "adsense" && <AdSenseSlot ref={adSlotRef} accent={accent} />}
          {kind === "interstitial" && <InterstitialSlot accent={accent} />}
          {kind === "rewarded" && (
            <RewardedSlot
              accent={accent}
              claimed={rewardClaimed}
              onClaim={handleClaimReward}
            />
          )}
        </div>

        {/* Footer with countdown / skip */}
        <div
          className="flex items-center justify-between px-5 py-3"
          style={{
            background: "rgba(0, 0, 0, 0.55)",
            borderTop: `1px solid ${accent}44`,
          }}
        >
          <span
            className="font-hud"
            style={{ color: "#5b6578", fontSize: 10, letterSpacing: "0.28em" }}
          >
            {remaining > 0 ? `SKIPPABLE IN ${remaining}…` : "AD CAN BE SKIPPED"}
          </span>

          <button
            onClick={handleSkip}
            disabled={remaining > 0}
            className={remaining > 0 ? "" : "btn-glow"}
            style={{
              background:
                remaining > 0
                  ? "rgba(40, 44, 56, 0.6)"
                  : `linear-gradient(180deg, ${accent}, ${accent}aa)`,
              color: remaining > 0 ? "#5b6578" : "#0a0d18",
              border: `1px solid ${remaining > 0 ? "#2a2f3a" : accent}`,
              padding: "8px 18px",
              fontFamily: "var(--app-font-display)",
              fontWeight: 800,
              fontSize: 11,
              letterSpacing: "0.24em",
              textTransform: "uppercase",
              cursor: remaining > 0 ? "not-allowed" : "pointer",
              clipPath:
                "polygon(8px 0%, 100% 0%, calc(100% - 8px) 100%, 0% 100%)",
              minWidth: 110,
              boxShadow:
                remaining > 0 ? "none" : `0 0 16px ${accent}66`,
            }}
          >
            {remaining > 0 ? `SKIP ${remaining}` : "SKIP AD ▸"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ────────── Ad slot variants ────────── */

const AdSenseSlot = ({
  ref,
  accent,
}: {
  ref: React.RefObject<HTMLDivElement | null>;
  accent: string;
}) => (
  <div className="flex flex-col items-center gap-3 w-full">
    <div
      ref={ref}
      style={{
        width: "100%",
        maxWidth: 600,
        minHeight: 200,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "rgba(255,255,255,0.02)",
        border: `1px dashed ${accent}55`,
        position: "relative",
      }}
    >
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
      <div className="flex flex-col items-center gap-2 text-center px-6">
        <span
          className="font-display"
          style={{
            color: accent,
            fontSize: 13,
            letterSpacing: "0.3em",
            fontWeight: 700,
            textShadow: `0 0 10px ${accent}66`,
          }}
        >
          GOOGLE ADSENSE SLOT
        </span>
        <span
          className="font-hud"
          style={{ color: "#5b6578", fontSize: 10, letterSpacing: "0.18em" }}
        >
          paste your AdSense ad-unit code here
        </span>
      </div>
    </div>
  </div>
);

const InterstitialSlot = ({ accent }: { accent: string }) => (
  <div
    className="flex flex-col items-center justify-center gap-4 w-full text-center"
    style={{
      minHeight: 260,
      width: "100%",
      maxWidth: 600,
      background:
        "linear-gradient(135deg, rgba(185,100,255,0.10), rgba(0,229,255,0.08))",
      border: `1px dashed ${accent}55`,
      padding: "24px",
    }}
  >
    {/*
      ─── INTERSTITIAL AD SLOT ───
      Drop a full-screen ad creative here from your ad network
      (e.g. AdMob / Unity Ads / IronSource / a custom <iframe>).
    */}
    <span
      className="font-display"
      style={{
        color: accent,
        fontSize: 22,
        fontWeight: 800,
        letterSpacing: "0.18em",
        textShadow: `0 0 14px ${accent}88`,
      }}
    >
      YOUR BRAND HERE
    </span>
    <span
      className="font-ui"
      style={{
        color: "#c5cce0",
        fontSize: 13,
        lineHeight: 1.5,
        maxWidth: 380,
      }}
    >
      Full-screen interstitial ad slot. Ready to be wired to any
      ad network — the surrounding chrome and skip flow is already handled.
    </span>
    <span
      className="font-hud"
      style={{ color: "#5b6578", fontSize: 10, letterSpacing: "0.28em" }}
    >
      [ AD CREATIVE ]
    </span>
  </div>
);

const RewardedSlot = ({
  accent,
  claimed,
  onClaim,
}: {
  accent: string;
  claimed: boolean;
  onClaim: () => void;
}) => (
  <div
    className="flex flex-col items-center justify-center gap-4 w-full text-center"
    style={{
      minHeight: 260,
      width: "100%",
      maxWidth: 600,
      background:
        "linear-gradient(135deg, rgba(255,210,74,0.10), rgba(255,140,0,0.06))",
      border: `1px dashed ${accent}66`,
      padding: "24px",
    }}
  >
    {/*
      ─── REWARDED AD SLOT ───
      Wire this button to your rewarded-ad SDK callback
      (e.g. AdMob rewardedAd.show()). On reward callback,
      call earnCredits(AD_TUNING.rewardedBonusCredits).
    */}
    <span
      className="font-display"
      style={{
        color: accent,
        fontSize: 22,
        fontWeight: 800,
        letterSpacing: "0.18em",
        textShadow: `0 0 14px ${accent}88`,
      }}
    >
      WATCH AN AD · EARN +{50} CR
    </span>
    <span
      className="font-ui"
      style={{
        color: "#c5cce0",
        fontSize: 13,
        lineHeight: 1.5,
        maxWidth: 400,
      }}
    >
      Claim a one-time bonus reward in exchange for watching this
      sponsor message. Optional — you can still skip after the timer.
    </span>

    <button
      onClick={onClaim}
      disabled={claimed}
      className={claimed ? "" : "btn-glow"}
      style={{
        marginTop: 6,
        background: claimed
          ? "rgba(34,204,68,0.18)"
          : `linear-gradient(180deg, ${accent}, #ff9a1a)`,
        color: claimed ? "#22cc44" : "#1a1100",
        border: `1px solid ${claimed ? "#22cc44" : accent}`,
        padding: "10px 24px",
        fontFamily: "var(--app-font-display)",
        fontWeight: 800,
        fontSize: 12,
        letterSpacing: "0.22em",
        textTransform: "uppercase",
        cursor: claimed ? "default" : "pointer",
        clipPath: "polygon(10px 0%, 100% 0%, calc(100% - 10px) 100%, 0% 100%)",
        boxShadow: claimed ? "none" : `0 0 18px ${accent}88`,
      }}
    >
      {claimed ? "✓ REWARD CLAIMED" : "CLAIM +50 CR"}
    </button>
  </div>
);
