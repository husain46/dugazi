# DUGAZI — build prompts

Usage: new Claude Code chat → type `Run prompt NN`. Claude reads CLAUDE.md + PROGRESS.md + this section only.
Every prompt ends the same way: `npm run build` passes, PROGRESS.md updated, commit + push, short report.

---

## Prompt 00 — Setup
1. Git: run `git rev-parse --show-toplevel`. If it is not this `dugazi` folder, run `git init -b main` here.
2. Scaffold Next.js in a temp folder (this folder already has docs/, .claude/, CLAUDE.md):
   `npx create-next-app@latest _tmp --ts --tailwind --app --eslint --src-dir --import-alias "@/*" --use-npm --yes`
   Move everything from `_tmp` into this folder. Do NOT overwrite docs/, .claude/ or CLAUDE.md (if _tmp has its own CLAUDE.md or AGENTS.md, delete those). Delete `_tmp`.
3. Install: `gsap lenis three @react-three/fiber @react-three/drei zustand howler ffmpeg-static @types/three @types/howler`.
4. Create `public/assets/{products,models,walkup,turntable,film,about,rail,sfx,logo}` with a `.gitkeep` in each.
5. Create `src/data/products.ts` (name, slug, price, gsm, colours[], category, fit, drop):
   Chest Stamp Tee 795/180/Cinnamon, Grey Melange · Side Note Tee 795/180/Moon White · Gravitational Tee 895/180/Off White slub · Loud Front Tee 955/220/Off White boxy · Osseous Tee 1095/240/Beige acid wash oversized · Robotic Angel Tee 1195/240/Black oversized · Crest Polo 955/230/Black, Royal Navy · Linen Club Polo 1085/180/Fawn, Sea Green · Heritage Rugby Polo 1395/240/Green-Blue stripe · Authentic Jogger 1195/280/Black · Revolutionary Jogger 1195/280/Sand Beige · Heavy Jogger 1195/270/Grey Melange · DZ Leisure Pants 1195/240/Navy.
   Also add the 5 walk-up looks (model 1–5 → which top + bottom) using these products.
6. Tailwind tokens (colours, fonts, glass utility), the 4 fonts via next/font, `<Grain/>` component, Lenis in the root layout, an empty page for every route with a big Anton placeholder heading on burgundy.
7. Create `docs/PROGRESS.md` with a checklist of prompts 00–15.
8. README.md: `# dugazi`, one-line description, how to run.
9. Remote: `https://github.com/husain46/dugazi.git` (replace if one exists). Commit `prompt 00: setup`, `git push -u origin main`.
10. Report the folder structure and the exact asset file names I should drop in (from CLAUDE.md).

## Prompt 01 — Design system + components
Build the reusable pieces, all in the CLAUDE.md design system:
- Buttons (primary burgundy, cream ghost, magnetic hover with GSAP quickTo), Glass panel, Price tag (cream tag with hole, mono price), Hotspot dot (pulse), Line-card (dot → line → burgundy card), Size chips, Slash label (`COTTON / 240 GSM`), Section heading with SplitText reveal, Text-scramble component, Velocity marquee, DZ logo SVG component.
- Header: DZ mark, Shop / Drop / About, search icon, bag icon with count. Transparent over hero, glass after scroll. Mobile: full-screen burgundy menu with staggered links.
- Footer shell (final version comes in prompt 11).
- A hidden `/lab` page showing every component on burgundy, cream and nero backgrounds so I can review them.

## Prompt 02 — Preloader, cursor, transitions, sound
- Preloader: cream thread draws the DZ mark (SVG stroke), counter 000→100 in Anton, then burgundy curtains split to reveal the page. Only on first visit per session.
- Custom cursor (desktop only): small cream dot (needle), grows with a label ("View", "Drag", "Play") over interactive things.
- Page transitions between routes: burgundy curtain wipe + logo flash, using GSAP.
- Sound system with Howler: off by default, toggle in the header, sounds: swoosh, tick, bag (placeholder tiny tones if sfx files missing).
- Reduced-motion: skip preloader animation and transitions.

