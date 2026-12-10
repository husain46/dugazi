# DUGAZI — progress

## Checklist
- [x] 00 — Setup
- [x] 01 — Design system + components
- [x] 02 — Preloader, cursor, transitions, sound
- [x] 03 — Hero + manifesto
- [x] 04 — Walk-up lineup (desktop) (+ hero fixes)
- [x] 05 — Lineup hover + mobile walk-up (+ real AI assets wired in)
- [x] 06 — Cotton scenes + Why DZ
- [x] 07 — Make your outfit
- [x] 08 — Outfit composites + fixes, hanger rail + shop page
- [x] 09 — Rail fix + product page
- [x] 10 — Bag + search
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

## 05 — Real AI assets + lineup hover + mobile walk-up (done, 2026-12-09)
- **Optimised**: 19 `.jpg` files in `walkup/`, `models/`, `turntable/` were PNG / lossless WebP (1–2.4 MB). Now real progressive JPEG q92, same names, native 1671/1672×941 (32 MB → 2.7 MB). Originals in `_refs/originals/`.
- **Looks** (`products.ts`, client-approved): 1 Rugby Polo + Authentic Jogger · 2 Osseous Tee + Revolutionary Jogger · 3 Linen Club Polo (Sea Green) + Authentic Jogger · 4 Crest Polo (Royal Navy) + Revolutionary Jogger · 5 Linen Club Polo (Fawn) + Heavy Jogger. Placeholder figure colours updated to match.
- **`scripts/frames.mjs`** (prebuild): every clip is cropped to the centre 95% (1216×684), which removes the Veo watermark. Desktop: 72 frames, ~14 KB each (~1.4 MB a clip). Mobile: 36 frames of the centre 44% window (534×684), so he stays large on 390. Posters come from `model-N-end.jpg` with the same crop (`model-N/poster.webp`, `m/poster.webp`). Model 1 uses only 0–3.6s, then the scene crossfades into his end still. The still starts at the transform that matches the 3.6s frame (template-matched: scale 1.23) and eases back to its own framing, like the camera settling. Clips 2–5: last frame = end still (checked). Skip check = size stamp in `frames.json`, so Vercel won't re-extract the committed frames.
- **`scripts/prep.py`** (one-off, Python: `opencv-python`, `rembg[cpu]`; outputs committed): (1) `walkup/lineup-matte.webp` people matte + the column gaps between models. (2) `turntable/heritage-rugby-polo/frame_001..072.webp` (+ `m/`) **evenly by angle**: the shirt width per frame is inverted (ellipse model) into an angle per quarter turn, so the long front/back pauses don't eat frames. (3) `turntable/osseous-tee/front.webp` + `back.webp`: rembg cut-outs, floor reflection cut at the soles, back registered to the front (height, feet, centre), back colour-matched to the front on the cotton (Lab mean/std). The print is only resampled. Writes `turntable/turntable.json`.
- **Walk-up**: real frames for all 5. Posters load first, then frames load progressively (2.5 screens ahead). Low-end phones (`lowEnd()`) get posters only, with a slow push-in. Mobile frames fill 78% of the height under the HUD; the studio's top and bottom rows are stretched to fill (spotlight beam up, glossy floor down). On mobile the look number sits above the bottom card.
- **Lineup**: the real `lineup.jpg` is drawn as a "plate", rebuilt on resize. The photo has feathered sides, the studio is extended from its own edge colours (black above, so "RECORD 03 · AVAILABLE NOW" fits over the heads), and the glossy floor is stretched below. Sized so all five always fit the width.
- **Hover (desktop)**: `walkup/Lineup.tsx`. Hit area per model (link → top's product page). Hovering gives him a warm cone of light + floor pool, and the others dim to 30%. The dim uses the matte, so it is exact to the silhouettes. Dots on his top and bottom, then elbow lines draw out to burgundy cards (product photo, name, colour · GSM, price, **Add +**). Card → product page. Add → bag (size M until the size picker exists).
- **Touch** (mobile or no fine pointer): tap a model → spotlight + dots + glass bottom sheet with both pieces, Add each, full-look total + **Add look**. Tap again or ✕ to close. Hit areas are buttons on touch, because PageTransition's capture listener would otherwise navigate.
- **Turntable** (`src/components/product/Turntable.tsx`, for prompt 09, previewed in `/lab` with a scrub slider): `frames` mode draws the 72 rugby frames. `sides` mode turns the two Osseous photos in a WebGL shader. Each row of the silhouette is an ellipse; the front half samples the front photo and the back half the back photo (mirrored), blended at the seams. Lit as it turns (facing away is darker, warm rim light), with contact shadow + floor reflection. It dwells on front/back and passes quickly through the sides with a short motion blur, because no photo shows the side. Drag + inertia, idle spin (off for reduced motion); pass `angle` to drive it from scroll.
- Checked at 1440×900 and 390×844 (headless Chrome): no console errors. Screens: `_refs/screens/p05-*.png`.

## Fix pass: layout, quality, performance (done, 2026-12-09, before prompt 06)
Measured in headless Chrome (Intel HD 620, 4 threads) at 1440, 1920 and 390. Screens: `_refs/screens/audit/before-*` / `after-*` (12 per width) + `*-report.json`. Scripts: `_refs/audit-tools/` (git-ignored).
- **Biggest lag causes found**: (1) walk-up frames decoded again and again while scrolling (~5.9 s of image decode in a 4× throttled scroll); (2) ScrollTrigger pins: page jumped when they attached (CLS ≈ 2.0), and the pin width was measured while the preloader hid the scrollbar, which caused the right-edge strip; (3) all 360 frames requested from 2.5 screens away (2.5 MB / 149 frames on first view at 1440); (4) per-frame JS: canvas redrawn every tick, marquees always ticking, header `querySelectorAll` + lens rect reads each frame (~2 s); (5) raster: full-canvas redraws under grain blend + header backdrop blur.
- **Layout**: `html, body { overflow-x: clip }`; hero and walk-up use `position: sticky` instead of pins (CLS 2.0 → 0, no overflow at any width, also with a real scrollbar on first visit). Walk-up fills the width at 1920 (the studio is extended from the clip's own edge colours, see `studio()` in `scene.ts`). The marquee overlaps the walk-up top, so there's no dark band between them. The LOOK label has its own spacing above the number. Desktop frames are bottom-anchored and sized so the head clears the header (`HEAD_CLEAR`).
- **Quality**: desktop clips are never upscaled more than 1.2× (`MAX_UPSCALE`); the rest is studio. Frames re-extracted at WebP q90 + light unsharp (`frames.mjs` v3); mobile is 30 frames. Hero exit: the pink wash is gone. The hero is sticky, scales/drifts slightly, and the manifesto slides over it with a soft shadow edge. Header glass: 8px blur, wine tint at 90%, no shadow. `products/heavy-jogger.jpg` added (see Known issues).
- **Perf**: `walkup/frames.ts` frame store. Look N loads first; the next look starts at 50% progress; looks far behind are dropped (budget 96 bitmaps desktop / 40 mobile). Frames are decoded with `createImageBitmap` off the main thread, and `close()` runs in idle time. The canvas only paints when the frame key changes, and it does not draw off-screen. DPR is capped at 2 (1.5 on mobile). Marquees tick only on screen, the hero lens stops when the hero is hidden, and the hero video (when it exists) pauses off-screen. Lenis lerp 0.1 on the gsap ticker; ScrollTrigger scrub `true` on desktop (no double smoothing). The `lite` class goes on `<html>` from the head script, so CSS and JS agree. Lite gets no grain, no backdrop blur, posters instead of sequences and fewer fibres.
- **Errors**: fixed the Next dev overlay issue (`/product/[slug]` reads params inside Suspense), a head-script page error (`preloaderScript` moved to `lib/intro.ts`; a "use client" export can't be string-concatenated in a server component), a ResizeObserver crash after navigation, and the ScrollTrigger refresh after the preloader. Build + lint: 0 errors, 0 warnings (`_refs/**` now ignored by eslint).

| Measure | Before | After |
|---|---|---|
| Whole-page scroll FPS, no throttle (1440 / 1920 / 390) | 55.5 / 55.6 / 59.7 | 58.1–58.6 / 53.8–58.3 / 57.1–60 |
| Whole-page scroll FPS, 4× CPU throttle | 40–42 / 27–40 / 39–42 | 48–51 / 50 / 27–46 |
| Janky frames (>33 ms), no throttle | 9 / 12 / 0 | 3 / 3–25 / 0–4 |
| Layout shift (CLS) | ~2.0 | 0 |
| First view (1440) | 2.5 MB, 149 frames | 0.45 MB, 0 frames |
| Full scroll, desktop / mobile | 4.9 MB / 2.2 MB | 11.7 MB / 4.1 MB (q90 frames) |

## 06 — Cotton scenes + Why DZ (done, 2026-12-09)
Order on `/`: walk-up → **Only cotton allowed** → **Polyester melt** → **Why DZ**. Three.js is lazy-loaded (dynamic import) per scene; nothing WebGL loads before the walk-up ends.
- **One WebGL context at a time** (`src/lib/gl.ts` → `mountGL`): each scene prefetches its modules + data 1.5 screens ahead (no GL), builds its context within 20% of the screen, compiles shaders with `compileAsync` before the first draw, ticks only while on screen, and is destroyed when far. A newcomer takes the slot; the old scene freezes its last frame into a 1× 2D still first (`onFreeze` jumps a lagging touch scrub to the scroll position, so the still is the right frame). Crossing the screen centre takes the slot back. The hero lens uses the same slot (`claimGL`) and now only has a context while the hero is near. Measured: max live contexts = 1 at all widths. Renderer failure → `onFail` → the scene's still/CSS fallback.
- **Only cotton allowed** (`home/cotton/`): nero, sticky (420svh desktop / 330svh phone). `public/assets/cotton/model.webp` = full-body Rugby Polo cut-out (new `prep.py` step 4, from `walkup/model-1-end.jpg`; the hero cut-out is waist-up, so it couldn't be "full body"). He stands crisp (textured plane), then breaks into particles sampled from his pixels (his own colours, head first), which turn cream in a warm top light and spin into a slow helical spindle of cotton threads (depth of field: out-of-focus fibres are bigger and fainter, soft gaussian points, no additive sparkle). They then settle left→right into ONLY COTTON ALLOWED (Anton, 1 line on wide screens, 3 lines on tall ones; a crisp word fill fades in under them). Counters: 100% (count) · 0% (odometer rolls 9→0) · 280 (count), Anton numbers + mono labels, placed under the words in JS. Fully scrubbed, so scrolling up reverses it. Desktop: fibres near the cursor push away (lerped). Particles 25k desktop / 8k phone / 4k lite; very weak devices (no WebGL, or lite + ≤2 GB/≤2 cores) and reduced motion get the still words (`words.ts` draws the same layout in 2D) + final counters, no pin. Particle data + layout are computed once in the prefetch (typed-array sorts, idle-yielded) and cached across activations.
- **Polyester melt** (`home/melt/`): sticky (260svh / 220svh), `data-theme="light"`. Procedural only. Polyester = glossy warped folds, oily thin-film iridescence, hard speculars, POLYESTER printed in black plastic. Scroll burns a noise hole outward from the centre: the plastic sags and scorches at the edge, an orange burning rim, a warm afterglow on the cotton. Under it: matte ecru jersey (no specular) with COTTON printed in burgundy that soaks into the knit. Line: *"India's answer to a polyester world."* (Instrument Serif italic). Knit + noise come from CPU-built tileable textures (`home/textures.ts`, built in idle slices), so the shader is small (fast compile on ANGLE, cheap at full screen on phones). DPR 1.5 desktop / 1 phone / 0.75 lite. Reduced motion: the final cotton frame, no pin.
- **Why DZ** (`home/why/`): cream, light header. "Why DUGAZI" SplitText heading + one line. 4 glass cards (design-system glass) on a burgundy fluid panel (so the glass has something to blur), SVG line icons (cotton boll, preshrunk tee, ink drop, needle + thread), Anton title + serif line. Desktop: tilt to the cursor (max 8°), lift, a light sweep on enter + a glare that follows the cursor (transform/opacity only). Touch: lift on tap. 2×2 on phones.
- **GSM slider**: native range (styled), snaps to 180 / 220 / 240 / 280 on release, arrow keys step between them, tick buttons. Big Anton number + label (Light · summer tees / Mid · everyday / Heavy · oversized / Heavyweight · joggers) + "At this weight" product chips from `products.ts` (links to the product pages). 3D swatch (`swatch.ts`): a burgundy jersey slab (shared knit normal map, mipmapped) with a waving surface; heavier = thicker slab (visible cut edge), smaller/slower/broader waves, deeper knit, more drape, darker floor shadow. Matte: wrapped diffuse + soft fibre fuzz at grazing angles, no specular. Phone order: number → swatch → slider. No WebGL: a CSS swatch whose edge thickens with GSM.
- **Fixes found on the way**: float hashes (sin and sine-free) tore at noise-cell edges on ANGLE/D3D (the compiler fuses the corner maths differently per cell) → the melt now uses texture noise / an integer hash. Derivatives (`dFdx`) are taken outside branches.
- Screens (git-ignored): `_refs/screens/p06/{1440,1920,390}-a0-model, a1-burst, a2-swirl, a3-words, b0-polyester, b1-half, b2-cotton, c0-cards, c1-gsm180, c2-gsm280.png`, reduced motion `rm-*.png`. Scripts: `_refs/audit-tools/p06.mjs` (screens + context count), `p06-fps.mjs` (scroll FPS per scene).

**FPS** (production build, headless Chrome, Intel HD 620 / 4 threads, wheel scroll through all three scenes, per scene: avg fps · p95 frame):
| Width | Only cotton | Melt | Why DZ |
|---|---|---|---|
| 1440 | 58.4 · 17.2 ms | 59.5 · 16.9 ms | 57.4 · 17.7 ms |
| 1920 | 59.0 · 17.2 ms | 60 · 16.9 ms | 59.2 · 17.3 ms |
| 390 (DPR 2, touch) | 54.9 · 32.6 ms | 60 · 16.9 ms | 59.1 · 16.9 ms |
Before the fixes, the melt start froze the page for 1.6 s (shader compile) and the scene starts for 0.3–0.55 s. A cold first visit (empty GPU shader cache) still shows 1–2 frames of ~0.6 s when the particle scene first starts; warm runs ~0.1 s. The final runs were capped by machine load (a blank page only reached 40 fps; all scenes sat at that ceiling, 43 fps), so the table is from the clean runs just before.

## 07 — Make your outfit (done, 2026-12-10)
`home/outfit/MakeOutfit.tsx` + `Dice.tsx`, on `/` right after Why DZ. Burgundy sheet (rounded top over the cream), grain.
- **Pieces**: only the 8 with real photos = the pieces of the 5 looks (`lookPieces` in products.ts: 5 tops, 3 bottoms). Names, colours, prices from products.ts. `page.tsx` drops any piece/look whose cut-out file is missing.
- **Cut-outs** (`python scripts/prep.py outfit`, committed in `public/assets/outfit/`): `look-1..5.webp` = full-body models from `walkup/model-N-end.jpg` (floor reflection + studio gaps removed; the contact-row cut is now relative to the shoe brightness, which fixed look 4). Garments from `products/*.jpg` (rust backdrop keyed out between the legs of dark garments). **Osseous** is a lifestyle photo, so the tee is segmented out of it with rembg's cloth model (`u2net_cloth_seg`, upper-body class, print holes filled). `cotton()` now shares `figure()`; `cotton/model.webp` was not re-run.
- **Desktop**: glass picker (search, All/Tops/Bottoms chips, piece count, scrollable 2-col grid with edge fades, `data-lenis-prevent`), SVG dice (spin + tumbling pips, picks a new random pair). Tiles: cut-out on a darker burgundy square, name, colour, ₹ price; selected = cream outline + check.
- **Stage**: one warm spotlight, floor pool, vignette, giant faint look number (or MIX). If the pair is a shot look → the real model (crossfade + slight scale, direction-aware from the arrows), contact shadow + floor reflection, "LOOK 0N · Shot on model." Otherwise → **flat-lay**: top cut-out over the bottom's waistband, slight opposite rotations, soft drop shadows, "FLAT-LAY · Your pairing. Not shot yet." Picking a tile = GSAP **Flip** from the tile photo onto the stage while the old piece slides out; dice/arrows slide pieces in. Rapid clicking tested: always ends on exactly the chosen pair.
- Hotspots on top + bottom → `LineCard` (name, ₹, colour). Rotate arrows at the feet cycle the 5 real looks.
- **Bar**: top + bottom name/price, TOTAL ticker (GSAP, en-IN ₹), **Add full look** → both pieces (size M) fly to the header bag on a curve (`src/lib/flyToBag.ts`, `[data-bag]` on the header bag button), bag bounces, existing bag sound, cream "Full look added · size M" toast.
- **Mobile**: stage (dice in its corner) → swipe row of Tops → row of Bottoms (snap, next tile peeks) → sticky opaque total bar. Line cards placed to stay inside 390.
- Perf/rules: `next/image` with fixed sizes (lazy), transforms/opacity only, the hotspot pulse pauses off-screen (`.outfit[data-off]`), reduced motion = instant swaps, no ticker, no flight.
- Checked (prod + dev, headless Chrome) at 1440, 1920, 390, + reduced motion: no console errors, bag goes 0 → 2. Screens: `_refs/screens/p07/` (`a-look1`, `b-flatlay`, `b2-flip-mid`, `c-card`, `d-arrow`, `e-dice`, `f-flying`, `g-added`, mobile `h-rows`, `rm-*`). Script: `_refs/audit-tools/p07.mjs`.

## 08 — Outfit composites + fixes, steel rail, /shop (done, 2026-12-10)
**0A — composites (all 10 PASS, no AI image generation).** `python scripts/outfits.py` → `public/assets/outfits/m{N}-{bottom}.jpg` (same size as `walkup/model-N-end.jpg`) + `.webp` cut-out (stage). Built: m1-revolutionary, m1-heavy, m2-authentic, m2-heavy, m3-revolutionary, m3-heavy, m4-authentic, m4-heavy, m5-authentic, m5-revolutionary. Reviewed full size + zoomed at the hems, waistband, hands and shoes.
- Pipeline: SegFormer-B2 clothes ONNX (2 overlapping tiles + a whole-body pass, averaged; labels top 4 / pants 6 / shoes 9-10 / arms 14-15) + rembg isnet person matte, cached in `D:/dz-tmp/outfits` (`DZ_CACHE`); the model downloads on first run. The old trousers are removed with a multi-frame clean plate (low-frequency colour match). Hand holes are filled from a per-row hull. The donor trousers are remap-warped (hip→feet, per-foot shift, hem curve→hem curve, sole→sole; `SOLE` rows per model). Then a contact + hem shadow, and the target's own top, hands and shoes go back on top.
- The lookup is built at build time: `page.tsx` reads `public/assets/outfits/` (`m(\d)-([a-z]+).webp`) + the 5 looks. Drop a new composite in and it appears.

**0B — outfit builder fixes.** Tap a selected tile again to deselect it. One piece = centred on its own. None = dashed outfit + "PICK A TOP. PICK A BOTTOM." Add full look is disabled until both are picked. A shot combo says "Shot on model", otherwise "Flat-lay". Arrows cycle the 5 models and keep the bottom when that combo exists. Header/title overlap fixed (`pt-[clamp(88px,8vw,112px)]`). Tile tops are no longer cut by the scroll mask (padding + 12px fade). Mobile: the total bar clears the rail's rounded overlap (`pb-11`).

**A — The rail (home, after Make your outfit).** `home/rail/TheRail.tsx` + shared `rail/Piece.tsx`, `Steel.tsx`, `sway.ts`, `useRail.ts`; data `lib/rail.ts` (`railItems()` = the look pieces with cut-outs, tops/bottoms alternating).
- Concrete wall (`rail/concrete.jpg` from `scripts/concrete.py`, seamless, 8 KB) + grain + floor. Steel wire + spot can, a warm cone and a floor pool per piece. Stainless hook hangers in SVG (banded gradient, specular line, dark under-edge): shirt hanger for tops, clip hanger for bottoms.
- Rest: out-of-sync CSS sway (per-piece duration/phase from the id). Hover: glint sweeps the hook, spring swing (damped pendulum played as Web Animations keyframes, continuous when re-kicked), cream tag on a string (name, ₹, GSM · cotton) swings the other way, others dim to 40%, cloth ripple (10 strips of one image, CSS transform wave). Click → `/product/[slug]`.
- Desktop: drag with momentum, rubber-band edges, "Drag" cursor, trackpad sideways scroll, progress bar; pieces swing against a throw. Mobile: native swipe with snap; first tap shows the tag, second opens the product.
- "THE RAIL" (Anton) + "Every piece, 100% cotton." (Instrument Serif italic) + VIEW ALL → /shop.

**B — /shop.** `shop/Shop.tsx`, data `shopItems()` (one per product in products.ts, first colour with a cut-out; no photo = "Coming to the rail" glass card with logo, name, ₹, GSM).
- Hero: giant SHOP, "RECORD 03 · SS '26", product count. One sticky glass bar: All / Tees / Oversized / Polos / Joggers / Shorts / Drop, GSM chips 180/220/240/280 (exact, toggle), sort Featured / low–high / high–low (select on desktop, bottom sheet on phones).
- Desktop: up to 2 floating steel rail tubes, pieces per rail from the width; filtering animates with GSAP Flip (newcomers fade up), then scrolls the rails back under the bar. Mobile: 2-column hanging cards, horizontal filter row. Empty: "Nothing on this rail yet." + Show all.

**Performance.** Nothing writes styles per frame: the rest sway is a CSS animation, kicks are WAAPI, the ripple is CSS. Found while profiling: an animated element restyles its direct children on every main frame, so the sway, the drag track and each piece have a bare wrapper div (cut style recalc ~4×). New `lib/useLive.ts` marks sections `[data-live]` on screen; looping decoration (rail sway, hero scroll cue, lineup hotspot pulse) pauses off screen. Cut-outs load when the rail is ~1 screen away. Reduced motion: no sway, kicks or ripple; the tag/glint only fade.
- FPS on the rail (prod, headless Chrome; ×4 = CPU throttled 4×, the "mid-range Android" proxy):

| | idle | hover | drag / swipe |
|---|---|---|---|
| 1440 ×1 | 60 | 55 | 60 |
| 1440 ×4 | 60 | 26 | 41 |
| 390 ×1 | 60 | — | 60 |
| 390 ×4 | 60 | — | 60 |

- Checked at 1440, 1920, 390 (+ reduced motion): no console errors. Screens `_refs/screens/p08/` (`c02–c11` = all 10 composites on stage, `o7/o8` deselect, `o9` empty, `o10` mobile bar, `r0` rest, `r1/r2` hover, `r3` dragged, `390-r1-tap`, `s0–s4` shop incl. Polos, 280 GSM, mobile sort sheet). Scripts in `_refs/audit-tools/p08*.mjs`.

## 09 — Rail fix + product page (done, 2026-12-10)
**Part 0 — the rail (home + /shop + mobile cards).**
- **Hanger inside the shirt.** `python scripts/fit.py` reads every top cut-out's alpha → `public/assets/outfit/fit.json`: neckline (collar top centre), left/right shoulder seams (body edge at the hem, top contour there), arm slope (mean of both sides), and the neck junction depth that keeps both arms under the shoulder contour. `lib/rail.ts` adds it to each top as `hang`. `Steel.tsx` builds the shirt arms from that slope; `Piece.tsx` sizes the hanger so the arm tips sit at 90% of the shoulder width and puts the shirt's neckline on the hanger's neck. The hanger is behind the garment: only the hook + neck show above the collar. The shirt hook is drawn 1.5× (the fitted hangers are smaller). Debug overlays: `python scripts/fit.py --debug D:/dz-tmp/fit`. Checked on all 5 tops (rugby, Sea Green, Fawn, navy Crest, Osseous).
- **One unit.** Hook, hanger, garment and tag all sit inside the swing, pivoting on the hook contact. The hover ripple now leaves the top 3 strips still (middle strips ±0.6%, lower ±1.4%), so the collar never slides on the hanger.
- **Sway.** One CSS rotate per piece from the hook: sine in-out, 1 / 1.25 / 1.5°, 5–7 s cycles, own phase. It runs and gets `will-change` only while that piece is on screen (`[data-vis]`, an IntersectionObserver per piece in `useRail`). Hover = one damped-spring WAAPI kick on the outer wrapper, which decays to 0 and adds onto the sway, so it settles back with no jump. No JS per frame at rest.
- **Wires vs title.** A steel ceiling track now runs under the title block (its height is measured: `--ceil`), and wires + spots hang from it, so nothing crosses "THE RAIL".
- **Edges.** Desktop columns are fitted so exactly N whole pieces fill the width (4 at 1440, 5 at 1920). A drag/throw coasts and then settles on a column (trackpad scroll too), so no piece rests cut by an edge. Phones: one piece per view (84vw columns, snap-center), neighbours fully off screen.
- **/shop**: same fitted hangers; the tube wires are short so they no longer cross the rail above; the Shorts chip is hidden while no shorts exist (any empty category chip hides).

**Part 1 — `/product/[slug]`.** `lib/product.ts` (server, cached) builds the page data from products.ts + files that exist. Components in `components/product/`: `Stage`, `BuyView`, `Details`, `Hanger`, engine `turn.ts` (`Turntable.tsx` is now just the /lab preview on top of it).
- **Entry morph.** `PageTransition` sends every `/product/…` link through a View Transition: the tapped card (rail, shop, lineup, outfit-builder names, complete-the-look, buy-view cards) grows into the product stage (`dz-morph`). It waits for the stage's first picture (`dz:stage-ready`, max 0.7 s). Without the API: a GSAP panel grows from the card to full screen and fades off the new stage. Other links keep the curtain.
- **Stage** (pinned: 560svh desktop / 330svh phones): nero + deep burgundy glow, floor. Figure placed under the header (head clear at all sizes). Name in Anton with a text scramble, price/GSM/colours in mono, 3 slash labels from real data (`100% COTTON / {GSM} GSM`, `RECORD 03 / SS '26` or `SS '26 / {fit} fit`, `PRESHRUNK / MADE IN INDIA`). Cream tag hangs from the rail's steel hook on a string: drops in with a damped swing, then breathes; a thin arrow draws to the garment. Rotate arrows + live angle at his feet.
- **Turn modes**: Rugby = the 72 angle-spaced frames (now `ImageBitmap`s, figure placed by the per-frame boxes from the new `python scripts/prep.py turnbox`; the clip cuts the soles at the frame edge, so the bottom strip is mirrored as a glossy floor and the frame edges are feathered into the stage). Osseous = the WebGL two-photo turn (sharp redraw when scrolling stops). Other look pieces = a 3D card: front = the look model's cut-out, back = the real studio back shot on the steel hanger (label "Back · studio shot"; Revolutionary says "Side panel · studio shot"). Heavy Jogger has no back → a subtle ±18° turn + "Back view coming soon". No photo (6 products) = a flat cotton silhouette in the real colour on the steel hanger, gentle 3D sway, "Studio shot coming soon".
- **Zoom boxes** pop out near key angles: chest, collar stitching, back / back print, fabric weave (tops); waistband, leg + side seam, back, weave (bottoms). Each is a crop of the current picture (frame, GL canvas or photo), sharpened (SVG convolve filter in the canvas), with a connector line, a dot on the body and a mono label; the weave box overlays a jersey-stitch texture. Phones show one at a time. None for the no-photo placeholder.
- **Flood**: burgundy rises from the floor over the last 16% of the pin, straight into the buy view.
- **Buy view**: model with dots on top + bottom → burgundy glass line-cards (name, colour, ₹, Add). Glass panel: name, ₹, real colour swatches only (a colour without a photo says "photo coming soon"; picking a colour with its own model swaps the model, e.g. Linen Fawn ↔ Sea Green), size chips S–XXL (none picked), Size guide drawer (sample measurements, clearly labelled, regular/oversized/bottom tables), quantity, ADD TO BAG (dimmed until a size is picked; pressing early shakes the chips + "Pick a size"), ADD FULL LOOK (this model's top + bottom), BUY NOW, "In this look" tiles. All adds use the fly-to-bag + bag sound. Bag store takes a quantity now.
- **Below**: Complete the look (the model's other piece first, then pieces with photos), Fabric & care (cream, light header), Reviews: "Reviews connect from Shopify", nothing invented.
- **Phones**: shorter pin, name at the top, tag under it, one zoom box at a time, buy view = model + cards, then a sticky "Add to bag · ₹" bar → bottom sheet with the panel.
- **Perf/rules**: only this product's frames load (coarse → fine), released on leave (`ImageBitmap.close()`, GL context lost, canvas removed). DPR caps 2 / 1.5 (GL 1.5 / 1.25). Scroll writes only transforms/opacity; the canvas redraws only when the frame changes; zoom canvases only while showing and when their picture changed. One WebGL context at most (Osseous only). Reduced motion: no pin, static front + tag, then the buy view.
- Checked (dev + prod, headless Chrome) at 1440, 1920, 390 + reduced motion: no console errors on all 13 product pages, /shop, /, /lab. Screens: `_refs/screens/p09/` (`before-*` / `after-*` rail at 3 widths, `after-rail-midswing-closeup`, `after-{w}-heritage-a…j` = entry, zooms, back, flood, buy, pick-a-size, size picked / sheet, below; `osseous-*`, `linen-*`, `heavy-*`, `chest-*`, `morph-*`, `rm-*`, `lab-turn`). Scripts: `_refs/audit-tools/p09.mjs`, `p09-fps.mjs`, `p09-check.mjs`, `vtcheck.mjs`.

**FPS** (production build, headless Chrome, Intel HD 620; ×4 = CPU throttled 4×, the mid-range Android proxy):

| | rest | hover | drag / swipe |
|---|---|---|---|
| Rail 1440 ×1 | 60 | 56–57 | 60 |
| Rail 1440 ×4 | 60 | 18–22 | 34–36 |
| Rail 390 ×1 / ×4 | 60 / 60 | — | 60 / 60 |

| Product turn (scroll scrub) | 1440 ×1 | 1440 ×4 | 390 ×1 | 390 ×4 |
|---|---|---|---|---|
| Heritage Rugby Polo (frames) | 54–56 | 46 | 60 | 59 |
| Osseous Tee (WebGL) | 60 | 50 | 60 | 60 |
| Linen Club Polo (3D card) | 59 | 52 | 60 | 58 |

## 10 — Bag + search (done, 2026-12-10)
**Bag store** (`src/store/bag.ts`): one Zustand store, items `{slug, colour, size, qty}` (product data always from products.ts), persisted in localStorage `dz-bag` through a try/catch storage (Safari private mode etc. → in-memory bag). Saved items are re-checked on load (product, colour, size must exist). `skipHydration` + rehydrate after mount, so server and first client render agree. Actions: add, setQty (1–10), setSize (merges into an existing line), remove, restore (undo). Same file: `usePanel` (one overlay at a time: bag / checkout / search) + `openSearch()` (flushSync + focus in the same tap, so phones raise the keyboard).
- **One add path**: `addToBag()` in `lib/flyToBag.ts` = swoosh → each piece flies on the curve → count ticks up as it lands (badge rolls + pops, bag bounces, bag sound once) → optionally opens the bag or checkout. Used by lineup cards + mobile look sheet (size M), outfit builder "Add full look" (size M), product page (Add to bag / Add full look / hotspot cards → drawer opens; Buy now → checkout), /lab. The rail + shop tags have no Add button (they open the product, where the size is picked). Removed the header's old count-watcher sound.
- **Drawer** (`components/bag/BagDrawer.tsx`): right-side burgundy glass panel (440px, 14px blur) / full-height opaque sheet on phones (slides up, grab handle). Header YOUR BAG + piece count + close. Free shipping unlocked bar (fills on open). Rows: cut-out on a lit burgundy tile (or "Coming to the rail" mini card), name, colour · GSM, size chips, qty − / +, line price (+ "each" when qty > 1), remove → cream undo toast with a 4 s timer bar, the rest slide up (GSAP Flip). Complete the look = the other piece of the walk-up look an item belongs to (not already in the bag), one-tap Add in that item's size. DZ Circle 10% note. Subtotal ₹ ticker, CHECKOUT. Empty: "Your bag is empty." + Shop the rail + 3 products. Esc / click outside / close button; focus trapped and returned (`lib/useDialog.ts`); page scroll + Lenis locked. Closes on navigation.
- **Checkout** (`Checkout.tsx`): full-screen nero/burgundy demo screen. "ALMOST YOURS." line reveal, "Checkout runs securely on DUGAZI's Shopify — payments and Shiprocket stay the same.", then Your bag → Shopify checkout → Shiprocket nodes light up in turn while a cream thread draws between them and a tan stitch runs along it. Order summary (items, size, qty, ₹, subtotal, shipping free, total ticker), "This is a demo… nothing is charged", Keep shopping / Back to bag. No payment form.
- **Search** (`Search.tsx`): header search icon (now on phones too) or "/" opens a full-screen burgundy overlay. Huge Anton input, chips Tees / Polos / Joggers / Oversized / 240 GSM / Record 03 (toggle), live results matching name, category (+ plural), top/bottom, fit, colour, GSM, drop; one card per product, showing the colourway that matched, photos first. No query = "On the rail now" (6 with photos). ↑ ↓ move, Enter clicks the real link (page transition/morph runs), Esc closes. No results: "Nothing on the rail for '…'." + 3 suggestions. No-photo products = "Coming to the rail" card. Active ring only on fine pointers.
- Overlays: `z-[58]` (above header, under the film grain + flying images). Opening/closing is transform/opacity (CSS transitions), hidden overlays are `visibility:hidden` + `inert`, contents + images mount on first open (lazy `next/image`). Reduced motion: instant open/close, no flight (adds land at once), no stitch/toast/hit animations.
- Checked (prod + dev, headless Chrome) at 1440 and 390 + reduced motion: focus trap (20 Tabs stay inside), Esc, click outside, real add from /product/crest-polo (flight → drawer, count 1), size/qty/remove/undo persisted, checkout, "/" + mobile tap focus the input, 8 queries, Enter → /product/linen-club-polo. No console errors. Screens `_refs/screens/p10/` (`{1440,390}-bag-empty`, `-bag-2-items`, `-bag-undo`, `-bag-after-add`, `-fly-mid`, `-checkout`, `-search-open`, `-search-results`, `-search-empty`, `rm-bag`). Script `_refs/audit-tools/p10.mjs`.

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
- `cacheComponents` is on: route segment configs like `dynamicParams` are not allowed; use `generateStaticParams` + Suspense instead.
- `drop` values in products.ts (approved): walk-up pieces = `RECORD 03`, the rest = `SS '26`. Change if the client says otherwise.
- Walk-up looks: see prompt 05 (replaced the prompt-02 set).
- New walk-up clips: 16:9, model centred, then `npm run frames`. A clip that overshoots like model 1 gets `until` + `settle` in `CLIPS` (frames.mjs). If `lineup.jpg` changes, re-run `python scripts/prep.py` (matte + gaps → `LINEUP.gaps` in `walkup/scene.ts`; model centres/hotspot heights are in `LINEUP` too).
- Osseous 3D turn is built from two photos: front/back look great, but the side view is approximated (no photo shows it). A real turn clip would be better; drop `turntable/osseous-tee.mp4` and add it to `prep.py`.
- `/lab` turntable at 1440 in headless Chrome renders in software (slow); real GPUs are fine. The loop checks its own rect each frame instead of an IntersectionObserver (which stalled there).
- Lineup hover cards + outfit builder add in size M (no size picker there); the size can be changed in the bag. Osseous card photo is the lifestyle shot.
- `products/heavy-jogger.jpg` is a cut-out of the grey joggers from `walkup/model-5-end.jpg` on a matching brown backdrop (`_refs/audit-tools/jogger.py`). Replace it with a real studio shot.
- Low-end rule (`liteScript` in `lib/motion.ts`): phones go lite at ≤4 cores, ≤4 GB or Save-Data. Desktops (fine pointer) only go lite at <4 threads or ≤2 GB, because a 4-thread laptop holds 60 fps with the full scene.
- Walk-up, warm 1920 test (only the walk-up, frames given 6 s to load): this build is a little behind the old one (~46–58 fps vs ~54–60). The old build decoded all 360 frames up front. This one loads the next look while you scroll, to keep first load and memory low. Tested and ruled out: ImageBitmap vs `<img>`, studio fills, and eviction (budget 400 changed nothing). Revisit in prompt 14 (e.g. start the next look earlier on desktop).
- Page weight after a full scroll went up (q90 frames for sharpness). First view went down 5×.

- Cotton scene: the first activation on a cold browser can hitch ~0.6 s (ANGLE shader compile + context). Revisit in prompt 14 (e.g. start it a little earlier, or a smaller first frame).
- Hero lens still uses a `sin()` hash; if seams ever show inside the lens, switch it to the integer hash used in `melt.ts`.
- Outfit flat-lay uses **back views** (that's what the studio shots show) and the Heavy Jogger cut-out has a straight cropped waistband (temporary photo). The Osseous tee is cut from the lifestyle photo, so its left sleeve edge is straight where the arm was. Front studio shots will fix all three: drop them in `products/` and re-run `python scripts/prep.py outfit`.
- Look models on the outfit stage are ~880px tall (that's the whole person in the 941px AI still), so a little soft on 2× screens at 1920. Higher-res end stills would fix it.
- `textures.ts` (knit + noise) is the place for any future procedural cloth (prompt 07 melt/gradient, 09 product weave).

- Rail/shop: desktop hover at 4× CPU is ~26 fps. The limit is page-wide (each cursor move makes a main frame; Layerize/Commit ~3 ms on this long page), not the rail; phones have no cursor and hold 60. Revisit in prompt 14 (fewer layers page-wide, maybe sleep the gsap ticker when idle).
- Rail + shop cut-outs are **back views** at 533×666 (the studio shots). Front, higher-res shots will look much better hanging.
- Shop: the **Shorts** filter is always empty (no shorts in products.ts; `extra-cream-shorts.jpg` has no price). 7 products show "Coming to the rail" cards until their photos arrive.
- Composites are made from 941px-tall AI stills (same softness as the looks). Rerun `python scripts/outfits.py` if the end frames change.

- Rail desktop **hover/drag at 4× CPU** measured 18–22 / 34–36 fps today vs 26 / 41 in prompt 08's table. Rest is 60 everywhere and phones hold 60. Ruled out: `var()` in keyframes (replaced by fixed keyframe sets, no change). Could not build the prompt-08 commit side by side to compare on today's machine (Turbopack refuses a junctioned node_modules; stopped after 2 tries), so part of the gap may be machine load. Still the known page-wide hover cost from prompt 08; revisit in prompt 14.
- New tops need `python scripts/fit.py` after `prep.py outfit` (fit.json); without an entry a top uses a generic fit.
- Product page: the Rugby frames are 684px tall, so the figure is upscaled ~1.1× at 1440×900 and the zoom crops are a little soft even with the sharpen; a higher-res turntable clip would fix it. The frame's studio is feathered into the stage, but a faint lighter rectangle behind him can show on wide screens.
- Product 3D card turn (Linen, Crest, joggers) is a flat card: the back face is the studio back shot on a hanger, not the model's back. Real turntable clips (`turntable/<slug>.mp4` + `prep.py` + `turnbox`) or front/back model stills (like Osseous) replace it.
- No-photo products show a flat silhouette placeholder in the real colour (Cinnamon, Moon White, Off White, Black, Navy…). Swatch colours are approximations by name (`SWATCH` in `lib/product.ts`); check them against the real fabric.
- Size guide numbers are **sample measurements** (labelled as such). Replace with DUGAZI's chart.
- The view-transition morph needs Chrome/Edge/Safari 18+; Firefox gets the GSAP panel fallback. A very slow first load (>2.4 s) skips the morph and just navigates.

- Bag: the DZ Circle note is text only; prompt 11 builds the signup (link it from the drawer then). Checkout is a demo screen; the real site hands the bag to Shopify (Storefront API cart → checkoutUrl).
- Bag/search thumbnails are the back-view cut-outs (same as the rail).
- Prompt 10 push to origin failed twice (Git Credential Manager asked for an interactive sign-in). Commits are local: run `git push origin main`.

## Assets still needed
See `docs/ASSETS.md` → "Still missing". Placeholders are used until prompt 13.
- `public/assets/sfx/swoosh.mp3`, `tick.mp3`, `bag.mp3` — generated tones play until these land.
- `public/assets/film/hero.webm` (VP9 **with alpha**, model only, ~5–8s loop) is the best hero film; `hero.mp4` also works (feathered, burgundy studio background). Prompt 13 can cut a plain mp4 out frame-by-frame with rembg if needed.
- `public/assets/film/cotton-macro.jpg` — tileable macro of the polo's knit (optional; procedural weave until then).
- 360° turn clips (or front + back model stills like Osseous) for Linen Club Polo (both colours), Crest Polo, the 3 joggers, so they turn like the Rugby Polo instead of the 3D card. Higher-res (1080p+) turntable for the Rugby Polo (sharper zoom boxes).
- DUGAZI's real size chart (the size guide shows sample measurements).
- Studio photos for the 6 products with none (chest-stamp, side-note, gravitational, loud-front, robotic-angel tees, DZ leisure pants): the product page shows a colour silhouette until then.
- Front studio shots of the 8 outfit pieces (also used on the rail + shop hangers) (the outfit builder shows back views) + a garment-only Osseous shot.
- Studio product photos for `robotic-angel-tee`, `heavy-jogger` (temporary crop in place), `dz-leisure-pants`, `osseous-tee` (look cards show colour swatches until then).
- Cotton scene: a higher-res full-body studio photo of the Rugby Polo look would give a sharper start frame (`cotton/model.webp` is 314×885, cut from the AI end frame). Re-run `python scripts/prep.py cotton` after replacing the source.
- Hero cutout was made from a 1280×1600 photo; a higher-res original (2500px+) would look sharper on 4K screens.
