export type PatternId =
  | "spiral"
  | "rings"
  | "blades"
  | "waves"
  | "slashes"
  | "circuit"
  | "hex";

export type EventIdentity = {
  kanji: string;
  pattern: PatternId;
  bg: string;
  bgDeep: string;
  accent: string;
};

export const eventIdentities: Record<string, EventIdentity> = {
  trivia: {
    kanji: "翼",
    pattern: "blades",
    bg: "#115852",
    bgDeep: "#0a3532",
    accent: "#5eead4",
  },
  genai: {
    kanji: "創",
    pattern: "rings",
    bg: "#0e4f8b",
    bgDeep: "#082f56",
    accent: "#38bdf8",
  },
  ce: {
    kanji: "電",
    pattern: "slashes",
    bg: "#3b1d7a",
    bgDeep: "#1e0d45",
    accent: "#7dd3fc",
  },
  aiml: {
    kanji: "晴",
    pattern: "waves",
    bg: "#1d4ed8",
    bgDeep: "#102a73",
    accent: "#f6bd33",
  },
  it: {
    kanji: "影",
    pattern: "hex",
    bg: "#311268",
    bgDeep: "#170738",
    accent: "#a78bfa",
  },
  entc: {
    kanji: "科",
    pattern: "circuit",
    bg: "#065f46",
    bgDeep: "#03392a",
    accent: "#34d399",
  },
  esports: {
    kanji: "巨",
    pattern: "spiral",
    bg: "#7f1d1d",
    bgDeep: "#3f0b12",
    accent: "#f6bd33",
  },
  bgmi: {
    kanji: "忍",
    pattern: "rings",
    bg: "#a33d0b",
    bgDeep: "#451707",
    accent: "#ffb34c",
  },
  drone: {
    kanji: "空",
    pattern: "blades",
    bg: "#10617c",
    bgDeep: "#092338",
    accent: "#76e5ff",
  },
};
