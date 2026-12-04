# Spec Delta: Immersive redesign — "Enter the Ocean. Become the Change."

Status: in progress (2026-12-04) · Original spec: [SPEC.md](SPEC.md) (V1, shipped as `v1.0.0`)

## Objective
Turn the working V1 into an immersive, cinematic experience: a skippable 3D intro, a hero built around the
ocean, scroll-driven chapters that alternate between environments (surface → lagoon → reef → abyss → sand
studio), real photography, an underwater 3D arcade for Ocean Quest and a bright product showroom for Smart
Gear. **The backend, data, actions and authorization do not change.**

## Current behaviour
Every page uses the same navy background with rounded cards. One shader plane sits on the landing page. There
are no photographs: campaign covers are generated SVG waves. Ocean Quest uses a 2D SVG wheel, Smart Gear uses
flat product images, and Explore shows plain map pins.

## New behaviour
1. **Art direction:** environment palettes (surface, lagoon, reef, abyss, sand), with light sections alongside
   the dark ones. Barlow Condensed for giant chapter words, mono labels with `NN / 06` counters, Fraunces for
   editorial headings, Inter for body text. Sand grain texture. Lenis smooth scrolling. A custom cursor on fine
   pointers.
2. **Intro (homepage, once per session):** an R3F ocean awakens, a big shader swell rolls in, the camera dives,
   spray particles rise, and a stylised surfer crosses the wave and disappears. Then the logo, the slogan and a
   mask transition into the hero. It runs on a GSAP timeline, has a **Skip** button and Esc, and is skipped
   entirely for reduced motion, no WebGL or Save-Data.
3. **Hero:** the ocean reacts to the mouse (ripple uniform), with particles, a looping surfer, mask-reveal
   typography, the new copy, and magnetic CTAs ("Join the Swell", "Explore the Ocean").
4. **Landing chapters (GSAP ScrollTrigger), each with its own effect:**
   - a pinned dive below the surface with words scrubbed in;
   - stats that count up;
   - a campaign story where a photo grows to full bleed;
   - an accordion of community photos;
   - a challenges arena;
   - an Ocean Quest teaser;
   - a Smart Gear studio;
   - a return-to-surface call to action.
5. **Campaigns:** an editorial chapter layout (text, stats and CTA on the left, a large real photo with progress
   on the right) with an accent colour per campaign type. Photo covers by type replace the generated waves.
   The Studio shows a live poster preview beside the steps.
6. **Challenges:** an arena with team emblems generated per group, animated leaderboards and achievement
   counters.
7. **Ocean Quest:** an underwater arcade with a 3D circular mission table and a wheel of extruded segments,
   emissive rim lights, caustic particles and a camera that dollies in on the result. Mystery Cards tilt with
   cursor-following light, with designs per card kind. A circular Community Jackpot with illuminated milestones.
   The existing server rules stay unchanged.
8. **Smart Gear showroom:** a bright studio environment with floating products. A viewer that turns through the
   product's **real photos** (drag or arrow keys, plus zoom), and an interactive **schematic** (generic drawn bike
   or sock) whose hotspots link to the data sections. The adaptive sheet stays as it is.
9. **Explore:** custom category markers, layer toggles, and a selection panel with a photo, the details and
   links.
10. **Credits page** for photo attribution (CC BY and CC BY-SA require it).

## Honest constraints (decided)
- **No invented 3D product models:** no reliable, licensed GLB exists for these Decathlon products, so they are
  shown as real photo cutouts plus a labelled schematic, as the brief allows.
- **No video in V1 of the redesign:** no light, properly licensed clip was sourced in time. Motion comes from
  WebGL and CSS instead; a video slot can be added through the media manifest.
- **The surfer is stylised and built procedurally** (board plus figure) rather than a downloaded model.
- **Photos** come from Wikimedia Commons under public domain, CC0, CC BY or CC BY-SA, with the author and
  licence recorded in `src/config/media.json` and shown on `/credits`.
- **GSAP and Motion both stay,** with distinct roles: GSAP + ScrollTrigger for timeline and scroll choreography;
  Motion for React component state (layout and presence). No third animation system.

## Success criteria
- Every V1 feature, route, action and test keeps working: the existing e2e suite passes, with selectors
  updated only where visible copy changed on purpose.
- The intro can be skipped, never repeats within a session, and falls back for reduced motion, no WebGL or
  Save-Data.
- Pages work without WebGL, have no horizontal scroll at phone width, and axe reports 0 serious or critical
  issues.
- The 3D scenes are lazy-loaded, pause off-screen and are disposed on unmount.

## Tasks
- [ ] R1 Design system (tokens, fonts, texture, Lenis, GSAP setup, cursor, media manifest, credits)
- [ ] R2 Intro + hero 3D (shader swell, particles, surfer, mouse ripple, timeline, skip/fallback)
- [ ] R3 Landing scroll chapters
- [ ] R4 Ocean Quest arcade (3D table/wheel, tilt cards, circular jackpot)
- [ ] R5 Smart Gear showroom (photo turntable, schematic hotspots, studio catalog)
- [ ] R6 Campaigns editorial + photo covers + studio poster preview
- [ ] R7 Challenges arena + Explore map panel
- [ ] R8 QA: build, full e2e, axe, mobile, fixes, docs
