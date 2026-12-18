export const site = {
  festName: "AKATSUKHI",
  edition: "2027",
  college: "MLCOE",
  datesLabel: "12–13 Feb 2027",
  durationLabel: "Two days · Seven competitions",
  heroLine: "Six technical competitions for first- and second-year students from any college, plus Esports exclusively for MLCOE students.",
  prizePoolLabel: "Prize pool to be announced",
  registrationOpens: "To be announced",
  applyUrl: "#register",
  devfolioSlug: "",
  // Unpublished fields for optional components.
  venue: "To be announced",
  city: "",
  timeLabel: "To be announced",
  countdownTarget: "2027-02-12T00:00:00+05:30",
  email: "",
  socials: [] as {label: string; href: string}[],
};

export type Competition = {
  id: string;
  category: "FY" | "SY" | "Common" | "Internal";
  branch: string;
  name: string;
  blurb: string;
  team: string;
  duration?: string;
  fee?: string;
  portrait: string;
  proposed?: boolean;
};

export const events: Competition[] = [
  {
    id: "trivia", category: "FY", branch: "Tech quiz", name: "TechTrivia",
    blurb: "Pool your knowledge and take on a team quiz about technology and computing.",
    team: "2–4 members", duration: "About 2 hours", portrait: "Naruto_Uzumaki.png",
  },
  {
    id: "genai", category: "FY", branch: "Prompt to Creation", name: "GenAI Arena",
    blurb: "Work in pairs to craft prompts, refine AI-generated results and submit your creation.",
    team: "Exactly 2 members", duration: "2–3 hours", portrait: "Satoru_Gojou.jpg",
  },
  {
    id: "ce", category: "SY", branch: "Computer Engineering (CE)", name: "Mini Full-Stack Development Hackathon",
    blurb: "Turn an assigned problem statement into a working application, from the interface to the backend.",
    team: "2–4 members", duration: "4 hours", portrait: "Levi.png",
  },
  {
    id: "aiml", category: "SY", branch: "CSE (AI & ML)", name: "Creative UI Challenge",
    blurb: "Design a user interface for the given problem. Show how a user would navigate your solution.",
    team: "2–4 members", duration: "4 hours", portrait: "Tanjirou_Kamado.jpg",
  },
  {
    id: "it", category: "SY", branch: "Information Technology (IT)", name: "Code Revival",
    blurb: "Choose one of two broken applications. Use the supplied source code to fix bugs, rebuild the interface and improve the app.",
    team: "2–4 members", duration: "3 hours", portrait: "Ichigo_Kurosaki.png",
  },
  {
    id: "entc", category: "SY", branch: "Electronics & Telecommunication (ENTC)", name: "Circuit Designing Challenge",
    blurb: "Design a circuit that meets the requirements of the assigned engineering challenge.",
    team: "2–4 members", duration: "4 hours", portrait: "Izuku_Midoriya.jpg",
  },
  {
    id: "esports", category: "Common", branch: "MLCOE students only", name: "Esports",
    blurb: "Squad up for BGMI or Garena Free Fire. The final game has yet to be confirmed.",
    team: "Exactly 4 players", fee: "Fee per student TBD", portrait: "esports.svg",
  },
  {
    id: "eggverse", category: "Internal", branch: "MLCOE first-years only", name: "EggVerse",
    blurb: "Join your classmates for a free team activity on the smartboard. Exclusive to first-year MLCOE students.",
    team: "2–4 members", fee: "Free entry", portrait: "Monkey_D_Luffy.png", proposed: true,
  },
];

export const competitionCount = events.filter(event => event.category !== "Internal").length;

export const milestones = [
  {title: "Friday, 12 February", date: "Day 01 / 2027", desc: "Opening day of MLCOE Techfest. The event lineup, venues and start times for Friday will be announced here."},
  {title: "Saturday, 13 February", date: "Day 02 / 2027", desc: "The second and final day of Techfest. Saturday’s competition slots and venue details are still being finalised."},
];

// Compatibility with the unused starter sections.
export const tracks = events.map(event => ({...event, glyph: event.category, color: "#f6bd33"}));
export const prizes: {rank: string; amount: string; note: string; featured: boolean}[] = [];
export const sponsors: {name: string; tier: string}[] = [];
export const testimonials: {name: string; quote: string; detail: string; initials: string}[] = [];
