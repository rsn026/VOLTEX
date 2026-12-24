import { useClerk, useUser } from "@clerk/react";
import { useLocation } from "wouter";
import { Button, Segments } from "@/components/vx/ui";
import { setAuthReturn } from "@/lib/authReturn";
import { CHAMPIONSHIP_TOTAL, loadChampionship } from "@/lib/championship";
import { IconArrowLeft, IconCredits, IconGear, IconSignIn, IconSignOut, IconTrophy } from "@/lib/icons";
import { SCREEN_TITLES, type NavTarget } from "./nav";
import { Hint } from "./Hint";

interface StatusBarProps {
  active: NavTarget;
  backTo: NavTarget;
  balance: number;
  onNavigate: (target: NavTarget) => void;
}

export function StatusBar({ active, backTo, balance, onNavigate }: StatusBarProps) {
  const completed = loadChampionship().completed.length;

  return (
    <header className="vx-topbar">
      {active !== "home" && (
        <>
          <Button size="sm" onClick={() => onNavigate(backTo)} aria-label={`Back to ${SCREEN_TITLES[backTo].toLowerCase()}`} data-testid="button-back">
            <IconArrowLeft size={16} />
            Back
          </Button>
          <h1 className="vx-heading truncate pl-1 text-lg max-sm:sr-only">{SCREEN_TITLES[active]}</h1>
        </>
      )}

      <div className="vx-hud">
        <Hint label={`Championship: ${completed} of ${CHAMPIONSHIP_TOTAL} levels complete`}>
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
        <Hint label="Credits. Open the shop">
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
        <Hint label="Settings">
          <button
            type="button"
            className="vx-chip !px-2.5 text-ink-2 hover:text-ink aria-[current=page]:text-cy"
            aria-label="Settings"
            aria-current={active === "settings" ? "page" : undefined}
            onClick={() => onNavigate("settings")}
            data-testid="button-settings"
          >
            <IconGear size={20} />
          </button>
        </Hint>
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
      <Hint label="Account and profile">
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
      <Hint label="Sign out">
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
