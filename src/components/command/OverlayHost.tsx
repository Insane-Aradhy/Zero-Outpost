import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useUIStore } from "@/state/ui";
import { MissionSetup } from "./MissionSetup";
import { Workshop } from "./overlays/Workshop";
import { Analytics } from "./overlays/Analytics";
import { Research } from "./overlays/Research";
import { Knowledge } from "./overlays/Knowledge";
import { WhatIf } from "./overlays/WhatIf";
import { Evaluation } from "./overlays/Evaluation";
import { Archive } from "./overlays/Archive";
import { Settings } from "./overlays/Settings";
import { Briefing } from "./overlays/Briefing";
import { Autopsy } from "./overlays/Autopsy";

export function OverlayHost() {
  const view = useUIStore((s) => s.view);
  const closeView = useUIStore((s) => s.closeView);

  switch (view) {
    case "workshop":
      return <Workshop />;
    case "analytics":
      return <Analytics />;
    case "research":
      return <Research />;
    case "knowledge":
      return <Knowledge />;
    case "whatif":
      return <WhatIf />;
    case "evaluation":
      return <Evaluation />;
    case "archive":
      return <Archive />;
    case "settings":
      return <Settings />;
    case "briefing":
      return <Briefing />;
    case "autopsy":
      return <Autopsy />;
    case "mission-setup":
      return (
        <Dialog open onOpenChange={(open) => !open && closeView()}>
          <DialogContent
            showCloseButton={false}
            className="max-h-[92vh] gap-0 overflow-hidden border-white/[0.08] bg-[#090e15]/98 p-0 sm:max-w-[1180px]"
          >
            <DialogTitle className="sr-only">Start a new mission</DialogTitle>
            <DialogDescription className="sr-only">
              Select a scenario and configure crew, duration and difficulty.
            </DialogDescription>
            <div className="max-h-[92vh] overflow-y-auto">
              <MissionSetup embedded />
            </div>
          </DialogContent>
        </Dialog>
      );
    default:
      return null;
  }
}
