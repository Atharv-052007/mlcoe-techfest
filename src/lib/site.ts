/**
 * CLIENT CONFIG — edit everything for the college / fest here.
 * All sections on the home page read their content from this file.
 */
export const site = {
  // TODO(CLIENT): replace with the real fest + college names.
  festName: "AKATSUKHI",
  edition: "2027",
  college: "Your College Name",
  venue: "Your College Campus",
  city: "Pune, India",

  datesLabel: "20–21 Feb 2027",
  timeLabel: "09:00 IST",
  durationLabel: "24 Hours · 8 Tracks",
  heroLine:
    "A 24-hour student hackathon in Pune. Form a team and build across eight tracks.",
  registrationOpens: "15 Dec 2026",

  // Countdown target (ISO, IST). TODO(CLIENT): set the real kickoff date/time.
  countdownTarget: "2027-02-20T09:00:00+05:30",

  prizePoolValue: 500000, // ₹ amount animated by the counter
  prizePoolLabel: "₹5,00,000+ Prize Pool",

  // TODO(CLIENT): put the real registration link (Devfolio / Google Form / portal).
  applyUrl: "#register",
  // TODO(CLIENT): paste the Devfolio hackathon slug to enable the official
  // Devfolio apply button automatically, e.g. devfolioSlug: "technova-2026".
  devfolioSlug: "",

  email: "techfest@yourcollege.edu",
  socials: [
    { label: "Instagram", href: "#" },
    { label: "LinkedIn", href: "#" },
    { label: "X (Twitter)", href: "#" },
    { label: "YouTube", href: "#" },
  ],
} as const;

export type Track = {
  name: string;
  blurb: string;
  glyph: string;
  color: string;
};

export const tracks: Track[] = [
  { name: "AI / ML", blurb: "Train a model or build an assistant that solves a real task.", glyph: "AI", color: "#e8500a" },
  { name: "Web3 & Blockchain", blurb: "Build a decentralised app or verify records with smart contracts.", glyph: "W3", color: "#7c5cff" },
  { name: "HealthTech", blurb: "Help patients reach care or make daily work easier for clinicians.", glyph: "+", color: "#0e9f6e" },
  { name: "FinTech", blurb: "Make payments, savings or credit more accessible.", glyph: "₹", color: "#c9a227" },
  { name: "EduTech", blurb: "Help students practise a skill or teachers spot learning gaps.", glyph: "EDU", color: "#2470e0" },
  { name: "GameDev", blurb: "Turn one game mechanic into a playable prototype in 24 hours.", glyph: "GM", color: "#d6336c" },
  { name: "CyberSecurity", blurb: "Help people spot scams, protect accounts or safeguard data.", glyph: "CS", color: "#0b7285" },
  { name: "Open Innovation", blurb: "Bring a problem outside the other tracks and prototype a solution.", glyph: "OI", color: "#e8590c" },
];

export const milestones = [
  {
    title: "Registrations Open",
    date: "15 Dec 2026",
    desc: "Form a team of 2–5, pick your track and claim your seat. Limited spots — first come, first served.",
  },
  {
    title: "Team Formation & Ideation",
    date: "Jan 2027",
    desc: "Meet your squad, lock your idea, and sketch the product before the clock starts.",
  },
  {
    title: "Hackathon Kickoff",
    date: "20 Feb 2027 · 09:00 IST",
    desc: "The 24-hour build begins. Meet your mentors and start prototyping.",
  },
  {
    title: "Judging & Mentorship",
    date: "21 Feb 2027",
    desc: "Builders present to mentors and judges. Feedback rounds, demos and final polish.",
  },
  {
    title: "Finale & Awards",
    date: "21 Feb 2027 · Evening",
    desc: "The winning teams take home the bounty — cash, goodies, certificates and glory.",
  },
] as const;

export const prizes = [
  { rank: "1st Prize", amount: "₹1,50,000", note: "Plus goodies, merch & internship opportunities.", featured: true },
  { rank: "2nd Prize", amount: "₹75,000", note: "Plus goodies, merch & internship opportunities.", featured: false },
  { rank: "3rd Prize", amount: "₹40,000", note: "Plus goodies, merch & internship opportunities.", featured: false },
  { rank: "Best Beginner Team", amount: "₹25,000", note: "For the team building for the very first time.", featured: false },
  { rank: "People's Choice", amount: "₹15,000", note: "Voted live by participants on demo day.", featured: false },
] as const;

export const testimonials = [
  {
    quote:
      "The best-organised hackathon we have attended in years. Mentors were available at 3 AM and the judging was genuinely fair.",
    name: "Team Placeholder",
    detail: "Winner, Last Edition",
    initials: "TP",
  },
  {
    quote:
      "We came with a rough idea and left with a working product. The energy on campus during those 24 hours was unreal.",
    name: "Team Placeholder",
    detail: "Runner-up, Last Edition",
    initials: "TP",
  },
  {
    quote:
      "Food, facilities, sponsor support — everything just worked. Repeatedly the judges dug into our product instead of slides.",
    name: "Team Placeholder",
    detail: "Best Beginner Team, Last Edition",
    initials: "TP",
  },
] as const;

// TODO(CLIENT): replace names with real sponsor names and drop logo files
// into public/sponsors/, then swap the tile for a next/image logo.
export const sponsors = [
  { name: "Title Sponsor", tier: "Title Sponsor" },
  { name: "Platinum Sponsor", tier: "Platinum Sponsor" },
  { name: "Gold Sponsor", tier: "Gold Sponsor" },
  { name: "Bronze Sponsor", tier: "Bronze Sponsor" },
  { name: "Event Partner", tier: "Event Partner" },
  { name: "Platform Partner", tier: "Platform Partner" },
  { name: "Community Partner", tier: "Community Partner" },
  { name: "Supporting Partner", tier: "Supporting Partner" },
] as const;

