"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, useRef, createContext, useContext } from "react";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";

interface AuthState {
  authenticated: boolean;
  needsSetup: boolean;
  profile?: { id: string; name: string; currency: string; onboarded: boolean };
}

const AuthContext = createContext<AuthState & { refresh: () => void; lock: () => void }>({
  authenticated: false,
  needsSetup: false,
  refresh: () => {},
  lock: () => {},
});

export const useAuth = () => useContext(AuthContext);

const PUBLIC_ROUTES = ["/", "/setup", "/unlock", "/forgot"];
const NAKED_ROUTES = ["/", "/setup", "/unlock", "/forgot", "/onboarding"];
const IDLE_TIMEOUT_MS = 15 * 60 * 1000; // 15 min client-side check; server enforces too

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const naked = NAKED_ROUTES.includes(pathname);
  const isPublic = PUBLIC_ROUTES.includes(pathname);

  const [auth, setAuth] = useState<AuthState>({ authenticated: false, needsSetup: false });
  const [loaded, setLoaded] = useState(false);
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  async function refreshAuth() {
    try {
      const res = await fetch("/api/auth/status", { cache: "no-store" });
      const data = await res.json();
      setAuth({
        authenticated: data.authenticated,
        needsSetup: data.needsSetup,
        profile: data.currentProfile,
      });
      setLoaded(true);
      return data;
    } catch {
      setLoaded(true);
      return null;
    }
  }

  async function lock() {
    await fetch("/api/auth/lock", { method: "POST" });
    setAuth({ authenticated: false, needsSetup: false });
    router.push("/unlock");
  }

  // Initial auth check + route guarding
  useEffect(() => {
    refreshAuth().then((data) => {
      if (!data) return;
      // Guard protected pages
      if (!isPublic && !data.authenticated) {
        if (data.needsSetup) router.replace("/setup");
        else router.replace("/unlock");
      }
      // If already authed and visiting /unlock, kick to dashboard
      if (data.authenticated && (pathname === "/unlock" || pathname === "/setup")) {
        router.replace(data.currentProfile?.onboarded ? "/dashboard" : "/onboarding");
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  // Idle auto-lock: any pointer/key activity resets the timer.
  useEffect(() => {
    if (!auth.authenticated) return;
    const reset = () => {
      if (idleTimer.current) clearTimeout(idleTimer.current);
      idleTimer.current = setTimeout(() => {
        lock();
      }, IDLE_TIMEOUT_MS);
    };
    const events = ["mousemove", "keydown", "click", "scroll", "touchstart"];
    events.forEach((e) => window.addEventListener(e, reset, { passive: true }));
    reset();
    return () => {
      if (idleTimer.current) clearTimeout(idleTimer.current);
      events.forEach((e) => window.removeEventListener(e, reset));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auth.authenticated]);

  // Listen for 401s from any fetch — re-render through router on logout.
  useEffect(() => {
    const origFetch = window.fetch;
    window.fetch = async (input, init) => {
      const res = await origFetch(input, init);
      if (res.status === 401 && !isPublic) {
        // Don't loop on auth endpoints themselves
        const url = typeof input === "string" ? input : (input as Request).url;
        if (!url.includes("/api/auth/")) {
          router.replace("/unlock");
        }
      }
      return res;
    };
    return () => {
      window.fetch = origFetch;
    };
  }, [isPublic, router]);

  const value = { ...auth, refresh: refreshAuth, lock };

  if (naked) {
    return (
      <AuthContext.Provider value={value}>
        <main className="min-h-screen">{children}</main>
      </AuthContext.Provider>
    );
  }

  if (!loaded || !auth.authenticated) {
    return (
      <AuthContext.Provider value={value}>
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-sm text-muted-foreground animate-pulse">Unlocking...</div>
        </div>
      </AuthContext.Provider>
    );
  }

  return (
    <AuthContext.Provider value={value}>
      <div className="flex min-h-screen">
        <Sidebar />
        <div className="flex-1 flex flex-col min-w-0">
          <Topbar />
          <main className="flex-1 px-4 lg:px-8 py-6 lg:py-8">{children}</main>
        </div>
      </div>
    </AuthContext.Provider>
  );
}
