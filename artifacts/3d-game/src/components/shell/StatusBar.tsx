import { useClerk, useUser } from "@clerk/react";
import { useLocation } from "wouter";
import { Button, Segments } from "@/components/vx/ui";
import { setAuthReturn } from "@/lib/authReturn";
import { CHAMPIONSHIP_TOTAL, loadChampionship } from "@/lib/championship";
import { IconArrowLeft, IconCredits, IconSignIn, IconSignOut, IconTrophy } from "@/lib/icons";
import { getNavItem, type NavTarget } from "./nav";
import { Hint } from "./Sidebar";

interface StatusBarProps {
  active: NavTarget;
  balance: number;
  onBack: () => void;
  onNavigate: (target: NavTarget) => void;
}

export function StatusBar({ active, balance, onBack, onNavigate }: StatusBarProps) {
  const { label } = getNavItem(active);
  const completed = loadChampionship().completed.length;

  return (
    <header className="vx-topbar">
      {active !== "home" && (
        <>
          <Button variant="ghost" size="sm" onClick={onBack} className="max-md:!px-2" aria-label="Back to main menu" data-testid="button-back">
            <IconArrowLeft size={16} />
            <span className="max-lg:hidden">Back</span>
          </Button>
          <h1 className="vx-heading truncate text-lg max-sm:sr-only">{label}</h1>
        </>
      )}

      <div className="ml-auto flex items-center gap-1">
        <Hint label={`Championship: ${completed} of ${CHAMPIONSHIP_TOTAL} levels complete`} show side="bottom">
          <button
            type="button"
            className="vx-chip max-[480px]:hidden"
            onClick={() => onNavigate("championship")}
            aria-label={`Championship: ${completed} of ${CHAMPIONSHIP_TOTAL} levels complete`}
            data-testid="status-championship"
          >
            <IconTrophy size={18} color="var(--vx-ink-2)" />
            <Segments on={completed} total={CHAMPIONSHIP_TOTAL} className="w-28 !gap-[2px] max-lg:hidden" />
            <span className="vx-num text-[13px]">
              {completed}
              <span className="text-ink-3">/{CHAMPIONSHIP_TOTAL}</span>
            </span>
          </button>
        </Hint>
        <Hint label="Credits. Open the shop" show side="bottom">
          <button
            type="button"
            className="vx-chip"
            onClick={() => onNavigate("shop")}
            aria-label={`${balance.toLocaleString()} credits. Open the shop`}
            data-testid="status-credits"
          >
            <IconCredits size={19} color="var(--vx-gold)" />
            <span key={balance} className="vx-num text-[15px] text-gold" style={{ animation: "vxBump .35s ease" }}>
              {balance.toLocaleString()}
            </span>
          </button>
        </Hint>
        <span aria-hidden className="mx-1 h-6 w-px bg-line" />
        <Account from={active === "shop" ? "shop" : "menu"} />
      </div>
    </header>
  );
}

function Account({ from }: { from: "menu" | "shop" }) {
  const { isLoaded, isSignedIn, user } = useUser();
  const { openUserProfile, signOut } = useClerk();
  const [, setLocation] = useLocation();

  if (!isLoaded) {
    return <span className="h-8 w-28 animate-pulse rounded-sm bg-surface max-md:w-8" aria-label="Loading account" />;
  }

  if (!isSignedIn) {
    return (
      <>
        <span className="px-2 font-semibold text-ink-2 max-md:hidden" data-testid="text-player-name">Guest</span>
        <Button
          size="sm"
          onClick={() => {
            setAuthReturn(from);
            setLocation("/sign-in");
          }}
          data-testid="button-sign-in"
        >
          <IconSignIn size={16} />
          Sign in
        </Button>
      </>
    );
  }

  const email = user.primaryEmailAddress?.emailAddress;
  const name = user.fullName || user.username || email?.split("@")[0] || "Racer";
  const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");
  return (
    <>
      <Hint label="Account and profile" show side="bottom">
        <button type="button" className="vx-chip" onClick={() => openUserProfile()} aria-label={`${name}. Account and profile`} data-testid="button-profile">
          {user.hasImage ? (
            <img src={user.imageUrl} alt="" className="h-7 w-7 rounded-sm object-cover" />
          ) : (
            <span className="vx-num grid h-7 w-7 place-items-center rounded-sm bg-cy/15 text-[13px] text-cy" aria-hidden>
              {name[0].toUpperCase()}
            </span>
          )}
          <span className="max-w-36 truncate max-md:hidden" data-testid="text-player-name">{name}</span>
        </button>
      </Hint>
      <Hint label="Sign out" show side="bottom">
        <button
          type="button"
          className="vx-chip !px-2.5 text-ink-2 hover:text-ink"
          aria-label="Sign out"
          onClick={() => void signOut({ redirectUrl: basePath || "/" })}
          data-testid="button-sign-out"
        >
          <IconSignOut size={18} />
        </button>
      </Hint>
    </>
  );
}
