# DUGAZI — progress

## Checklist
- [x] 00 — Setup
- [x] 01 — Design system + components
- [x] 02 — Preloader, cursor, transitions, sound
- [x] 03 — Hero + manifesto
- [x] 04 — Walk-up lineup (desktop) (+ hero fixes)
- [ ] 05 — Lineup hover + mobile walk-up
- [ ] 06 — Cotton scenes + Why DZ
- [ ] 07 — Make your outfit
- [ ] 08 — Hanger rail + shop page
- [ ] 09 — Product page
- [ ] 10 — Bag
- [ ] 11 — Floating tee, drop film, seen on, DZ Circle, footer
- [ ] 12 — About + Drop page
- [ ] 13 — Swap in real assets
- [ ] 14 — Mobile, speed, polish
- [ ] 15 — Deploy + final QA

## 00 — Setup (done)
- Next.js **16.5.1** (create-next-app@latest; App Router, TS, Turbopack, `cacheComponents` on), Tailwind **v4** (tokens live in `src/app/globals.css` `@theme`, no tailwind.config).
- Deps: gsap, lenis, three, @react-three/fiber, @react-three/drei, zustand, howler, ffmpeg-static (+ @types/three, @types/howler).
- Tokens: `burgundy wine cream cream-2 tan nero navy`; fonts `font-display` (Anton), `font-serif` (Instrument Serif, italic loaded), `font-sans` (Inter Tight), `font-mono` (JetBrains Mono); `glass` utility.
- `src/components/Grain.tsx` (fixed overlay, or `absolute` per section), `SmoothScroll.tsx` (Lenis on GSAP ticker → ScrollTrigger, off for reduced motion), `Placeholder.tsx`.
- `src/data/products.ts`: 13 products + 5 walk-up `looks` + `getProduct`, `formatPrice`.
- Routes: `/`, `/shop`, `/about`, `/drop`, `/product/[slug]` (static params for all 13).
- Asset folders in `public/assets/*` with `.gitkeep`.

## 01 — Design system + components (done)
- `src/components/ui/`: `Logo` (DZ mark from blueprint; `line` in currentColor / `badge` navy disc), `Button` (primary burgundy / ghost, `tone` dark|light, magnetic via `src/lib/useMagnetic.ts` + rising fill), `Glass`, `PriceTag` (cream tag, clipped corners, punched eyelet, optional swaying string), `Hotspot` (pulse), `LineCard` (dot → elbow line draws → burgundy card; hover on mouse, tap on touch, or `open` prop), `SizeChips` (sold-out struck), `SlashLabel`, `SectionHeading` (SplitText masked line reveal on scroll), `Scramble` (resolves on view + hover), `Marquee` (scroll-velocity speed + direction flip).
- `Header.tsx`: DZ mark + wordmark, Shop/Drop/About, search, bag with live count (`src/store/bag.ts`, minimal Zustand bag). Transparent at top, glass pill after 40px scroll. Mobile: full-screen burgundy menu, clip-path wipe + staggered Anton links, stops Lenis while open.
- `Footer.tsx`: shell (columns + giant DUGAZI word); final version in prompt 11. Header + Footer live in the root layout.
- `SmoothScroll.tsx` exports the `lenis` instance. `src/lib/motion.ts`: `reducedMotion()`, `finePointer()`. All motion off for reduced motion.
- Hidden `/lab` (noindex, not linked): every component on burgundy, cream and nero. Checked at 1440 and 390.
- `next.config.ts`: `agentRules: false`, `experimental.agentUpgrade: false`. AGENTS.md deleted and no longer regenerated (removed its .gitignore entry).

