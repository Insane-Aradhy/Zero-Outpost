export interface TutorialStep {
  title: string;
  body: string;
  target?: string;
  action?: string;
}

/**
 * The guided experience points at real interface regions rather than showing
 * generic slides. Each target is a data-tour attribute in the command view.
 */
export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    title: "Welcome to the command view",
    body: "You are looking at a live digital twin, not a decorative scene. Every module here consumes, produces and degrades according to the engineering engine.",
    action: "Use the mouse or a single finger to orbit. Scroll or pinch to zoom.",
  },
  {
    title: "Watch the life-support ledger",
    body: "This rail is the outpost's vital signs. Power, water, oxygen, food, crew health and radiation are recomputed every simulated hour, including night cycles.",
    target: '[data-tour="resources"]',
    action: "Click a module in the 3D scene to inspect what it contributes.",
  },
  {
    title: "Select anything",
    body: "Hover a structure to identify it. Click to open its engineering panel, where you can isolate, repair or decommission it and read the science behind it.",
    target: '[data-tour="viewport"]',
    action: "Try selecting a solar array and looking at its soiling level.",
  },
  {
    title: "Build with real constraints",
    body: "The workshop only lets you place modules you can afford and mass-budget. Placement must be flat, clear and within 20 m of existing infrastructure.",
    target: '[data-tour="workshop"]',
    action: "Open the workshop, choose a module, then click the terrain.",
  },
  {
    title: "Run the mission",
    body: "Pause or accelerate time here. The timeline records events and the alert centre explains the cause of every warning. Nothing fails without a reason.",
    target: '[data-tour="timeline"]',
    action: "Accelerate through a night cycle and watch storage discharge.",
  },
  {
    title: "Investigate and improve",
    body: "Analytics shows the actual logged history. What-If clones your mission and runs a second future without touching this one. R&D changes real engineering parameters.",
    target: '[data-tour="tools"]',
    action: "Finish the tutorial and open Analytics to see your first sols of data.",
  },
];
