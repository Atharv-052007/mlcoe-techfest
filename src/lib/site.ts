export const eligibility = "First- and second-year students from all branches and colleges can enter.";

export const site = {
  festName: "TECHZEST",
  edition: "2027",
  college: "MLCOE",
  collegeFullName: "Mukunddas Lohia College of Engineering",
  collegeLogo: "/mes-logo.png",
  datesLabel: "12 & 13 Feb 2027",
  durationLabel: "Two days · Nine events",
  heroLine: eligibility,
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
    id: "trivia", category: "Technical", branch: "Tech quiz", name: "Attack on Trivia",
    blurb: "Pool your knowledge and take on a team quiz about technology and computing.",
    team: "Exactly 2 members", minTeam: 2, maxTeam: 2,
    eligibility,
    duration: "2 hours", fee: "₹100 per team", portrait: "Levi.webp",
  },
  {
    id: "genai", category: "Technical", branch: "Gen AI Arena", name: "That Time I Prompted a New World",
    blurb: "Work in pairs to craft prompts, refine AI-generated results and submit your creation.",
    team: "Exactly 2 members", minTeam: 2, maxTeam: 2,
    eligibility,
    duration: "3 hours", fee: "₹150 per team", portrait: "Rimuru_Tempest.webp",
  },
  {
    id: "ce", category: "Technical", branch: "Computer Engineering (CE)", name: "CodeX Code",
    blurb: "Turn an assigned problem statement into a working application, from the interface to the backend.",
    team: "2 to 4 members", minTeam: 2, maxTeam: 4,
    eligibility,
    duration: "4 hours", fee: "₹300 per team", portrait: "Killua_Zoldyck.webp",
  },
  {
    id: "aiml", category: "Technical", branch: "CSE (AI & ML)", name: "Weathering with Pixel",
    blurb: "Design a user interface for the given problem. Show how a user would navigate your solution.",
    team: "Exactly 2 members", minTeam: 2, maxTeam: 2,
    eligibility,
    duration: "3 hours", fee: "₹200 per team", portrait: "Hina_Amano.webp",
  },
  {
    id: "it", category: "Technical", branch: "Information Technology (IT)", name: "From Legacy to Legendary",
    blurb: "Choose one of two broken applications. Use the supplied source code to fix bugs, rebuild the interface and improve the app.",
    team: "2 to 4 members", minTeam: 2, maxTeam: 4,
    eligibility,
    duration: "4 hours", fee: "₹300 per team", portrait: "Sung_Jinwoo.webp",
  },
  {
    id: "entc", category: "Technical", branch: "Electronics & Telecommunication (ENTC)", name: "Dr. Volt",
    blurb: "Design a circuit that meets the requirements of the assigned engineering challenge.",
    team: "2 to 4 members", minTeam: 2, maxTeam: 4,
    eligibility,
    duration: "4 hours", fee: "Fee TBA", portrait: "Senku_Ishigami.webp",
  },
  {
    id: "esports", category: "Esports", branch: "Free Fire", name: "The Last Titan",
    blurb: "Drop into Free Fire with your squad of four. Tentatively scheduled for Day 1.",
    team: "Exactly 4 players", minTeam: 4, maxTeam: 4,
    eligibility,
    duration: "4 hours", fee: "₹200 per team", portrait: "Eren_Yeager.webp",
  },
  {
    id: "bgmi", category: "Esports", branch: "BGMI", name: "The Last Shinobi",
    blurb: "Take your squad into BGMI and fight to be the last team standing. Tentatively scheduled for Day 2.",
    team: "Exactly 4 players", minTeam: 4, maxTeam: 4,
    eligibility,
    duration: "4 hours", fee: "₹200 per team", portrait: "Naruto_Uzumaki.webp",
  },
  {
    id: "drone", category: "Fun", branch: "Drone obstacle course", name: "Drone Bebop",
    blurb: "Fly a drone through the obstacle course and try to beat the high score. Join for fun on Day 1 or Day 2.",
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
    note: eligibility,
  },
  {
    value: "Esports",
    label: "Esports",
    note: eligibility,
  },
  {
    value: "Fun",
    label: "Fun activities",
    note: eligibility,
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
  {title: "Friday, 12 February", date: "Day 01 / 2027", desc: "Drone Bebop is open. The Last Titan (Free Fire) is tentatively scheduled for Day 1. Venues and start times will be announced here."},
  {title: "Saturday, 13 February", date: "Day 02 / 2027", desc: "Drone Bebop is open again. The Last Shinobi (BGMI) is tentatively scheduled for Day 2. Venues and start times will be announced here."},
];