## Prompt 03 — Hero + manifesto
- Hero (home): full-screen. Layer 1: giant DUGAZI in Anton across the screen. Layer 2: model (hero.mp4 or still/placeholder) cut out IN FRONT of the word, KENLESS-style. Slow push-in on scroll (ScrollTrigger scrub).
- Cursor lens: a circle following the mouse that reveals the cotton-macro texture (WebGL circle-mask shader, or CSS mask fallback). Mobile: lens auto-floats slowly.
- Small corner info: "RECORD 03 / SS '26", "100% COTTON / MADE IN INDIA", CTA "Shop the drop".
- Manifesto section: "India's answer to polyester world." line-by-line SplitText reveal on cream, then the velocity marquee.

## Prompt 04 — Walk-up lineup (desktop)
- Pinned section. Scroll scrubs a canvas image sequence of model 1 walking from the back of the studio to camera; at the end he poses. Continue scrolling: he slides aside with a shader dissolve, model 2 walks up… through model 5.
- Name + look shown per model (e.g. "LOOK 01 — Heritage Rugby Polo / Authentic Jogger") with slash labels.
- After model 5: all five settle into one clean straight line on a reflective floor (mirrored, faded reflection), dark-to-light studio gradient, "RECORD 03 · AVAILABLE NOW" above.
- Frame extraction: a script `scripts/frames.mjs` using ffmpeg-static that turns `walkup/model-N.mp4` into webp frames (60–90 per clip, 1280px desktop / 720px mobile). If clips are missing, build placeholder frames (cream silhouette growing toward the camera on a burgundy gradient) so the scene still works.
- Preload frames progressively; never block the page.

## Prompt 05 — Lineup hover + mobile walk-up
- Lineup hover: hovered model gets spotlight, others dim to 30%. Hotspot dots on top and bottom. Line-cards slide out with product photo, name, price, "Add". Clicking opens the product page.
- Mobile: lighter frame sets, shorter pin, tap a model to show cards in a bottom sheet. Must feel smooth at 390px.

## Prompt 06 — Cotton scenes + Why DZ
- "Only cotton allowed": Three.js points sampled from the model image burst into thousands of cotton particles, swirl, then form the words ONLY COTTON ALLOWED. Counters count up: 100% COTTON · 0% POLYESTER · 280 GSM. Mobile: fewer particles.
- Polyester melt: shiny plastic texture dissolves (GLSL noise) into a soft cotton weave as you scroll, one line of copy.
- Why DZ: 4 glass cards with 3D tilt (Combed cotton · Preshrunk · Water-based inks · Made in India) + GSM slider 180→280 that makes a 3D fabric plane thicker and changes the label.

## Prompt 07 — Make your outfit
- Puma-style screen on burgundy: left = glass grid of items with search and categories (Tees, Polos, Bottoms); right = model wearing the current look, rotate arrows at the feet.
- Picking an item swaps it on the model with GSAP Flip (use product photos layered on a base model/silhouette). Total price ticker. "Add full look" puts both items in the bag.

## Prompt 08 — Hanger rail + shop page
- Home rail section + full `/shop` page in the same style: dark gallery wall, each product hangs from a thin ceiling wire on a STAINLESS-STEEL hook hanger (SVG/CSS steel with gradient highlights), a spotlight and a pool of light on the floor under each piece.
- Hover: steel glint sweeps across the hook, hanger swings (spring physics), cream price tag sways, others dim, cloth-wave shader ripple on the product image. Tap → product page.
- Shop: filter chips (All, Tees, Oversized, Polos, Joggers, Shorts, Drop), sort by price, GSM filter. Horizontal drag on desktop rail, vertical grid on mobile.

