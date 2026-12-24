import { useEffect, useState } from "react";
import { useClerk, useUser } from "@clerk/react";
import { useLocation } from "wouter";
import { refreshWallet, useWallet } from "@/lib/wallet";
import { AnimatedNeonBackground } from "@/components/AnimatedNeonBackground";
import { IconArrowLeft, IconShop } from "@/lib/icons";

interface ShopPackage {
  id: string;
  name: string;
  credits: number;
  priceUsdCents: number;
  bestValue?: boolean;
}

interface ShopPageProps {
  onBack: () => void;
  balance: number;
}

const C = {
  bg: "#08090b",
  border: "#22252d",
  borderLit: "#30353f",
  text: "#e6ecf2",
  textMid: "#9aa3ad",
  textDim: "#6a7280",
  red: "#d42214",
  cyan: "#00e6ff",
  pink: "#ff3df0",
  gold: "#ffd75a",
  green: "#22cc55",
};

const ACCENTS: Record<string, { glow: string; ring: string }> = {
  starter: { glow: "#00e6ff", ring: "rgba(0,230,255,0.35)" },
  pro: { glow: "#ff3df0", ring: "rgba(255,61,240,0.4)" },
  elite: { glow: "#ffd75a", ring: "rgba(255,215,90,0.5)" },
};

