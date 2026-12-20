export const site = {
  festName: "TECHZEST",
  edition: "2027",
  college: "MLCOE",
  collegeFullName: "Mukunddas Lohia College of Engineering",
  collegeLogo: "/mes-logo.png",
  datesLabel: "12 & 13 Feb 2027",
  durationLabel: "Two days · Eight competitions",
  heroLine: "All eight competitions are open to students of any year from MLCOE and any other college.",
  applyUrl: "#register",
  devfolioSlug: "",
};

export type EventCategory = "Technical" | "Esports" | "Open";

export type Competition = {
  id: string;
  category: EventCategory;
  branch: string;
  name: string;
  blurb: string;
  team: string;
  minTeam: number;
  maxTeam: number;
  eligibility: string;
  duration?: string;
  fee?: string;
  isFree?: boolean;
  portrait: string;
  proposed?: boolean;
};

export const events: Competition[] = [
  {
    id: "trivia", category: "Technical", branch: "Tech quiz", name: "Attack on Trivia",
    blurb: "Pool your knowledge and take on a team quiz about technology and computing.",
    team: "2 to 4 members", minTeam: 2, maxTeam: 4,
    eligibility: "Open to students of any year from MLCOE and any other college",
    duration: "About 2 hours", portrait: "Levi.webp",
  },
  {
    id: "genai", category: "Technical", branch: "Prompt to Creation", name: "That Time I Prompted a New World",
    blurb: "Work in pairs to craft prompts, refine AI-generated results and submit your creation.",
    team: "Exactly 2 members", minTeam: 2, maxTeam: 2,
    eligibility: "Open to students of any year from MLCOE and any other college",
    duration: "2 to 3 hours", portrait: "Rimuru_Tempest.webp",
  },
  {
    id: "ce", category: "Technical", branch: "Computer Engineering (CE)", name: "CodeX Code",
    blurb: "Turn an assigned problem statement into a working application, from the interface to the backend.",
    team: "2 to 4 members", minTeam: 2, maxTeam: 4,
    eligibility: "Open to students of any year from MLCOE and any other college",
    duration: "4 hours", portrait: "Killua_Zoldyck.webp",
  },
  {
    id: "aiml", category: "Technical", branch: "CSE (AI & ML)", name: "Weathering with Pixel",
    blurb: "Design a user interface for the given problem. Show how a user would navigate your solution.",
    team: "2 to 4 members", minTeam: 2, maxTeam: 4,
    eligibility: "Open to students of any year from MLCOE and any other college",
    duration: "4 hours", portrait: "Hina_Amano.webp",
  },
  {
    id: "it", category: "Technical", branch: "Information Technology (IT)", name: "From Legacy to Legendary",
    blurb: "Choose one of two broken applications. Use the supplied source code to fix bugs, rebuild the interface and improve the app.",
    team: "2 to 4 members", minTeam: 2, maxTeam: 4,
    eligibility: "Open to students of any year from MLCOE and any other college",
    duration: "3 hours", portrait: "Sung_Jinwoo.webp",
  },
  {
    id: "entc", category: "Technical", branch: "Electronics & Telecommunication (ENTC)", name: "Dr. Volt",
    blurb: "Design a circuit that meets the requirements of the assigned engineering challenge.",
    team: "2 to 4 members", minTeam: 2, maxTeam: 4,
    eligibility: "Open to students of any year from MLCOE and any other college",
    duration: "4 hours", portrait: "Senku_Ishigami.webp",
  },
  {
    id: "esports", category: "Esports", branch: "Open to all students", name: "The Last Titan",
    blurb: "Squad up for BGMI or Garena Free Fire. The final game has yet to be confirmed.",
    team: "Exactly 4 players", minTeam: 4, maxTeam: 4,
    eligibility: "Open to students of any year from MLCOE and any other college",
    fee: "Fee per student TBD", portrait: "Eren_Yeager.webp",
  },
  {
    id: "eggverse", category: "Open", branch: "Open to all students", name: "EggVerse",
    blurb: "Join a free team activity on the smartboard. Open to students of any year from any college.",
    team: "2 to 4 members", minTeam: 2, maxTeam: 4,
    eligibility: "Open to students of any year from MLCOE and any other college",
    fee: "Free entry", isFree: true, portrait: "Monkey_D_Luffy.webp", proposed: true,
  },
];

export const competitionCount = events.length;

export const eventCategoryOptions: ReadonlyArray<{
  value: EventCategory;
  label: string;
  note: string;
}> = [
  {
    value: "Technical",
    label: "Technical Competitions (All Years)",
    note: "Open to students of any year from MLCOE and any other college",
  },
  {
    value: "Esports",
    label: "Esports (Open to All)",
    note: "Open to MLCOE and outside students of any year, squad of 4",
  },
  {
    value: "Open",
    label: "Open Activity (Free Entry)",
    note: "Free entry for students of any year from any college",
  },
];

export const yearOptions = ["FE", "SE", "TE", "BE"] as const;
export type StudentYear = (typeof yearOptions)[number];

export const programmeOptions = [
  "B.Tech",
  "BBA",
  "BCA",
  "MCA",
  "MBA",
  "Diploma",
  "Others",
] as const;
export type StudentProgramme = (typeof programmeOptions)[number];

export const milestones = [
  {title: "Friday, 12 February", date: "Day 01 / 2027", desc: "Opening day of MLCOE TechZest. The event lineup, venues and start times for Friday will be announced here."},
  {title: "Saturday, 13 February", date: "Day 02 / 2027", desc: "The second and final day of MLCOE TechZest. Saturday’s competition slots and venue details are still being finalised."},
];
