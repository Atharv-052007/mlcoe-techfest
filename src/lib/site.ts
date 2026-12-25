export const eligibility = "Every event is open to first- and second-year students from any branch and any college.";

export const site = {
  festName: "TECHZEST",
  edition: "2027",
  college: "MLCOE",
  collegeFullName: "MES Mukunddas Lohia College of Engineering",
  collegeLogo: "/mlcoe-logo.webp",
  datesLabel: "12 & 13 Feb 2027",
  durationLabel: "Two days · Nine events",
  heroLine: `Six technical competitions, Free Fire, BGMI and a drone obstacle course. ${eligibility}`,
  applyUrl: "#register",
  devfolioSlug: "",
};

export type EventCategory = "Technical" | "Esports" | "Fun";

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
  duration: string;
  fee: string;
  isFree?: boolean;
  portrait: string;
};

export const events: Competition[] = [
  {
    id: "trivia", category: "Technical", branch: "Tech Quiz", name: "Attack on Trivia",
    blurb: "Pair up and put your knowledge of technology and computing to the test.",
    team: "Exactly 2 members", minTeam: 2, maxTeam: 2,
    eligibility,
    duration: "2 hours", fee: "₹100 per team", portrait: "Levi.webp",
  },
  {
    id: "genai", category: "Technical", branch: "Gen AI Arena", name: "That Time I Prompted a New World",
    blurb: "Work with a partner to write prompts, compare AI outputs and refine your final creation.",
    team: "Exactly 2 members", minTeam: 2, maxTeam: 2,
    eligibility,
    duration: "3 hours", fee: "₹150 per team", portrait: "Rimuru_Tempest.webp",
  },
  {
    id: "ce", category: "Technical", branch: "Full-stack development (CE)", name: "CodeX Code",
    blurb: "Build a working app from a given problem. Connect the user interface to the backend.",
    team: "2 to 4 members", minTeam: 2, maxTeam: 4,
    eligibility,
    duration: "4 hours", fee: "₹300 per team", portrait: "Killua_Zoldyck.webp",
  },
  {
    id: "aiml", category: "Technical", branch: "UI design (AI & ML)", name: "Weathering with Pixel",
    blurb: "Design the screens for a given problem and show how a user moves from one step to the next.",
    team: "Exactly 2 members", minTeam: 2, maxTeam: 2,
    eligibility,
    duration: "3 hours", fee: "₹200 per team", portrait: "Hina_Amano.webp",
  },
  {
    id: "it", category: "Technical", branch: "App repair (IT)", name: "From Legacy to Legendary",
    blurb: "Choose one of two broken apps. Use its source code to fix bugs and rebuild the interface.",
    team: "2 to 4 members", minTeam: 2, maxTeam: 4,
    eligibility,
    duration: "4 hours", fee: "₹300 per team", portrait: "Sung_Jinwoo.webp",
  },
  {
    id: "entc", category: "Technical", branch: "Circuit design (ENTC)", name: "Dr. Volt",
    blurb: "Turn an engineering problem into a circuit design that meets the given requirements.",
    team: "2 to 4 members", minTeam: 2, maxTeam: 4,
    eligibility,
    duration: "4 hours", fee: "Fee TBA", portrait: "Senku_Ishigami.webp",
  },
  {
    id: "esports", category: "Esports", branch: "Free Fire", name: "The Last Titan",
    blurb: "Team up for Free Fire. The tentative date is Friday, 12 February (Day 1).",
    team: "Exactly 4 players", minTeam: 4, maxTeam: 4,
    eligibility,
    duration: "4 hours", fee: "₹200 per team", portrait: "Eren_Yeager.webp",
  },
  {
    id: "bgmi", category: "Esports", branch: "BGMI", name: "The Last Shinobi",
    blurb: "Fight to be the last squad standing in BGMI. The tentative date is Saturday, 13 February (Day 2).",
    team: "Exactly 4 players", minTeam: 4, maxTeam: 4,
    eligibility,
    duration: "4 hours", fee: "₹200 per team", portrait: "Naruto_Uzumaki.webp",
  },
  {
    id: "drone", category: "Fun", branch: "Drone obstacle course", name: "Drone Bebop",
    blurb: "Take the controls and fly through the obstacles. Try to beat the high score for fun on either day.",
    team: "Solo", minTeam: 1, maxTeam: 1,
    eligibility,
    duration: "Both days", fee: "₹50 per person", portrait: "Spike_Spiegel.webp",
  },
];

export const eventCount = events.length;

export const eventCategoryOptions: ReadonlyArray<{
  value: EventCategory;
  label: string;
  note: string;
}> = [
  {
    value: "Technical",
    label: "Technical Competitions",
    note: "Choose a quiz, generative AI, full-stack development, UI design, app repair or circuit design.",
  },
  {
    value: "Esports",
    label: "Esports",
    note: "Select Free Fire or BGMI. Each game has its own registration for a squad of four.",
  },
  {
    value: "Fun",
    label: "Fun activities",
    note: "Fly solo at Drone Bebop on either festival day.",
  },
];

export const yearOptions = ["FE", "SE"] as const;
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
  {title: "Friday, 12 February", date: "Day 01 / 2027", desc: "Fly the Drone Bebop course solo. The Last Titan (Free Fire) is planned for Friday, subject to confirmation. Technical event slots are still pending."},
  {title: "Saturday, 13 February", date: "Day 02 / 2027", desc: "Drone Bebop continues on Saturday. The Last Shinobi (BGMI) is planned for Day 2, subject to confirmation."},
];
