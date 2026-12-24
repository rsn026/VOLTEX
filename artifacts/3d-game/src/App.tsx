import { useEffect } from "react";
import { ClerkProvider, SignIn, SignUp, useAuth } from "@clerk/react";
import { publishableKeyFromHost } from "@clerk/react/internal";
import { dark } from "@clerk/themes";
import { Switch, Route, useLocation, Router as WouterRouter } from "wouter";
import Game from "@/Game";
import { setWalletUser } from "@/lib/wallet";

const clerkPubKey = publishableKeyFromHost(
  window.location.hostname,
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
);

// Empty in development, auto-set in production. Do not gate on the environment.
const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");
// Signing in starts from the shop, so send players back there.
const afterAuthUrl = `${basePath}/?screen=shop`;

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
    colorPrimary: "#00e6ff",
    colorPrimaryForeground: "#06070a",
    colorForeground: "#e6ecf2",
    colorMutedForeground: "#9aa3ad",
    colorDanger: "#ff6a55",
    colorBackground: "#101216",
    colorInput: "#08090b",
    colorInputForeground: "#e6ecf2",
    colorNeutral: "#e6ecf2",
    fontFamily: "'Rajdhani', 'Inter', sans-serif",
    borderRadius: "4px",
  },
  elements: {
    rootBox: "w-full flex justify-center",
    cardBox: "!bg-[#101216] border border-[#30353f] rounded-md w-[440px] max-w-full overflow-hidden",
    card: "!shadow-none !border-0 !bg-transparent !rounded-none",
    footer: "!shadow-none !border-0 !bg-transparent !rounded-none",
  },
};

function AuthScreen({ children }: { children: React.ReactNode }) {
  return (
    <div className="h-[100dvh] w-screen overflow-y-auto bg-background">
      <div className="flex min-h-full flex-col items-center justify-center gap-4 px-4 py-6">
        {children}
        <a href={afterAuthUrl} className="font-display text-xs tracking-widest text-[#9aa3ad]">
          BACK TO SHOP
        </a>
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
        fallbackRedirectUrl={afterAuthUrl}
        signUpFallbackRedirectUrl={afterAuthUrl}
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
        fallbackRedirectUrl={afterAuthUrl}
        signInFallbackRedirectUrl={afterAuthUrl}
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
