import { BrandLockup } from "@/components/BrandMark";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { ArrowLeft, Loader2, LockKeyhole, ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";
import { Navigate, useLocation, useNavigate } from "react-router";

/**
 * Wraps a route that requires a signed-in user. The blocked screen explains
 * which page was requested; sign-in returns to it through `returnTo`.
 */
export function RequireAuth({
  children,
  title = "Sign in to continue",
  description = "This page is only available to signed-in members of the team.",
  redirectImmediately = false,
}: {
  children: ReactNode;
  title?: string;
  description?: string;
  redirectImmediately?: boolean;
}) {
  const { isLoading, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  if (isLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
          <Loader2 className="size-3.5 animate-spin" />
          Checking your team session…
        </div>
      </main>
    );
  }

  if (!isAuthenticated) {
    const returnTo = `${location.pathname}${location.search}`;
    const signInHref = `/auth?returnTo=${encodeURIComponent(returnTo)}`;

    if (redirectImmediately) {
      return <Navigate to={signInHref} replace />;
    }

    return (
      <main className="relative flex min-h-screen flex-col bg-[#05080d] text-foreground">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_20%_0%,rgba(111,217,228,0.08),transparent_45%),radial-gradient(ellipse_at_85%_90%,rgba(231,169,75,0.05),transparent_50%)]" />
        <header className="relative z-10 border-b border-white/[0.06]">
          <div className="mx-auto flex h-16 w-full max-w-[1200px] items-center justify-between px-4 sm:px-6">
            <button type="button" onClick={() => navigate("/")} aria-label="OUTPOST ZERO home">
              <BrandLockup />
            </button>
            <span className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.025] px-2.5 py-1 text-[9px] uppercase tracking-[0.13em] text-muted-foreground">
              <ShieldCheck className="size-3 text-[#74c9a4]" />
              Protected workspace
            </span>
          </div>
        </header>

        <div className="relative z-10 flex flex-1 items-center justify-center px-4 py-12">
          <div className="w-full max-w-[420px]">
            <div className="rounded-2xl border border-white/[0.09] bg-[#0a1119]/90 p-6 shadow-[0_30px_80px_-50px_rgba(0,0,0,1)] backdrop-blur-xl sm:p-7">
              <div className="flex size-10 items-center justify-center rounded-xl border border-[#6fd9e4]/20 bg-[#6fd9e4]/[0.07]">
                <LockKeyhole className="size-4 text-[#8fe2ea]" />
              </div>
              <p className="eyebrow mt-5">Team access required</p>
              <h1 className="display mt-2 text-2xl leading-tight">{title}</h1>
              <p className="mt-2 text-[11px] leading-5 text-muted-foreground">{description}</p>
              <p className="mt-3 rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2 text-[9.5px] leading-4 text-muted-foreground">
                Sign in with a one-time email code. We will bring you straight back
                to this page.
              </p>
              <div className="mt-5 flex flex-col gap-2">
                <Button className="h-9 gap-2 text-[11px]" onClick={() => navigate(signInHref)}>
                  Sign in or create an account
                </Button>
                <Button
                  variant="ghost"
                  className="h-8 gap-1.5 text-[10px] text-muted-foreground hover:text-foreground"
                  onClick={() => navigate("/")}
                >
                  <ArrowLeft className="size-3" />
                  Back to the public briefing
                </Button>
              </div>
            </div>
            <p className="mt-4 text-center text-[8.5px] uppercase tracking-[0.14em] text-muted-foreground/60">
              Internal aerospace learning workspace
            </p>
          </div>
        </div>
      </main>
    );
  }

  return children;
}
