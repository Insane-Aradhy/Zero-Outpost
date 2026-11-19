import { create } from "zustand";
import type { ModuleKind } from "@/sim/types";
import {
  loadPreferences,
  persistPreferences,
  type Preferences,
} from "@/lib/persistence";
import { TUTORIAL_STEPS } from "@/education/tutorial";

export type Overlay =
  | "workshop"
  | "analytics"
  | "research"
  | "knowledge"
  | "whatif"
  | "evaluation"
  | "archive"
  | "settings"
  | "briefing"
  | "mission-setup"
  | "autopsy"
  | null;

export type CameraMode = "orbit" | "top" | "surface";
export type AnalyticsTab = "power" | "water" | "environment" | "agriculture";
export type LearningMode = Preferences["learningMode"];
export type GraphicsQuality = Preferences["graphics"];
export type MobileSheet = "resources" | "module" | null;

interface UIStore {
  view: Overlay;
  openView: (view: Exclude<Overlay, null>) => void;
  closeView: () => void;
  selectedUid: string | null;
  selectModule: (uid: string | null) => void;
  cameraMode: CameraMode;
  setCameraMode: (mode: CameraMode) => void;
  cameraNonce: number;
  requestCameraReset: () => void;
  focusUid: string | null;
  focusModule: (uid: string) => void;
  placement: { kind: ModuleKind; rotation: number } | null;
  beginPlacement: (kind: ModuleKind) => void;
  cancelPlacement: () => void;
  rotatePlacement: () => void;
  knowledgeKind: ModuleKind | null;
  openKnowledge: (kind?: ModuleKind) => void;
  analyticsTab: AnalyticsTab;
  setAnalyticsTab: (tab: AnalyticsTab) => void;
  learningMode: LearningMode;
  setLearningMode: (mode: LearningMode) => void;
  graphics: GraphicsQuality;
  setGraphics: (quality: GraphicsQuality) => void;
  reducedMotion: boolean;
  setReducedMotion: (value: boolean) => void;
  tutorialSeen: boolean;
  tutorialActive: boolean;
  tutorialStep: number;
  startTutorial: () => void;
  endTutorial: () => void;
  nextTutorial: () => void;
  prevTutorial: () => void;
  markTutorialSeen: () => void;
  inspectorCollapsed: boolean;
  toggleInspector: () => void;
  mobileSheet: MobileSheet;
  setMobileSheet: (sheet: MobileSheet) => void;
}

const initialPrefs = loadPreferences();

function savePrefs(patch: Partial<Preferences>) {
  const next: Preferences = {
    learningMode: useUIStore.getState().learningMode,
    graphics: useUIStore.getState().graphics,
    reducedMotion: useUIStore.getState().reducedMotion,
    tutorialSeen: useUIStore.getState().tutorialSeen,
    crewPanelCollapsed: false,
    ...patch,
  };
  persistPreferences(next);
}

export const useUIStore = create<UIStore>()((set, get) => ({
  view: null,
  openView: (view) =>
    set({
      view,
      placement: null,
      mobileSheet: null,
    }),
  closeView: () => set({ view: null }),
  selectedUid: null,
  selectModule: (uid) => set({ selectedUid: uid }),
  cameraMode: "orbit",
  setCameraMode: (mode) => set({ cameraMode: mode, cameraNonce: get().cameraNonce + 1 }),
  cameraNonce: 0,
  requestCameraReset: () => set({ cameraNonce: get().cameraNonce + 1 }),
  focusUid: null,
  focusModule: (uid) =>
    set({
      selectedUid: uid,
      focusUid: uid,
      cameraNonce: get().cameraNonce + 1,
    }),
  placement: null,
  beginPlacement: (kind) =>
    set({ placement: { kind, rotation: 0 }, view: null, selectedUid: null }),
  cancelPlacement: () => set({ placement: null }),
  rotatePlacement: () =>
    set((state) =>
      state.placement
        ? {
            placement: {
              ...state.placement,
              rotation: (state.placement.rotation + Math.PI / 2) % (Math.PI * 2),
            },
          }
        : {},
    ),
  knowledgeKind: null,
  openKnowledge: (kind) => set({ knowledgeKind: kind ?? null, view: "knowledge" }),
  analyticsTab: "power",
  setAnalyticsTab: (tab) => set({ analyticsTab: tab }),
  learningMode: initialPrefs.learningMode,
  setLearningMode: (mode) => {
    set({ learningMode: mode });
    savePrefs({ learningMode: mode });
  },
  graphics: initialPrefs.graphics,
  setGraphics: (quality) => {
    set({ graphics: quality });
    savePrefs({ graphics: quality });
  },
  reducedMotion: initialPrefs.reducedMotion,
  setReducedMotion: (value) => {
    set({ reducedMotion: value });
    savePrefs({ reducedMotion: value });
  },
  tutorialSeen: initialPrefs.tutorialSeen,
  tutorialActive: false,
  tutorialStep: 0,
  startTutorial: () => set({ tutorialActive: true, tutorialStep: 0, view: null }),
  endTutorial: () =>
    set({
      tutorialActive: false,
      tutorialStep: 0,
      tutorialSeen: true,
    }),
  nextTutorial: () => {
    const step = get().tutorialStep;
    if (step >= TUTORIAL_STEPS.length - 1) {
      get().endTutorial();
      savePrefs({ tutorialSeen: true });
    } else {
      set({ tutorialStep: step + 1 });
    }
  },
  prevTutorial: () =>
    set({ tutorialStep: Math.max(0, get().tutorialStep - 1) }),
  markTutorialSeen: () => {
    set({ tutorialSeen: true });
    savePrefs({ tutorialSeen: true });
  },
  inspectorCollapsed: false,
  toggleInspector: () =>
    set({ inspectorCollapsed: !get().inspectorCollapsed }),
  mobileSheet: null,
  setMobileSheet: (sheet) => set({ mobileSheet: sheet }),
}));
