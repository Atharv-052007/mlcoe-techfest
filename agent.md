# Multi-Agent Orchestration Playbook (`agent.md`)

## Default Execution Model
For every non-trivial feature, redesign, or optimization task in this repository, spawn **as many parallel specialist agents as the task cleanly shards into** using **Antigravity Gemini 4 Neon (XHigh)**:

- **Tool**: `delegate_task` (`mcp_t3-code_delegate_task`)
- **Provider Instance**: `antigravity_6`
- **Model**: `gemini-4-neon`
- **Options**: `{ "thought_level": "xhigh" }`
- **Isolation**:
  - Use `isolation: "shared"` when delegating parallel slices on top of the active working tree, with **strictly disjoint, non-overlapping file ownership** per agent.
  - Use `isolation: "worktree"` only when independent commits/PRs from HEAD are explicitly desired.

## Parallel Sharding Strategy
Always decompose incoming requests into independent specialist tracks and run them simultaneously:

1. **UI / Interaction Specialist**: Component markup, interactive animations, accessibility, and scoped CSS Modules.
2. **Media & Next.js Config Specialist**: Image compression/WebP/AVIF conversion, unused asset cleanup, `src/lib/site.ts`, and `next.config.ts` caching/optimization.
3. **WebGL & Canvas Performance Specialist**: `city.ts`, `blades.ts`, `energy.ts`, `assembleTrophy.ts` (instancing, offscreen/tab-hidden pausing, batching, zero per-frame allocations).
4. **Runtime, Scroll & Bundle Splitting Specialist**: Dynamic imports for heavy libraries (`three`), rAF-throttled scroll handlers, zero forced reflows, resource preloading.
5. **CSS Paint & Compositing Specialist**: `globals.css`, `eclipse.css`, `festival.css`, CSS Modules (`content-visibility`, containment, GPU-composited transforms, dead-CSS removal).
6. **Read-Only Quality, Dead-Code & Core Web Vitals Auditor**: Audits unused files, bundle weight, hydration/LCP/CLS/INP risks, branding consistency, and accessibility without editing files.

## Coordination Rules
- Call `orchestrator_capabilities` once per thread before the first `delegate_task` to confirm `antigravity_6` and `gemini-4-neon` (`thought_level: "xhigh"`).
- Define explicit file ownership and interface contracts (class hooks, asset filenames, prop shapes) in every child brief so edits never collide.
- Never poll running delegates; wait for completion notifications, then integrate, resolve any cross-cutting audit findings, and run `npx tsc --noEmit`, `npm run lint`, and production/live verification.
- Child agents do their assigned slice themselves and do not spawn nested subagents.

## Repository Conventions
- **Brand**: `TECHZEST` / `MLCOE TechZest` (never `Akatsukhi` or `Techfest`).
- **Typography**: `Space Grotesk` (display), `Plus Jakarta Sans` (body), `JetBrains Mono` (labels/metadata).
- **Surface Palette**: Navbar warm white `var(--paper)` (`#efe8dc`), dark ink `var(--ink)` (`#0c0819`), gold accent `var(--fire)` (`#f6bd33`).
- **Copy Rule**: Zero em dashes (`—`) or en dashes (`–`) anywhere in UI copy, metadata, or assets.
