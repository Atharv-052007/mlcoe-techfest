export const site = {
  festName: "TECHZEST",
  edition: "2027",
  college: "MLCOE",
  datesLabel: "12 & 13 Feb 2027",
  durationLabel: "Two days · Eight competitions",
  heroLine: "Six technical competitions for first-year and second-year students from any college, plus Esports exclusively for MLCOE students.",
  applyUrl: "#register",
  devfolioSlug: "",
};

export type EventCategory = "FY" | "SY" | "Common" | "Internal";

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
    id: "trivia", category: "FY", branch: "Tech quiz", name: "TechTrivia",
    blurb: "Pool your knowledge and take on a team quiz about technology and computing.",
    team: "2 to 4 members", minTeam: 2, maxTeam: 4,
    eligibility: "Open to FY and SY students from any college",
    duration: "About 2 hours", portrait: "Naruto_Uzumaki.webp",
  },
  {
    id: "genai", category: "FY", branch: "Prompt to Creation", name: "GenAI Arena",
    blurb: "Work in pairs to craft prompts, refine AI-generated results and submit your creation.",
    team: "Exactly 2 members", minTeam: 2, maxTeam: 2,
    eligibility: "Open to FY and SY students from any college",
    duration: "2 to 3 hours", portrait: "Satoru_Gojou.webp",
  },
  {
    id: "ce", category: "SY", branch: "Computer Engineering (CE)", name: "Mini Full-Stack Development Hackathon",
    blurb: "Turn an assigned problem statement into a working application, from the interface to the backend.",
    team: "2 to 4 members", minTeam: 2, maxTeam: 4,
    eligibility: "Open to FY and SY students from any college",
    duration: "4 hours", portrait: "Levi.webp",
  },
  {
    id: "aiml", category: "SY", branch: "CSE (AI & ML)", name: "Creative UI Challenge",
    blurb: "Design a user interface for the given problem. Show how a user would navigate your solution.",
    team: "2 to 4 members", minTeam: 2, maxTeam: 4,
    eligibility: "Open to FY and SY students from any college",
    duration: "4 hours", portrait: "Tanjirou_Kamado.webp",
  },
  {
    id: "it", category: "SY", branch: "Information Technology (IT)", name: "Code Revival",
    blurb: "Choose one of two broken applications. Use the supplied source code to fix bugs, rebuild the interface and improve the app.",
    team: "2 to 4 members", minTeam: 2, maxTeam: 4,
    eligibility: "Open to FY and SY students from any college",
    duration: "3 hours", portrait: "Ichigo_Kurosaki.webp",
  },
  {
    id: "entc", category: "SY", branch: "Electronics & Telecommunication (ENTC)", name: "Circuit Designing Challenge",
    blurb: "Design a circuit that meets the requirements of the assigned engineering challenge.",
    team: "2 to 4 members", minTeam: 2, maxTeam: 4,
    eligibility: "Open to FY and SY students from any college",
    duration: "4 hours", portrait: "Izuku_Midoriya.webp",
  },
  {
    id: "esports", category: "Common", branch: "MLCOE students only", name: "Esports",
    blurb: "Squad up for BGMI or Garena Free Fire. The final game has yet to be confirmed.",
    team: "Exactly 4 players", minTeam: 4, maxTeam: 4,
    eligibility: "MLCOE students only",
    fee: "Fee per student TBD", portrait: "esports.svg",
  },
  {
    id: "eggverse", category: "Internal", branch: "MLCOE first-years only", name: "EggVerse",
    blurb: "Join your classmates for a free team activity on the smartboard. Exclusive to first-year MLCOE students.",
    team: "2 to 4 members", minTeam: 2, maxTeam: 4,
    eligibility: "First-year MLCOE students only",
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
    value: "FY",
    label: "Technical Competitions (FY Category)",
    note: "Open to FY and SY students from any college",
  },
  {
    value: "SY",
    label: "Technical Competitions (SY Category)",
    note: "Open to FY and SY students from any college",
  },
  {
    value: "Common",
    label: "Esports (MLCOE Students Only)",
    note: "Exclusive to MLCOE students, squad of 4",
  },
  {
    value: "Internal",
    label: "Internal Activity (MLCOE First-Years Only)",
    note: "Free entry for first-year MLCOE students only",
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