## 02 — Preloader, cursor, transitions, sound (done)
- **Data fix:** removed invented Black from Revolutionary Jogger (Sand Beige only). Look 5 = Crest Polo (Royal Navy) + Heavy Jogger (Grey Melange). Rule: repeating a bottom across looks is fine; never invent colours or products.
- `Preloader.tsx`: server-rendered cover. Tan stitch guide → cream thread draws the DZ mark (needle dot rides the stroke), Anton counter 000→100 + progress thread, waits for fonts + window load, cream seam flash, pleated burgundy curtains split. Once per session (`sessionStorage dz-intro`); an inline `<head>` script adds `html.intro-seen` before paint on repeat visits / reduced motion so it never flashes. Stops Lenis while running.
- `src/lib/intro.ts`: `onIntroDone(cb)` / `introDone()` — hero animations (prompt 03) should start from this.
- `PageTransition.tsx`: captures internal `<a>` clicks (all next/link), wine + burgundy curtains wipe up, DZ mark flash, scroll reset + `router.push` under cover, curtains leave through the top on the new pathname (4s fallback), `ScrollTrigger.refresh()`. Skipped for reduced motion, modifier clicks, new tabs, same-page/hash links. Back/forward = no curtain.
- `Cursor.tsx` (fine pointer only): cream needle dot; grows to a soft ring over links/buttons; `data-cursor="View|Drag|Play"` → labelled bubble. Turns burgundy inside `data-theme="light"`. System cursor hidden via `html.has-cursor` (text inputs keep the caret).
- `src/lib/sound.ts`: Zustand `useSound` (off by default, saved in localStorage) + `play("swoosh"|"tick"|"bag")`. Howler loads lazily on first play; if `/assets/sfx/<name>.mp3` is missing it plays a generated WAV tone. Swoosh on route change, tick on nav hover + toggle on, bag when the bag count goes up.
- Header: sound toggle (animated bars + On/Off). **Light variant**: any section with `data-theme="light"` under the header switches it to wine text, navy DZ mark, cream glass pill, burgundy bag badge (rAF-throttled scroll check). Mobile menu always uses the dark variant. `/lab` cream section uses it.

