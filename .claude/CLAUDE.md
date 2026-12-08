# DUGAZI demo website — project brain

Read this first in every chat. It is the full context. Do not ask me questions that this file answers.

## How we work (very important)
- I start a NEW chat for every prompt and type one line, like: `Run prompt 03`.
- When I say that:
  1. Read `docs/PROGRESS.md` to see what is already done.
  2. Read ONLY that prompt's section in `docs/PROMPTS.md`.
  3. Open `docs/blueprint.html` only for the parts that prompt needs (search it, do not read all of it every time).
  4. Build everything in the prompt. Never ask permission. Never stop halfway to ask "should I continue?".
  5. Run `npm run build` and fix every error. Then run `npm run dev` and check the pages the prompt touched.
  6. Update `docs/PROGRESS.md`: mark the prompt done, list what was built, list any known issues and any assets still needed.
  7. `git add -A`, commit `prompt NN: <short summary>`, `git push origin main`.
  8. Reply with a SHORT report: what's done, what to check on localhost:3000, what assets I should add.
- Before building any section, check docs/ASSETS.md and look at the matching _refs/sorted/<category>/ images for that section.
- If I say `Run prompts 05 and 06`, do both in order, commit after each.
- If a required asset is missing, NEVER wait for it. Build with a good-looking placeholder (see Placeholders) and list it in PROGRESS.md.
- Keep code simple and clean (Karpathy guidelines). No unused files, no giant abstractions.

## The client
- DUGAZI (dugazi.com, Instagram @dugazi_). Mumbai menswear, est. 2025, founder Umang.
- 100% combed cotton, made in India, no polyester, preshrunk, gets softer every wash, water-based inks.
- Line: "India's answer to polyester world. Only cotton allowed."
- Story: Umang grew up in his father's metal workshop → "honestly made things are worth owning". Logo = workshop steel + studio thread. Symbol: Gandaberunda (twin-headed bird). Collections: Drop 01, Record 02, SS '26, next = RECORD 03.
- Current site is a basic Shopify theme. Our demo must look like a ₹10-lakh fashion agency built it (KENLESS / awwwards level). This is DOPEORCA's showcase piece.
- Later the real site connects to their Shopify (Storefront API). Checkout, payments and Shiprocket stay on Shopify.

## Design system
- Colours: burgundy `#800020` (main), deep wine `#4B0A14`, cream `#FFF3D6` (text/light pages), cream-2 `#EDE4CC`, tan `#BDA477` (rails, borders), nero `#141211` (film/particle scenes), DZ navy `#031F3D` (logo + tiny accents only).
- Fonts (next/font/google): display **Anton** (placeholder for licensed Akrola/Psilograph; uppercase giant words only), story **Instrument Serif** italic (poetic lines), body **Inter Tight**, specs **JetBrains Mono** (GSM, prices, sizes).
- Glass: background rgba(255,243,214,.07), backdrop-blur 14px, 1px border rgba(255,243,214,.16), radius 18px.
- Film grain overlay on all dark sections (6–8% opacity). One warm spotlight per scene.
- Voice: short, proud lines. "Only cotton allowed." "Gets softer every wash." "Born on the court."
- Logo: the DZ mark (rounded line D + Z with a bar). Keep it exactly. Cream on burgundy, navy on cream. File: `public/assets/logo/` (if missing, draw it as an inline SVG).

## Hard rules
- Cotton only on screen. Never leather or denim.
- Never generate the founder's face with AI. Use his real photo from `public/assets/about/umang.*` or a dark silhouette placeholder.
- Every animation: respect `prefers-reduced-motion`, 60fps on a mid-range Android, lazy-load 3D/video below the fold, still fallback on low-end phones.
- Desktop (1440) AND mobile (390) must both look premium. Test both.
- All prices in ₹, from `src/data/products.ts`.

## Tech stack
Next.js 15 App Router + TypeScript, Tailwind, GSAP 3 (ScrollTrigger, SplitText, Flip — all free), Lenis, Three.js + @react-three/fiber + drei, custom GLSL shaders, Zustand (bag/outfit state), Howler (sound, off by default), canvas image sequences for scroll-scrubbed video, Vercel hosting.

