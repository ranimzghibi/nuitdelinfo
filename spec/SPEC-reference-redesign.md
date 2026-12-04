# Delta spec — "Swell Editorial" redesign from the user's reference

Supersedes the art direction of `SPEC-immersive-redesign.md` (dark, multi-environment).
Features, routes, data, server actions and accessibility contracts are unchanged.

## Reference

Pinterest pin → Dribbble shot "Red Bull Surfing – Landing Page" (Mario Wahl for HY.AM Studios).
Analysed from the shot's 58-frame GIF (5.8 s). We adopt its **design language only**: no Red Bull
name, logo, athletes or copy.

| Element in the reference | Ocean Pulse translation |
|---|---|
| Bright daylight surf photo, pale sky → turquoise water → white foam | Licensed CC0 barrel photo (Sunset Beach, Ben Warren) |
| One giant heavy word behind the surfer; surfer and spray in front | "SURF / CONNECT / PROTECT" cycling word between the photo and a hand-built cut-out (surfer, board, lip spray, foam) |
| Centered logo, tiny bold uppercase letter-spaced nav under it | Same header on every page; account area on the right; menu on mobile |
| Left vertical rail of small icons (social) | Rail of real quick actions (log a session, report, map) — no invented social accounts |
| "Explore ↓" thin arrow | Same, links to the next chapter |
| Scroll: the wave rises to fill the screen; white statement over water; foamy edge wipes up to a white page; statement turns teal | Pinned scrub using the same photo: its real whitewater is the foam wipe |
| "STORIES": giant vertical word, staggered photo cards with soft shadows over light-grey panels, tiny rotated category label, bold mono title, red rule + "More", outlined "ALL STORIES" button, wave photo in a corner | Campaigns, Challenges, Quest and Gear chapters use this editorial pattern; coral replaces red |

## Design system

- Surfaces: white canvas, light-grey panels (`paper`), turquoise `water` sections with white text.
- Type: Archivo (variable width/weight) for display and body; JetBrains Mono bold for card titles and labels.
- Shapes: square corners, thin black outlines for secondary actions, soft long shadows on photo cards.
- Accent: teal for links and data, coral rule for "More", gold only for Quest highlights.
- Every text pair ≥ 4.5:1 (large display ≥ 3:1), checked in `src/config/palette.test.ts`.
- Motion: GSAP ScrollTrigger + Lenis (kept). Reduced motion shows final states. Intro becomes a short
  daylight reveal (photo settles, word rises behind the surfer), skippable, once per session.

## Constraints

- Photos only from licensed sources, credited on `/credits`; cut-outs marked as modified.
- No impersonation of the reference brand; no invented stories, athletes, events or social links.
- 3D stays where it earns its place (Quest mission table); the landing is photographic like the reference.

## Tasks

- [x] S1 Foundation: tokens, fonts, primitives, header/rail/footer, semantic class migration across pages
- [x] S2 Landing: hero with cut-out depth, intro, dive + foam wipe, editorial chapters, final call
- [x] S3 Pages: photo banner page header, editorial campaign/challenge cards, water-themed Quest, light map and charts
- [ ] S4 QA: gate, e2e (desktop + mobile), axe, overflow, screenshots, docs, commit
