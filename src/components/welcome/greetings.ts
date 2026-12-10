// @context: Welcome splash greetings
// @purpose: Ordered greeting cycle for the handwriting intro — add a language by appending one entry
// @behavior: Pure data; WelcomeSplash cycles them in order, HandwrittenText strokes each one in

export interface WelcomeGreeting {
  /** Stable id, e.g. BCP-47-ish code */
  lang: string;
  text: string;
}

export const WELCOME_GREETINGS: WelcomeGreeting[] = [
  { lang: "en", text: "Welcome to CITADEL" },
  { lang: "mr", text: "Bolos kano sa Citadel" },
  { lang: "tl", text: "Maligayang pagdating sa Citadel" },
  { lang: "ceb", text: "Maayong pag-abot sa Citadel" },
];

/** How long the stroke-in animation takes for a greeting (longer phrases write slower). */
export function writeDurationMs(text: string): number {
  return Math.min(1500, Math.max(850, text.length * 42));
}
