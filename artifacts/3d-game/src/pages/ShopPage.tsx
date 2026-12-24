import { useEffect, useState } from "react";
import { useClerk, useUser } from "@clerk/react";
import { useLocation } from "wouter";
import { refreshWallet, useWallet } from "@/lib/wallet";
import { setAuthReturn } from "@/lib/authReturn";
import { toast } from "@/lib/toast";
import { Button, EmptyState, Panel, Tag } from "@/components/vx/ui";
import { IconCredits, IconRestart, IconShop, IconSignIn, IconSignOut, IconWarning } from "@/lib/icons";

interface ShopPackage {
  id: string;
  name: string;
  credits: number;
  priceUsdCents: number;
  bestValue?: boolean;
}

export default function ShopPage() {
  const [packages, setPackages] = useState<ShopPackage[] | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [unreachable, setUnreachable] = useState(false);
  const [attempt, setAttempt] = useState(0);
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
    setUnreachable(false);
    fetch("/api/shop/packages")
      .then((r) => r.json())
      .then((data: { packages?: ShopPackage[]; configured?: boolean }) => {
        if (cancelled) return;
        if (!data.packages || data.packages.length === 0) {
          console.warn("Shop is not configured. Run: pnpm --filter @workspace/scripts run seed-shop");
          setPackages([]);
        } else {
          setPackages(data.packages);
          if (!data.configured) {
            console.warn("Some packages are missing in Stripe. Re-run the seed script.");
            setNotice("Some packs may be unavailable right now.");
          }
        }
      })
      .catch(() => {
        if (!cancelled) setUnreachable(true);
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const goSignIn = () => {
    setAuthReturn("shop");
    setLocation("/sign-in");
  };

  const handleBuy = async (pkg: ShopPackage) => {
    if (!isSignedIn) {
      goSignIn();
      return;
    }
    setBusyId(pkg.id);
    try {
      const returnUrl = window.location.origin + window.location.pathname;
      const res = await fetch("/api/shop/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ packageId: pkg.id, returnUrl }),
      });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        toast.error("Could not start checkout", data.error);
        setBusyId(null);
        return;
      }
      window.location.href = data.url;
    } catch {
      toast.error("Network error", "Please try again.");
      setBusyId(null);
    }
  };

  const walletFailed = isSignedIn && wallet.status === "error";

  return (
    <div className="vx-page mx-auto flex max-w-[1080px] flex-col gap-5">
      <p className="max-w-[60ch] text-[17px] text-ink-2">
        Credits unlock new cars and upgrades. You pay securely through Stripe with Visa, Mastercard or another major card.
      </p>

      {isLoaded && (
        <Panel className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3">
          <div className="min-w-0">
            {!isSignedIn ? (
              <p>Sign in to buy credits, or to get back credits you already bought.</p>
            ) : walletFailed ? (
              <p className="flex items-center gap-2.5">
                <IconWarning size={19} color="var(--vx-warn)" />
                Could not load your purchased credits.
              </p>
            ) : (
              <>
                <p className="truncate">Signed in as {user.primaryEmailAddress?.emailAddress ?? user.fullName ?? "player"}</p>
                <p className="text-[15px] text-ink-2">
                  Purchased credits on this account: {wallet.status === "ready" ? `${wallet.balance.toLocaleString()} CR` : "loading"}
                </p>
              </>
            )}
          </div>
          <div className="flex gap-2">
            {walletFailed && (
              <Button size="sm" onClick={() => void refreshWallet()} data-testid="button-retry-wallet">
                <IconRestart size={15} />
                Try again
              </Button>
            )}
            {isSignedIn ? (
              <Button size="sm" variant="ghost" onClick={() => void signOut({ redirectUrl: basePath || "/" })} data-testid="button-shop-sign-out">
                <IconSignOut size={16} />
                Sign out
              </Button>
            ) : (
              <Button size="sm" onClick={goSignIn} data-testid="button-shop-sign-in">
                <IconSignIn size={16} />
                Sign in
              </Button>
            )}
          </div>
        </Panel>
      )}

      {notice && (
        <p className="flex items-center gap-2.5 text-warn">
          <IconWarning size={19} />
          {notice}
        </p>
      )}

      {unreachable && !packages ? (
        <EmptyState
          icon={<IconWarning size={40} />}
          title="The shop did not respond"
          text="Your credits are safe. Check your connection and try again."
          action={
            <Button variant="primary" onClick={() => setAttempt((n) => n + 1)} data-testid="button-retry-shop">
              <IconRestart size={16} />
              Try again
            </Button>
          }
        />
      ) : packages?.length === 0 ? (
        <EmptyState icon={<IconShop size={40} />} title="No packs on sale" text="The shop is not open yet. You can still earn credits by racing." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.25fr)]">
          {packages
            ? packages.map((pkg, i) => (
                <PackCard
                  key={pkg.id}
                  pkg={pkg}
                  tier={i + 1}
                  busy={busyId === pkg.id}
                  disabled={!isLoaded || !!busyId}
                  signedIn={!!isSignedIn}
                  onBuy={() => void handleBuy(pkg)}
                />
              ))
            : [0, 1, 2].map((i) => (
                <Panel key={i} className="flex min-h-[270px] animate-pulse flex-col gap-4 p-5" aria-label="Loading packs">
                  <span className="h-5 w-32 bg-surface" />
                  <span className="mt-4 h-10 w-40 bg-surface" />
                  <span className="mt-auto h-11 w-full bg-surface" />
                </Panel>
              ))}
        </div>
      )}

      <p className="text-[15px] text-ink-2">Purchased credits are saved to your account.</p>
    </div>
  );
}