## Pages
`/` home · `/shop` · `/product/[slug]` · `/about` · `/drop` · bag drawer on every page.

## Homepage scenes (in order)
1 Preloader: thread stitches the DZ mark + 000→100 counter, burgundy curtains split.
2 Hero film: model in Rugby Polo in burgundy studio, giant DUGAZI behind him (KENLESS-style), cursor lens shows cotton macro.
3 Manifesto: split-text lines + velocity marquee (100% combed cotton · preshrunk · made in India · gets softer every wash).
4 Walk-up: scroll → model 1 walks from the back to camera and poses, steps aside, next walks up (5 models). Ends in a clean straight line on a reflective floor, "RECORD 03 · AVAILABLE NOW" above.
5 Outfit breakdown: hover a model → others dim, hotspot dots, burgundy price cards on lines.
6 Only cotton allowed: model → cotton particles → words; counters 100% / 0% / 280 GSM.
7 Polyester melt: plastic texture dissolves into cotton weave.
8 Make your outfit: Puma-style picker, items grid left, model right, total price, add full look.
9 Hanger rail: pieces hang from ceiling wires on STAINLESS-STEEL hook hangers, dark gallery, spotlight pool under each. Hover: steel glint, hanger swings, price tag sways, others dim.
10 Floating tee: Gandaberunda tee floating/turning in a burgundy room.
11 Drop film: cotton field → thread → workshop sparks → model → RECORD 03 + date. Scroll-to-play, sound toggle.
12 Why DZ: 4 tilting glass cards + GSM slider (fabric gets thicker 180→280).
13 Seen on: creator reels in phone frames, play on hover.
14 DZ Circle signup (10% off) + giant DUGAZI footer: particles → chrome.

## Product page flow
Tap card → shared-element morph → full-screen model, dark moody studio, ASICS-style slash labels (COTTON / 240 GSM, RECORD 03 / SS '26), name text-scramble → cream price tag hangs on a string from a steel hook, arrow to the shirt → scroll rotates 360° (72 frames), rotate arrows at feet → zoom boxes pop out (print, back print, collar, weave) → when turn ends, burgundy floods the screen → Puma-style glass outfit view: his items grid + hotspots + price cards on lines → size chips, Add / Add full look → item flies to bag → drawer opens.

## About page
Founder (sun-halo portrait on burgundy, alt styles: gig-poster red mixed lettering / red chair) → father's workshop → steel becomes thread (logo morph) → Gandaberunda line draw ("A bird that never forgets where it came from.") → timeline 2005 vision → 2025 launch → Drop 01 → Record 02 → SS '26 → values glass cards.

## Bag
Fly-to-bag curve + icon bounce + swoosh → drawer: "Free shipping unlocked", complete-the-look, DZ Circle 10% off, Checkout → demo screen "Checkout runs on DUGAZI's Shopify".

## Assets (file names Claude expects)
- `public/assets/products/<slug>.jpg` — real DUGAZI product photos (slugs from products.ts).
- `public/assets/models/model-1..5.jpg` — AI character sheets / stills.
- `public/assets/walkup/model-1..5.mp4` — walk-to-camera clips (Claude extracts frames to `walkup/model-N/frame_###.webp` with ffmpeg-static).
- `public/assets/walkup/lineup.jpg` — 5 in a straight line.
- `public/assets/turntable/<slug>.mp4` — 360° turn (→ 72 webp frames).
- `public/assets/film/hero.mp4`, `film/drop-1..4.mp4`, `film/floating-tee.mp4`, `film/cotton-macro.jpg`.
- `public/assets/rail/rail.jpg`, `public/assets/about/umang.jpg`, `about/workshop.mp4`, `about/thread.mp4`.
- `public/assets/sfx/*.mp3` — swoosh, tick, bag.

## Placeholders (when an asset is missing)
Must still look premium: burgundy/nero gradients with grain, cream silhouettes, the real product photos, animated SVG garments. Never broken images, never grey boxes. Prompt 13 swaps in real assets.