export default function ShopPage({ onBack, balance }: ShopPageProps) {
  const [packages, setPackages] = useState<ShopPackage[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const { isLoaded, isSignedIn, user } = useUser();
  const { signOut } = useClerk();
  const [, setLocation] = useLocation();
  const wallet = useWallet();
  const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

  // Pick up credits bought or spent on another device.
  useEffect(() => {
    void refreshWallet();
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/shop/packages")
      .then((r) => r.json())
      .then((data: { packages?: ShopPackage[]; configured?: boolean }) => {
        if (cancelled) return;
        if (!data.packages || data.packages.length === 0) {
          setError(
            "Shop is not configured yet. Run: pnpm --filter @workspace/scripts run seed-shop",
          );
          setPackages([]);
        } else {
          setPackages(data.packages);
          if (!data.configured) {
            setError("Some packages are missing in Stripe. Re-run the seed script.");
          }
        }
      })
      .catch(() => {
        if (!cancelled) setError("Could not reach the shop server. Try again in a moment.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleBuy = async (pkg: ShopPackage) => {
    if (!isSignedIn) {
      setLocation("/sign-in");
      return;
    }
    setBusyId(pkg.id);
    setError(null);
    try {
      const returnUrl = window.location.origin + window.location.pathname;
      const res = await fetch("/api/shop/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ packageId: pkg.id, returnUrl }),
      });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setError(data.error ?? "Could not start checkout.");
        setBusyId(null);
        return;
      }
      window.location.href = data.url;
    } catch {
      setError("Network error. Please try again.");
      setBusyId(null);
    }
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: C.bg,
        color: C.text,
        overflow: "auto",
        fontFamily: "system-ui, -apple-system, sans-serif",
      }}
    >
      <AnimatedNeonBackground />

      <div
        style={{
          position: "relative",
          maxWidth: 980,
          margin: "0 auto",
          padding: "28px 20px 64px",
          display: "flex",
          flexDirection: "column",
          gap: 22,
        }}
      >
        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
          <button
            onClick={onBack}
            className="font-display"
            style={{
              background: "linear-gradient(180deg,#141619,#0c0e12)",
              border: `1px solid ${C.borderLit}`,
              padding: "8px 16px",
              color: C.text,
              fontWeight: 700,
              fontSize: 11,
              letterSpacing: "0.22em",
              cursor: "pointer",
              clipPath: "polygon(8px 0%,100% 0%,calc(100% - 8px) 100%,0% 100%)",
              display: "flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            <IconArrowLeft size={12} color={C.text} /> BACK
          </button>

          <div style={{ display: "flex", alignItems: "center", gap: 10, flex: 1, minWidth: 200 }}>
            <IconShop size={22} color={C.cyan} glow={C.cyan} />
            <span
              className="font-display"
              style={{
                fontSize: 22,
                fontWeight: 800,
                letterSpacing: "0.18em",
                color: C.text,
                textShadow: `0 0 12px ${C.cyan}66`,
              }}
            >
              CREDIT SHOP
            </span>
          </div>

          <div
            style={{
              padding: "8px 14px",
              border: `1px solid ${C.borderLit}`,
              background: "rgba(0,0,0,0.4)",
              clipPath: "polygon(8px 0%,100% 0%,calc(100% - 8px) 100%,0% 100%)",
              fontSize: 12,
              letterSpacing: "0.2em",
            }}
          >
            <span style={{ color: C.textMid }}>BAL </span>
            <span style={{ color: C.gold, fontWeight: 800 }}>{balance.toLocaleString()} CR</span>
          </div>
        </div>

        <p style={{ color: C.textMid, fontSize: 13, lineHeight: 1.5, margin: 0, maxWidth: 620 }}>
          Top up your CR balance to unlock new cars and upgrades. Secure checkout via Stripe — Visa,
          Mastercard, and major cards accepted.
        </p>

        {isLoaded && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: 10,
              padding: "10px 14px",
              border: `1px solid ${C.borderLit}`,
              background: "rgba(0,0,0,0.4)",
              color: C.textMid,
              fontSize: 12,
            }}
          >
            <span>
              {!isSignedIn
                ? "Sign in to buy credits, or to get back credits you already bought."
                : wallet.status === "error"
                  ? "Could not load your purchased credits. Reopen the shop to retry."
                  : `Signed in as ${user.primaryEmailAddress?.emailAddress ?? user.fullName ?? "player"}. Purchased credits: ${wallet.status === "ready" ? wallet.balance.toLocaleString() : "…"} CR`}
            </span>
            <button
              className="font-display"
              onClick={() =>
                isSignedIn ? void signOut({ redirectUrl: basePath || "/" }) : setLocation("/sign-in")
              }
              style={{
                background: "none",
                border: `1px solid ${C.cyan}`,
                color: C.cyan,
                padding: "6px 14px",
                fontSize: 11,
                fontWeight: 800,
                letterSpacing: "0.2em",
                cursor: "pointer",
              }}
            >
              {isSignedIn ? "SIGN OUT" : "SIGN IN"}
            </button>
          </div>
        )}

        {error && (
          <div
            style={{
              padding: "10px 14px",
              border: `1px solid ${C.red}`,
              background: "rgba(212,34,20,0.12)",
              color: "#ffb8b0",
              fontSize: 12,
              borderRadius: 4,
            }}
          >
            {error}
          </div>
        )}

        {/* Cards grid */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
            gap: 18,
          }}
        >
          {(packages ?? [1, 2, 3]).map((p, i) => {
            const isPlaceholder = typeof p === "number";
            const pkg: ShopPackage = isPlaceholder
              ? { id: `ph-${i}`, name: "Loading…", credits: 0, priceUsdCents: 0 }
              : (p as ShopPackage);
            const accent = ACCENTS[pkg.id] ?? ACCENTS.starter;
            const isBest = pkg.bestValue;
            const isBusy = busyId === pkg.id;

            return (
              <div
                key={pkg.id}
                style={{
                  position: "relative",
                  padding: "22px 18px 18px",
                  background:
                    "linear-gradient(180deg, rgba(20,22,26,0.95) 0%, rgba(8,10,14,0.95) 100%)",
                  border: `1px solid ${isBest ? C.gold : C.borderLit}`,
                  boxShadow: isBest
                    ? `0 0 24px ${accent.ring}, 0 0 60px rgba(255,215,90,0.18), inset 0 1px 0 rgba(255,255,255,0.06)`
                    : `0 0 18px ${accent.ring}, inset 0 1px 0 rgba(255,255,255,0.05)`,
                  clipPath:
                    "polygon(12px 0%,100% 0%,100% calc(100% - 12px),calc(100% - 12px) 100%,0% 100%,0% 12px)",
                  display: "flex",
                  flexDirection: "column",
                  gap: 14,
                  minHeight: 280,
                }}
              >
                {isBest && (
                  <div
                    className="font-display"
                    style={{
                      position: "absolute",
                      top: -1,
                      right: -1,
                      padding: "5px 12px",
                      background: `linear-gradient(135deg, ${C.gold} 0%, #ff9d3d 100%)`,
                      color: "#1a0e00",
                      fontSize: 9,
                      fontWeight: 900,
                      letterSpacing: "0.22em",
                      clipPath: "polygon(12px 0%, 100% 0%, 100% 100%, 0% 100%)",
                    }}
                  >
                    BEST VALUE
                  </div>
                )}

                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span style={{ fontSize: 28 }}>💳</span>
                  <span
                    className="font-display"
                    style={{
                      fontSize: 14,
                      fontWeight: 800,
                      letterSpacing: "0.2em",
                      color: C.text,
                    }}
                  >
                    {pkg.name.toUpperCase()}
                  </span>
                </div>

                <div
                  style={{
                    padding: "16px 0",
                    borderTop: `1px solid ${C.border}`,
                    borderBottom: `1px solid ${C.border}`,
                    textAlign: "center",
                  }}
                >
                  <div
                    className="font-display"
                    style={{
                      fontSize: 36,
                      fontWeight: 900,
                      color: accent.glow,
                      textShadow: `0 0 18px ${accent.glow}88`,
                      letterSpacing: "0.04em",
                    }}
                  >
                    {pkg.credits.toLocaleString()}
                  </div>
                  <div
                    style={{
                      fontSize: 10,
                      letterSpacing: "0.32em",
                      color: C.textMid,
                      marginTop: 2,
                    }}
                  >
                    CREDITS
                  </div>
                </div>

                <div style={{ textAlign: "center" }}>
                  <span
                    className="font-display"
                    style={{ fontSize: 22, fontWeight: 800, color: C.text }}
                  >
                    ${(pkg.priceUsdCents / 100).toFixed(0)}
                  </span>
                  <span style={{ fontSize: 11, color: C.textDim, marginLeft: 4 }}>USD</span>
                </div>

                <button
                  disabled={!isLoaded || isPlaceholder || isBusy || !!busyId}
                  onClick={() => !isPlaceholder && handleBuy(pkg)}
                  className="font-display"
                  style={{
                    marginTop: "auto",
                    padding: "12px 14px",
                    background: isBest
                      ? `linear-gradient(180deg, ${C.gold} 0%, #e89a2a 100%)`
                      : `linear-gradient(180deg, ${accent.glow} 0%, rgba(0,0,0,0.6) 200%)`,
                    color: isBest ? "#1a0e00" : "#06070a",
                    border: "none",
                    fontWeight: 900,
                    fontSize: 12,
                    letterSpacing: "0.24em",
                    cursor: isPlaceholder || isBusy ? "not-allowed" : "pointer",
                    opacity: isPlaceholder || (busyId && !isBusy) ? 0.5 : 1,
                    clipPath:
                      "polygon(8px 0%,100% 0%,calc(100% - 8px) 100%,0% 100%)",
                    boxShadow: `0 0 14px ${accent.ring}`,
                  }}
                >
                  {isPlaceholder ? "—" : isBusy ? "REDIRECTING…" : isSignedIn ? "BUY NOW" : "SIGN IN TO BUY"}
                </button>
              </div>
            );
          })}
        </div>

        <p
          style={{
            color: C.textDim,
            fontSize: 11,
            textAlign: "center",
            margin: 0,
            letterSpacing: "0.08em",
          }}
        >
          Payments processed by Stripe. Purchased credits are saved to your account.
        </p>
      </div>
    </div>
  );
}