## Prompt 09 — Product page (the showpiece)
Follow the "Product page flow" in CLAUDE.md exactly:
- Shared-element morph from card to page (GSAP Flip or View Transitions).
- Full-screen model in a dark studio, slash labels around him, product name text-scramble.
- Cream price tag hanging from a steel hook on a string (verlet/spring swing), arrow pointing to the shirt.
- Pinned scroll: 72-frame turntable (`turntable/<slug>` frames, or placeholder turn made from front/back product photos with a 3D flip) rotates 360°. Rotate arrows at feet.
- Zoom boxes pop out at key angles: chest print, back print, collar stitching, weave.
- When the turn ends: burgundy floods the screen → glass outfit view (items grid + model + hotspots + line-cards with price), size chips, size guide drawer, "Add to bag", "Add full look", "Buy now".
- Below: complete the look, fabric & care, reviews placeholder section clearly labelled "reviews connect from Shopify".

## Prompt 10 — Bag
- Zustand store (items, size, qty, persist in localStorage with try/catch).
- Fly-to-bag: product image flies along a curve to the bag icon, icon bounces, count ticks, swoosh sound.
- Drawer from the right: items with size/qty edit, "Free shipping unlocked", complete-the-look suggestion, DZ Circle 10% off note, subtotal in ₹, Checkout → demo screen "Checkout runs securely on DUGAZI's Shopify" with a nice animation.
- Works on every page, Esc closes, focus trapped, mobile full-height sheet.

## Prompt 11 — Floating tee, drop film, seen on, DZ Circle, footer
- Floating tee: Gandaberunda tee (floating-tee.mp4, or a three.js plane with the product photo) turning slowly in a burgundy room, back print as the hero.
- Drop film: full-width, plays when in view, pauses when out, sound toggle, title card "RECORD 03" + date. Placeholder: animated burgundy title sequence.
- Seen on: creator reels in phone frames, horizontal scroll, play on hover/tap. "Born on the court."
- DZ Circle: email signup (10% off first order), magnetic input, success animation (no real submit).
- Footer: giant DUGAZI made of particles that turns into chrome 3D text on scroll (three.js), links, Instagram @dugazi_, contact +91 8169991725 · dugazi.care@gmail.com.

## Prompt 12 — About + Drop page
- About: founder section (sun-halo portrait on burgundy; silhouette if no photo), workshop (sparks, parallax), steel→thread DZ logo morph, Gandaberunda SVG line draw with the line "A bird that never forgets where it came from.", horizontal pinned timeline, values glass cards.
- Drop page `/drop`: RECORD 03 hero with countdown, the lineup, drop film, products of the drop.

## Prompt 13 — Swap in real assets
- Scan `public/assets/`. For every real file present: run `scripts/frames.mjs`, wire it in, remove the placeholder for that spot.
- Optimise: webp/avif images, compressed mp4 + webm, poster images, correct sizes for mobile.
- Update PROGRESS.md with a table: asset → found / still placeholder.

## Prompt 14 — Mobile, speed, polish
- Test every page at 390px and 1440px. Fix layout, spacing, tap targets.
- Performance: lazy-load 3D/video, smaller textures on mobile, pause off-screen animations, reduce particle counts on low-end (navigator.hardwareConcurrency / deviceMemory). Target Lighthouse mobile 80+.
- Polish pass with Emil design-engineering standards: easing, timing, hover/press states, no jank.
- SEO: titles, descriptions, OG image (burgundy DUGAZI card), favicon from DZ mark.

## Prompt 15 — Deploy + final QA
- Deploy to Vercel (project `dugazi-demo`). Give me the live URL.
- Full QA on the live URL at 1440 and 390: preloader, hero, walk-up, lineup hover, cotton scenes, outfit builder, rail, product page, bag, about, drop, footer. Fix anything broken, redeploy.
- Write `docs/PITCH.md`: 5 problems on the current dugazi.com, the 10 best moments of the demo with their URLs/anchors, and a 30-second walkthrough script.
- (Promo video is made separately with the motion-design skill after this.)
