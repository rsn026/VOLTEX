import { useEffect } from "react";
import { ClerkProvider, SignIn, SignUp, useAuth } from "@clerk/react";
import { publishableKeyFromHost } from "@clerk/react/internal";
import { dark } from "@clerk/themes";
import { Switch, Route, useLocation, Router as WouterRouter } from "wouter";
import Game from "@/Game";
import { SceneBackdrop } from "@/components/shell/SceneBackdrop";
import { getAuthReturn } from "@/lib/authReturn";
import { IconArrowLeft } from "@/lib/icons";
import { PALETTE } from "@/lib/theme";
import { setWalletUser } from "@/lib/wallet";

const clerkPubKey = publishableKeyFromHost(
  window.location.hostname,
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
);

// Empty in development, auto-set in production. Do not gate on the environment.
const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");
/** Send players back to the screen they left to sign in. */
function getAfterAuthUrl(): string {
  return getAuthReturn() === "menu" ? `${basePath}/` : `${basePath}/?screen=shop`;
}

// Clerk passes full paths; wouter's setLocation adds the base itself.
function stripBase(path: string): string {
  return basePath && path.startsWith(basePath) ? path.slice(basePath.length) || "/" : path;
}

if (!clerkPubKey) {
  throw new Error("Missing VITE_CLERK_PUBLISHABLE_KEY");
}

const clerkAppearance = {
  theme: dark,
  cssLayerName: "clerk",
  options: {
    logoPlacement: "inside" as const,
    logoLinkUrl: basePath || "/",
    logoImageUrl: `${window.location.origin}${basePath}/logo.svg`,
  },
  variables: {
    colorPrimary: PALETTE.cyan,
    colorPrimaryForeground: PALETTE.onCyan,
    colorForeground: PALETTE.ink,
    colorMutedForeground: PALETTE.inkMuted,
    colorDanger: PALETTE.danger,
    colorBackground: PALETTE.deck,
    colorInput: PALETTE.void,
    colorInputForeground: PALETTE.ink,
    colorNeutral: PALETTE.ink,
    fontFamily: "'Rajdhani', 'Segoe UI', sans-serif",
    fontSize: "16px",
    borderRadius: "3px",
  },
  elements: {
    rootBox: "w-full flex justify-center",
    cardBox: "!bg-deck border border-line rounded-sm w-[440px] max-w-full overflow-hidden",
    card: "!shadow-none !border-0 !bg-transparent !rounded-none",
    footer: "!shadow-none !border-0 !bg-transparent !rounded-none",
    headerTitle: "font-display",
  },
};

function AuthScreen({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-void">
      <SceneBackdrop art="neon" mood="calm" className="!left-0" />
      <div className="vx-scroll relative h-full overflow-y-auto">
        <div className="flex min-h-full flex-col items-center justify-center gap-5 px-4 py-8">
          <p className="font-display text-3xl font-extrabold tracking-[0.06em] text-ink">
            VOL<span className="text-cy">TEX</span>
          </p>
          {children}
          <a href={getAfterAuthUrl()} className="vx-btn" data-variant="ghost" data-size="sm">
            <IconArrowLeft size={16} />
            {getAuthReturn() === "menu" ? "Back to menu" : "Back to shop"}
          </a>
        </div>
      </div>
    </div>
  );
}

function SignInPage() {
  return (
    <AuthScreen>
      <SignIn
        routing="path"
        path={`${basePath}/sign-in`}
        signUpUrl={`${basePath}/sign-up`}
        fallbackRedirectUrl={getAfterAuthUrl()}
        signUpFallbackRedirectUrl={getAfterAuthUrl()}
      />
    </AuthScreen>
  );
}

function SignUpPage() {
  return (
    <AuthScreen>
      <SignUp
        routing="path"
        path={`${basePath}/sign-up`}
        signInUrl={`${basePath}/sign-in`}
        fallbackRedirectUrl={getAfterAuthUrl()}
        signInFallbackRedirectUrl={getAfterAuthUrl()}
      />
    </AuthScreen>
  );
}

/** Keeps the purchased-credit wallet in step with who is signed in. */
function WalletSync() {
  const { isLoaded, userId } = useAuth();
  useEffect(() => {
    if (isLoaded) setWalletUser(userId ?? null);
  }, [isLoaded, userId]);
  return null;
}

function ClerkProviderWithRoutes() {
  const [, setLocation] = useLocation();

  return (
    <ClerkProvider
      publishableKey={clerkPubKey}
      proxyUrl={clerkProxyUrl}
      appearance={clerkAppearance}
      signInUrl={`${basePath}/sign-in`}
      signUpUrl={`${basePath}/sign-up`}
      localization={{
        signIn: { start: { title: "Welcome back", subtitle: "Sign in to your VOLTEX account" } },
        signUp: {
          start: { title: "Create your account", subtitle: "Keep your purchased credits safe" },
        },
      }}
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
    >
      <WalletSync />
      <Switch>
        <Route path="/sign-in/*?" component={SignInPage} />
        <Route path="/sign-up/*?" component={SignUpPage} />
        <Route component={Game} />
      </Switch>
    </ClerkProvider>
  );
}

export default function App() {
  return (
    <WouterRouter base={basePath}>
      <ClerkProviderWithRoutes />
    </WouterRouter>
  );
}