function PackCard({
  pkg,
  tier,
  busy,
  disabled,
  signedIn,
  onBuy,
}: {
  pkg: ShopPackage;
  tier: number;
  busy: boolean;
  disabled: boolean;
  signedIn: boolean;
  onBuy: () => void;
}) {
  const best = pkg.bestValue;
  return (
    <Panel
      className={`flex min-h-[270px] flex-col p-5 ${best ? "sm:max-lg:col-span-2" : ""}`}
      style={
        best
          ? ({
              "--cut": "14px",
              "--edge": "color-mix(in srgb, var(--vx-gold) 75%, transparent)",
              "--fill": "color-mix(in srgb, var(--vx-gold) 6%, var(--vx-deck))",
            } as React.CSSProperties)
          : undefined
      }
      data-testid={`card-pack-${pkg.id}`}
    >
      <div className="flex min-h-7 items-center justify-between gap-3 pl-1">
        <h2 className="vx-heading text-[15px]">{pkg.name}</h2>
        {best && <Tag color="var(--vx-gold)">Best value</Tag>}
      </div>

      <div className="flex flex-1 flex-col justify-center py-5 pl-1">
        <div className="mb-3 flex" aria-hidden>
          {Array.from({ length: tier }, (_, i) => (
            <IconCredits key={i} size={34} color="var(--vx-gold)" strokeWidth={1.3} style={{ marginLeft: i ? -11 : 0, opacity: 0.5 + (0.5 * (i + 1)) / tier }} />
          ))}
        </div>
        <p>
          <span className={`vx-num ${best ? "text-[46px]" : "text-[36px]"}`}>{pkg.credits.toLocaleString()}</span>
          <span className="ml-2.5 text-[17px] text-ink-2">credits</span>
        </p>
        <p className="mt-2.5 text-xl font-bold">
          ${(pkg.priceUsdCents / 100).toFixed(0)} <span className="text-base font-semibold text-ink-2">USD</span>
        </p>
      </div>

      <Button variant={best ? "primary" : "secondary"} disabled={disabled} onClick={onBuy} className="w-full !min-h-12" data-testid={`button-buy-${pkg.id}`}>
        {busy ? "Opening checkout" : signedIn ? "Buy" : "Sign in to buy"}
      </Button>
    </Panel>
  );
}
