import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TUTORIAL_STEPS } from "@/education/tutorial";
import { useUIStore } from "@/state/ui";
import { cn } from "@/lib/utils";

interface Box {
  top: number;
  left: number;
  width: number;
  height: number;
}

export function TutorialOverlay() {
  const active = useUIStore((s) => s.tutorialActive);
  const stepIndex = useUIStore((s) => s.tutorialStep);
  const next = useUIStore((s) => s.nextTutorial);
  const prev = useUIStore((s) => s.prevTutorial);
  const end = useUIStore((s) => s.endTutorial);
  const [rect, setRect] = useState<Box | null>(null);
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null);

  const step = TUTORIAL_STEPS[Math.min(stepIndex, TUTORIAL_STEPS.length - 1)];

  useEffect(() => {
    if (!active) {
      setRect(null);
      return;
    }
    const measure = () => {
      if (!step.target) {
        setRect(null);
        return;
      }
      const element = document.querySelector(step.target);
      if (!element) {
        setRect(null);
        return;
      }
      const bounds = element.getBoundingClientRect();
      setRect({
        top: bounds.top,
        left: bounds.left,
        width: bounds.width,
        height: bounds.height,
      });
    };
    measure();
    const timeout = window.setTimeout(measure, 200);
    const interval = window.setInterval(measure, 800);
    window.addEventListener("resize", measure);
    return () => {
      window.clearTimeout(timeout);
      window.clearInterval(interval);
      window.removeEventListener("resize", measure);
    };
  }, [active, step.target]);

  useEffect(() => {
    if (!active || !rect) {
      setPosition(null);
      return;
    }
    const width = 360;
    const margin = 18;
    let left = rect.left + rect.width + margin;
    if (left + width > window.innerWidth - 16) {
      left = Math.max(16, rect.left - width - margin);
    }
    let top = Math.min(Math.max(16, rect.top), window.innerHeight - 300);
    if (window.innerWidth < 900) {
      left = 16;
      top = Math.max(16, Math.min(window.innerHeight - 330, rect.top + rect.height + margin));
    }
    setPosition({ top, left });
  }, [rect, active]);

  if (!active) return null;
  const isLast = stepIndex === TUTORIAL_STEPS.length - 1;

  return (
    <div className="pointer-events-none fixed inset-0 z-[95]" role="dialog" aria-modal="false" aria-label="Guided tutorial">
      {rect ? (
        <div
          className="absolute rounded-2xl ring-2 ring-[#6fd9e4]/80 transition-all duration-300"
          style={{
            top: rect.top - 6,
            left: rect.left - 6,
            width: rect.width + 12,
            height: rect.height + 12,
            boxShadow: "0 0 0 9999px rgba(3, 6, 11, 0.55)",
          }}
        />
      ) : (
        <div className="absolute inset-0 bg-[#03060b]/60" />
      )}

      <div
        className={cn(
          "pointer-events-auto absolute w-[min(360px,calc(100vw-2rem))] rounded-2xl border border-[#6fd9e4]/20 bg-[#0b121a]/97 p-4 shadow-[0_40px_120px_-30px_rgba(0,0,0,0.95)] backdrop-blur-xl",
          !position && "left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2",
        )}
        style={position ?? undefined}
      >
        <div className="flex items-center justify-between">
          <span className="data text-[9px] uppercase tracking-[0.2em] text-[#6fd9e4]">
            Guided tour · {stepIndex + 1}/{TUTORIAL_STEPS.length}
          </span>
          <button
            type="button"
            onClick={end}
            aria-label="Close tutorial"
            className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-white/[0.05] hover:text-foreground"
          >
            <X className="size-3.5" />
          </button>
        </div>
        <h3 className="display mt-2.5 text-[17px] text-foreground">{step.title}</h3>
        <p className="mt-2 text-[11.5px] leading-5 text-muted-foreground">{step.body}</p>
        {step.action && (
          <p className="mt-2.5 rounded-lg border border-white/[0.06] bg-white/[0.02] px-2.5 py-2 text-[10px] leading-4 text-foreground/75">
            <span className="mr-1.5 text-[#6fd9e4]">Try it</span>
            {step.action}
          </p>
        )}
        <div className="mt-3 flex items-center gap-1.5">
          {TUTORIAL_STEPS.map((_, index) => (
            <span
              key={index}
              className={cn(
                "h-1 rounded-full transition-all",
                index === stepIndex ? "w-4 bg-[#6fd9e4]" : "w-1 bg-white/15",
              )}
            />
          ))}
          <div className="ml-auto flex items-center gap-1.5">
            {stepIndex > 0 && (
              <Button variant="ghost" size="sm" className="h-7 gap-1 px-2 text-[10px]" onClick={prev}>
                <ArrowLeft className="size-3" /> Back
              </Button>
            )}
            <Button size="sm" className="h-7 gap-1 px-3 text-[10px]" onClick={next}>
              {isLast ? "Finish" : "Next"} <ArrowRight className="size-3" />
            </Button>
          </div>
        </div>
        <button
          type="button"
          onClick={end}
          className="mt-2 text-[9px] text-muted-foreground underline-offset-2 hover:underline"
        >
          Skip guided tour
        </button>
      </div>
    </div>
  );
}