## 03 — Hero + manifesto (done)
- **Hero** (`src/components/home/Hero.tsx`): burgundy stage + one warm spotlight, giant Anton DUGAZI behind, real model (`film/hero.jpg`) cut out in front, KENLESS-style. Cutout = `public/assets/film/hero-cutout.webp` (rembg isnet-general-use, edge colours decontaminated so no wall fringe in the curls; bottom fades into the floor via CSS mask). Mobile: smaller model, word sits higher so only the hair overlaps the letters.
- Intro starts from `onIntroDone()`: letters rise, model rises + settles, spotlight fades up, corner info staggers in, then the lens opens. Arriving by page transition adds a 0.45s delay for the curtain. Elements are `visibility:hidden` (CSS, `[data-hero-in]`) until GSAP reveals them, so no flash on repeat visits; reduced motion shows everything at once.
- Scroll: scrubbed push-in (model scales 1→1.16, word drifts down slower, corners fade, wine dim).
- **Cotton lens** (`HeroLens.tsx`): raw WebGL on a ~240px canvas that follows the mouse (lerped). It samples the hero media under it (×2 magnified, slight barrel) and renders it as a lit jersey-knit weave that rides on the shirt + rim light + "Combed cotton ×2" tag. Touch: floats slowly over the chest. Off for reduced motion, low-end (`lowEnd()` in `motion.ts`: <4 cores or ≤2 GB) and without WebGL. Paused when the hero is off screen.
- Corner info: `RECORD 03 / SS '26`, "Only cotton allowed.", Heritage Rugby Polo · ₹1,395 (from products.ts), `100% COTTON / MADE IN INDIA`, "Shop the drop" → `/drop`, scroll cue.
- **Auto asset swap** (`src/lib/assets.ts` → `asset(path)` checks /public at build/render): `film/hero.webm` (alpha video) is used as the cut-out film if present; else `film/hero.mp4` replaces the still with a feathered oval mask (opaque video can't sit in front of the word); `film/cotton-macro.jpg` replaces the procedural weave inside the lens. Rebuild after adding them.
- **Manifesto** (`Manifesto.tsx`, `data-theme="light"` cream block → light header + burgundy cursor): eyebrow rule, "INDIA'S ANSWER / *to* POLYESTER / WORLD." masked line-by-line reveal (staggered layout on desktop), a burgundy thread strikes through "polyester" as you scroll (scrubbed), serif "Honestly made things are worth owning." + body copy. Then two crossing velocity marquees (burgundy Anton band: 100% combed cotton · preshrunk · made in India · gets softer every wash; thin tan mono band) over the cream → wine seam.
- **Logo fix**: `DZ_PATHS` re-traced from `logo/dz-logo.png` (taller letters, square ends, sharp corners, open D bottom), `DZ_STROKE = 4.5`. Preloader thread uses the same paths/stroke.
- Checked at 1440×900 and 390×844 (headless Chrome): no console errors. Screenshots in `_refs/screens/prompt-03-hero-*.png` (git-ignored).

## 03b — Hero fixes (done, 2026-12-09)
- Cutout alpha re-solidified (`hero-cutout.webp`): the lower shirt was 2–10% see-through (rembg), so the letters showed through. Interior now 100% opaque; hair/edge softness kept.
- Mask fades only the last 8% (`.hero-fade`). The hazy 50% wine wash and the blurred wine blob are gone; the floor is a short, clean fade into deep wine.
- Model moved down (desktop `bottom:-7svh h:93svh`, mobile `bottom:-2svh h:74svh`): hair clears the header nav.
- Word top is now `clamp(104px, 100% - 250px - 29.5vw, 27%)` on desktop, so on short laptop screens it rises instead of running into the corner copy. Corner copy has a soft dark text-shadow (`.hero-copy`).
- Screens: `_refs/screens/hero-fixed-1440.png`, `hero-fixed-1440x760.png`, `hero-fixed-390.png`.

## 04 — Walk-up lineup (done, 2026-12-09)
- `src/components/home/walkup/`: `Walkup.tsx` (section, pin, GSAP timeline, frame loading, overlays), `scene.ts` (layout, timeline maths, canvas renderer), `figure.ts` (placeholder figure + dissolve masks).
- Pinned canvas scene, scrubbed. Per look: walks from the back of a burgundy studio to camera (perspective scale, stride, bob, sway, depth fog + depth blur, floor light pool, contact shadow, floor reflection), poses, then steps aside in a noise dissolve with cotton fibres drifting up while the next one walks in. After look 5 he steps back into the line, looks 1–4 materialise left to right; the studio turns dark-to-light (nero top, warm cream floor), reflections strengthen, "DUGAZI — Five looks / RECORD 03 · AVAILABLE NOW" above, 01–05 under the feet, "Only cotton allowed." + Shop the lineup (→ /drop).
- **Placeholder figures**: faceless cream studio mannequins dressed in each look's real colours (sampled from the product photos): rugby stripes + cream collar, sand jogger with tonal side panel, grey melange, navy pants, etc. Key light, warm rim light, jersey texture. Real product photos sit in the look card (glass, right on desktop / bottom sheet on mobile): photo, name, colour, GSM, price, full-look total, all from `products.ts`. Missing photos show a grained colour swatch.
- HUD: `RECORD 03 / WALK-UP`, `01 / 05` counter + 5 progress bars. Big Anton look number + serif line per look on the left.
- **Real assets, automatic**: `scripts/frames.mjs` (runs as `prebuild`, or `npm run frames`) turns `public/assets/walkup/model-N.mp4` into 72 desktop webp frames (1280px) + 36 mobile frames (720px, `model-N/m/`), and `lineup.jpg` into `lineup-m.webp`. Writes `walkup/frames.json`, which `page.tsx` reads at build. Clips that exist replace that look's drawn figure (full-bleed frames, slid + dissolved on exit); `lineup.jpg` fades in over the drawn line (slot numbers hide). Skips clips whose frames are already newer. Tested with a generated clip, then removed.
- Frames load progressively (every 8th → 4th → 2nd → all, 3 parallel), clip by clip in walk order, starting 1.5 screens before the section; nearest loaded frame is drawn, so it never blocks.
- Mobile: shorter pin (0.42 vs 0.7 screen-heights per unit, ~3.7 vs ~6.2 screens), half the frames at 720px, DPR cap 1.5 (desktop 1.75), smaller near figure, 2-column look card at the bottom.
- Reduced motion: no pin, the still final lineup. `photoPath()` added to products.ts (Fawn Linen Club Polo → `linen-club-polo-2.jpg`), `publicJson()` to `lib/assets.ts`.
- Checked at 1440×900 and 390×844 (headless Chrome), no console errors. Screens: `_refs/screens/p04-*.png`.

## Assets sort (done, 2026-12-09)
- `_refs/` git-ignored. 3 WhatsApp zips unzipped to `_refs/unzipped/` (71 images + 5 videos, no exact dupes). References sorted into `_refs/sorted/<category>/` (11 categories + `dugazi-current` for site/IG screenshots). Deleted root `lc-d.png`, `lc-m.png`.
- Real product photos (rust/brown studio, 533×666, back views): heritage-rugby-polo, linen-club-polo (Sea Green), linen-club-polo-2 (Fawn), crest-polo, authentic-jogger, revolutionary-jogger. osseous-tee = lifestyle shot (1280×1600).
- Extras not in products.ts (no prices invented): `extra-cult-tee`, `extra-dz-angel-tee`, `extra-side-print-tee`, `extra-gandaberunda-tee`, `extra-cream-shorts`.
- `film/hero.jpg` (Rugby Polo model), `models/real-1.jpg` (Osseous at the court), `film/reel-1.mp4` (creator reel), `logo/dz-logo.png` (156px IG avatar crop).
- Full map + refs per prompt + missing list: `docs/ASSETS.md`.

## Known issues / notes
- Logo: `Logo.tsx` is traced from a 156px avatar crop. Close, but swap in the official vector (SVG/AI) when the client sends it.
- No founder photo found. Keep the silhouette placeholder.
- Cream sections must carry `data-theme="light"` so the header + cursor flip.
- Search icon is a placeholder (no search yet). Bag icon has no drawer yet (prompt 10).
- `cacheComponents` is on: route segment configs like `dynamicParams` are not allowed; use `generateStaticParams` + Suspense instead.
- `drop` values in products.ts (approved): walk-up pieces = `RECORD 03`, the rest = `SS '26`. Change if the client says otherwise.
- Walk-up looks (approved): 1 Rugby Polo + Authentic Jogger · 2 Robotic Angel + Revolutionary Jogger (Sand Beige) · 3 Osseous + Heavy Jogger · 4 Linen Club Polo (Fawn) + DZ Leisure Pants · 5 Crest Polo (Royal Navy) + Heavy Jogger (Grey Melange).

- Walk-up hover, hotspots and line cards per model are prompt 05 (slot x positions come from `layout()` in `walkup/scene.ts`).
- Walk-up clips are expected 16:9 like `walkup/model-1-start.jpg` (model centred). On 390 portrait the frames are cover-cropped to the centre; keep the model centred in every clip.
- `public/assets/models/model-1.jpg` (character sheet), `walkup/model-1-start.jpg` + `model-1-end.jpg` (first/last frames for the clip) were added by the client during prompt 04. Not shown on the site; only `model-N.mp4` is picked up. The drawn studio matches these frames (burgundy wall, top spotlight, reflective floor).

## Assets still needed
See `docs/ASSETS.md` → "Still missing". Placeholders are used until prompt 13.
- `public/assets/sfx/swoosh.mp3`, `tick.mp3`, `bag.mp3` — generated tones play until these land.
- `public/assets/film/hero.webm` (VP9 **with alpha**, model only, ~5–8s loop) is the best hero film; `hero.mp4` also works (feathered, burgundy studio background). Prompt 13 can cut a plain mp4 out frame-by-frame with rembg if needed.
- `public/assets/film/cotton-macro.jpg` — tileable macro of the polo's knit (optional; procedural weave until then).
- `public/assets/walkup/model-1..5.mp4` (walk from the back of the burgundy studio to camera, then pose; 16:9, model centred, ~4–6s) and `walkup/lineup.jpg` (all five in one straight line). Just drop them in and run `npm run build` (or `npm run frames`).
- Studio product photos for `robotic-angel-tee`, `heavy-jogger`, `dz-leisure-pants`, `osseous-tee` (look cards show colour swatches until then).
- Hero cutout was made from a 1280×1600 photo; a higher-res original (2500px+) would look sharper on 4K screens.
