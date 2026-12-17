# TECHNOVA — College Tech Fest Website

A scroll-driven, Innerve-style hackathon/tech-fest website built for a college
client. One page, everything editable from a single config file.

## Stack (the "skills" used on innerve.tech, installed here)

| Skill | Package | Used for |
| --- | --- | --- |
| Next.js 16 (App Router) + React 19 + TypeScript | `next`, `react`, `react-dom` | Framework, routing, `next/font` |
| Tailwind CSS v4 | `tailwindcss`, `@tailwindcss/turbopack` | Utility styling, `@theme` colours/fonts |
| GSAP + ScrollTrigger (+ `@gsap/react`) | `gsap`, `@gsap/react` | Hero intro, scroll reveals, prize counter, section scrubbing |
| Lenis | `lenis` | Buttery smooth scrolling, synced to ScrollTrigger via GSAP ticker |
| Three.js | `three`, `@types/three` | WebGL 3D "corridor" pinned to scroll in the Timeline section |
| Google Fonts (self-hosted by `next/font`) | Anton (display) + Inter (body) | Big poster typography |
| Devfolio apply button | Official Devfolio script | Registration CTA (enable with a slug, see below) |
| Google Tag Manager | `next/script` | Analytics (enable with an env var, see below) |

## Run it

```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # production build
npm start
npm run lint
```

## Make it yours (client customisation)

**Everything content-related lives in [`src/lib/site.ts`](src/lib/site.ts)** —
fest name, college, dates, venue, countdown target, prize pool, tracks,
timeline milestones, prizes, testimonials, sponsors and socials. Search that
file for `TODO(CLIENT)` markers.

### Registration button
- Quick way: set `applyUrl` in `site.ts` to the real register link
  (Devfolio event page, Google Form, or college portal).
- Devfolio way: set `devfolioSlug` in `site.ts` to your hackathon slug
  (from the Devfolio dashboard). The button then automatically becomes the
  official Devfolio apply button, like Innerve's.

### Sponsor logos
Drop real logo files into `public/sponsors/` and replace the dashed
placeholder tiles in `src/components/Sponsors.tsx` with `next/image`
pointing at those files.

### Colours & fonts
- Colours: `@theme` block in `src/app/globals.css` (`--color-paper`, `--color-ink`, `--color-flame`, `--color-gold`).
- Fonts: loaded in `src/app/layout.tsx` (`next/font/google`) and mapped to the `font-display` / `font-sans` utilities.

### Analytics (GTM)
Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_GTM_ID=GTM-XXXXXXX`
to enable Google Tag Manager. Leave it empty to disable.

## Project structure

```
src/
  lib/site.ts              ← CLIENT CONFIG: all fest content in one place
  lib/scroll.ts            ← Shared Lenis instance + smooth scroll-to helper
  app/
    layout.tsx             ← Root layout, fonts, metadata (Next.js 16)
    page.tsx               ← Home page composition
    globals.css            ← Tailwind v4 theme, marquee/keyframes
  components/
    SmoothScroll.tsx       ← Lenis + GSAP ticker sync
    ScrollAnimations.tsx   ← data-reveal / data-reveal-group scroll reveals
    Nav.tsx                ← Fixed pill nav + mobile menu
    Hero.tsx               ← 200svh sticky hero, letter intro, tapes, parallax
    Countdown.tsx          ← Live countdown to kickoff
    ApplyButton.tsx        ← Devfolio / register CTA
    Tracks.tsx             ← Track rows with hover patterns
    Timeline3D.tsx         ← Three.js corridor pinned to scroll
    Prizes.tsx             ← Animated prize-pool counter + cards
    Voices.tsx             ← Testimonials
    Sponsors.tsx           ← Sponsor tiles
    Footer.tsx             ← Register CTA, contact, big wordmark
    GoogleTagManager.tsx   ← Optional GTM (env-controlled)
```

## Notes for the developer

- Built on **Next.js 16** (Turbopack by default, Tailwind via the
  `@tailwindcss/turbopack` loader in `next.config.ts`, async request APIs,
  `LayoutProps<'/'>` route helpers). Read `node_modules/next/dist/docs/`
  before changing framework-level code — APIs differ from older Next.js.
- Animations respect `prefers-reduced-motion`: Lenis, GSAP reveals and the
  Three.js pin are disabled/reduced for those users.
- `npm run lint` currently shows peer-dependency warnings between
  ESLint 10 (from create-next-app) and some `eslint-config-next` plugins
  that declare support up to ESLint 9. The build does not run the linter
  in Next.js 16; pin `eslint` to `^9` if you want warning-free lint output.

## Deploy

Deploy to Vercel (zero config for Next.js): import the repo, set
`NEXT_PUBLIC_GTM_ID` if used, done. Or any Node host with
`npm run build && npm start`.
