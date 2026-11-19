import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { BrandLockup } from "@/components/BrandMark";
import { useAuth } from "@/hooks/use-auth";
import { ArrowLeft, ArrowRight, Loader2, Mail, ShieldCheck } from "lucide-react";
import { Suspense, useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";

interface AuthProps {
  redirectAfterAuth?: string;
}

function resolveRedirectAfterAuth(
  returnTo: string | null,
  fallback = "/dashboard",
) {
  if (returnTo?.startsWith("/") && !returnTo.startsWith("//")) {
    return returnTo;
  }
  return fallback;
}

function OperationalPreview() {
  return (
    <div className="relative hidden overflow-hidden border-r border-white/[0.06] lg:flex lg:flex-col lg:justify-between">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_20%_-10%,rgba(111,217,228,0.14),transparent_55%),radial-gradient(ellipse_at_85%_90%,rgba(116,201,164,0.07),transparent_50%),linear-gradient(160deg,#091019_0%,#05080d_65%)]" />
      <div className="absolute inset-0 grid-lines opacity-[0.22]" />
      <div className="pointer-events-none absolute -right-40 top-1/4 size-[520px] rounded-full border border-white/[0.05]" />
      <div className="pointer-events-none absolute -right-20 top-[30%] size-[340px] rounded-full border border-[#6fd9e4]/10" />
      <div className="pointer-events-none absolute right-16 top-[38%] size-2 rounded-full bg-[#6fd9e4]/60 shadow-[0_0_30px_8px_rgba(111,217,228,0.18)]" />

      <div className="relative z-10 p-10 xl:p-14">
        <p className="eyebrow text-[#6fd9e4]/75">Team access</p>
        <h2 className="display mt-4 max-w-md text-[clamp(2rem,3.4vw,3rem)] leading-[1.04] text-foreground">
          Your missions, your team, one shared catalogue.
        </h2>
        <p className="mt-4 max-w-sm text-[12px] leading-6 text-muted-foreground">
          Sign in to open your dashboard, pick up a live simulation and review
          the briefs your team maintains together. New teammates create an
          account with the same one-time code.
        </p>
      </div>

      <div className="relative z-10 p-10 xl:p-14">
        <div className="grid max-w-md grid-cols-3 gap-2">
          {[
            ["08", "mission profiles"],
            ["22", "engineered modules"],
            ["14", "coupled systems"],
          ].map(([value, label]) => (
            <div
              key={label}
              className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3 backdrop-blur"
            >
              <p className="data text-lg text-foreground">{value}</p>
              <p className="mt-1 text-[9px] uppercase leading-4 tracking-[0.13em] text-muted-foreground">
                {label}
              </p>
            </div>
          ))}
        </div>
        <div className="mt-5 flex items-center gap-2 text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground/75">
          <ShieldCheck className="size-3.5 text-[#74c9a4]" />
          Local save · no external simulation services
        </div>
      </div>
    </div>
  );
}

function Auth({ redirectAfterAuth }: AuthProps = {}) {
  const { isLoading: authLoading, isAuthenticated, signIn } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = resolveRedirectAfterAuth(
    searchParams.get("returnTo"),
    redirectAfterAuth,
  );
  const [step, setStep] = useState<"signIn" | { email: string }>("signIn");
  const [otp, setOtp] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      navigate(redirect);
    }
  }, [authLoading, isAuthenticated, navigate, redirect]);

  const handleEmailSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsLoading(true);
    setError(null);
    try {
      const formData = new FormData(event.currentTarget);
      await signIn("email-otp", formData);
      setStep({ email: formData.get("email") as string });
      setIsLoading(false);
    } catch (signInError) {
      console.error("Email sign-in error:", signInError);
      setError(
        signInError instanceof Error
          ? signInError.message
          : "Failed to send the verification code. Please try again.",
      );
      setIsLoading(false);
    }
  };

  const handleOtpSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsLoading(true);
    setError(null);
    try {
      const formData = new FormData(event.currentTarget);
      await signIn("email-otp", formData);
      navigate(redirect);
    } catch (otpError) {
      console.error("OTP verification error:", otpError);
      setError("The verification code you entered is incorrect.");
      setIsLoading(false);
      setOtp("");
    }
  };

  const handleGuestLogin = async () => {
    setIsLoading(true);
    setError(null);
    try {
      await signIn("anonymous");
      navigate(redirect);
    } catch (guestError) {
      console.error("Guest login error:", guestError);
      setError(
        guestError instanceof Error
          ? guestError.message
          : "Guest access is unavailable right now.",
      );
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#05080d] text-foreground">
      <header className="relative z-20 border-b border-white/[0.06]">
        <div className="mx-auto flex h-16 w-full max-w-[1320px] items-center justify-between px-4 sm:px-6">
          <button
            type="button"
            onClick={() => navigate("/")}
            aria-label="Return to the OUTPOST ZERO landing page"
          >
            <BrandLockup />
          </button>
          <Button
            variant="ghost"
            size="sm"
            className="h-8 gap-1.5 text-[10.5px] text-muted-foreground hover:text-foreground"
            onClick={() => navigate("/")}
          >
            <ArrowLeft className="size-3.5" />
            Back to briefing
          </Button>
        </div>
      </header>

      <main className="grid min-h-[calc(100vh-4rem)] lg:grid-cols-[1.05fr_0.95fr]">
        <OperationalPreview />

        <div className="flex items-center justify-center px-4 py-12 sm:px-8">
          <div className="w-full max-w-[400px]">
            <div className="mb-7">
              <p className="eyebrow">Team account</p>
              <h1 className="display mt-2 text-3xl">
                {step === "signIn" ? "Sign in or create your account" : "Check your inbox"}
              </h1>
              <p className="mt-2 text-[11.5px] leading-5 text-muted-foreground">
                {step === "signIn"
                  ? "Enter your work email and we will send a one-time code. New addresses create an account automatically."
                  : `Enter the six-digit code sent to ${step.email}. It expires shortly.`}
              </p>
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-[#0a1018]/85 p-5 shadow-[0_30px_80px_-50px_rgba(0,0,0,1)] backdrop-blur-xl sm:p-6">
              {step === "signIn" ? (
                <form onSubmit={handleEmailSubmit} className="space-y-4">
                  <div>
                    <label
                      htmlFor="auth-email"
                      className="eyebrow mb-2 block text-[9px]"
                    >
                      Email address
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        id="auth-email"
                        name="email"
                        placeholder="you@school.edu"
                        type="email"
                        autoComplete="email"
                        className="h-10 border-white/10 bg-white/[0.025] pl-9 text-[12px]"
                        disabled={isLoading}
                        required
                      />
                    </div>
                  </div>

                  {error && (
                    <p
                      role="alert"
                      className="rounded-lg border border-[#f0726f]/20 bg-[#f0726f]/[0.07] px-3 py-2 text-[10.5px] leading-5 text-[#f8a3a1]"
                    >
                      {error}
                    </p>
                  )}

                  <Button
                    type="submit"
                    className="h-10 w-full gap-2 text-[11.5px]"
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="size-3.5 animate-spin" />
                        Sending code
                      </>
                    ) : (
                      <>
                        Continue with email
                        <ArrowRight className="size-3.5" />
                      </>
                    )}
                  </Button>

                  <div className="relative py-1">
                    <div className="absolute inset-0 flex items-center">
                      <span className="w-full border-t border-white/[0.07]" />
                    </div>
                    <div className="relative flex justify-center">
                      <span className="bg-[#0a1018] px-2 text-[8.5px] uppercase tracking-[0.16em] text-muted-foreground/70">
                        or
                      </span>
                    </div>
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    className="h-10 w-full gap-2 border-white/10 bg-transparent text-[11px] text-foreground/85"
                    onClick={handleGuestLogin}
                    disabled={isLoading}
                  >
                    Explore as a guest
                    <ArrowRight className="size-3.5" />
                  </Button>
                  <p className="text-center text-[9px] leading-4 text-muted-foreground/65">
                    Guest runs stay on this device. Use an email account for the
                    shared dashboard and admin workspace.
                  </p>
                </form>
              ) : (
                <form onSubmit={handleOtpSubmit} className="space-y-4">
                  <input type="hidden" name="email" value={step.email} />
                  <input type="hidden" name="code" value={otp} />

                  <div className="flex justify-center py-1">
                    <InputOTP
                      value={otp}
                      onChange={setOtp}
                      maxLength={6}
                      disabled={isLoading}
                      aria-label="Six-digit verification code"
                      onKeyDown={(event) => {
                        if (
                          event.key === "Enter" &&
                          otp.length === 6 &&
                          !isLoading
                        ) {
                          const form = (event.target as HTMLElement).closest(
                            "form",
                          );
                          form?.requestSubmit();
                        }
                      }}
                    >
                      <InputOTPGroup>
                        {Array.from({ length: 6 }).map((_, index) => (
                          <InputOTPSlot key={index} index={index} />
                        ))}
                      </InputOTPGroup>
                    </InputOTP>
                  </div>

                  {error && (
                    <p
                      role="alert"
                      className="rounded-lg border border-[#f0726f]/20 bg-[#f0726f]/[0.07] px-3 py-2 text-center text-[10.5px] leading-5 text-[#f8a3a1]"
                    >
                      {error}
                    </p>
                  )}

                  <Button
                    type="submit"
                    className="h-10 w-full gap-2 text-[11.5px]"
                    disabled={isLoading || otp.length !== 6}
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="size-3.5 animate-spin" />
                        Verifying
                      </>
                    ) : (
                      <>
                        Open my dashboard
                        <ArrowRight className="size-3.5" />
                      </>
                    )}
                  </Button>

                  <div className="flex items-center justify-between gap-3 pt-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 px-0 text-[10px] text-muted-foreground hover:bg-transparent hover:text-foreground"
                      onClick={() => {
                        setStep("signIn");
                        setOtp("");
                        setError(null);
                      }}
                      disabled={isLoading}
                    >
                      Different email
                    </Button>
                    <button
                      type="button"
                      className="text-[10px] text-[#8fe2ea]/80 transition-colors hover:text-[#b5f0f5]"
                      onClick={() => {
                        setStep("signIn");
                        setOtp("");
                        setError(null);
                      }}
                    >
                      Resend code
                    </button>
                  </div>
                </form>
              )}
            </div>

            <div className="mt-5 flex items-start gap-2 text-[9px] leading-4 text-muted-foreground/65">
              <ShieldCheck className="mt-0.5 size-3 shrink-0 text-[#74c9a4]/80" />
              <p>
                Authentication is handled securely. Mission saves and
                simulation history remain in this browser unless you export
                them; team briefs live in the shared workspace.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function AuthPage(props: AuthProps) {
  return (
    <Suspense>
      <Auth {...props} />
    </Suspense>
  );
}
