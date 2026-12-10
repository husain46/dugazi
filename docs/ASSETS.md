# DUGAZI — assets map

Real DUGAZI files live in `public/assets/` (committed). References live in `_refs/sorted/<category>/`. They are git-ignored, never committed and never copied into `public/`.
Sorted 2026-12-09 from 3 WhatsApp zips (71 images, 5 videos, no exact duplicates).

## 1. Real assets in `public/assets`

| File | What it is | Used by |
|---|---|---|
| `products/heritage-rugby-polo.jpg` | Green/blue stripe rugby polo, **back** ("05"), grey studio backdrop, 533×666 | Product cards, shop, hanger rail, outfit picker (07, 08, 09) |
| `products/linen-club-polo.jpg` | Linen Club Polo **Sea Green**, back view, rust backdrop, 533×666 | 07, 08, 09 |
| `products/linen-club-polo-2.jpg` | Linen Club Polo **Fawn**, back view, rust backdrop, 533×666 | 07, 08, 09 |
| `products/crest-polo.jpg` | Crest Polo, navy (Royal Navy), back view, rust backdrop, 533×666 | 07, 08, 09 |
| `products/authentic-jogger.jpg` | Authentic Jogger, black, back (DUGAZI DZ pocket patch), 533×666 | 07, 08, 09 |
| `products/revolutionary-jogger.jpg` | Revolutionary Jogger, sand beige, tonal side panel ("Revolutionary" emboss), 533×666 | 07, 08, 09 |
| `products/heavy-jogger.jpg` | Heavy Jogger, grey melange. **Temporary**: cut out of `walkup/model-5-end.jpg` onto a brown studio backdrop, 533×666. Replace with a real studio shot | Look 05 card, 07, 08, 09 |
| `products/osseous-tee.jpg` | Osseous Tee, beige, bone/leaf back print. **Lifestyle shot** (pickleball court), not a studio shot. 1280×1600 | 08, 09 (until a studio shot arrives) |
| `products/extra-cult-tee.jpg` | "DUGAZI CULT" tee, tan, chest text + hem target print. **Not in products.ts** | Not used yet |
| `products/extra-dz-angel-tee.jpg` | White slub tee, DZ + small angel figure back print. **Not in products.ts** | Not used yet |
| `products/extra-side-print-tee.jpg` | Black tee, vertical spec-text side print. **Not in products.ts** | Not used yet |
| `products/extra-gandaberunda-tee.jpg` | Grey tee, Gandaberunda neck back print. **Not in products.ts** (but matches scene 10, "Floating tee") | Scene 10 candidate (11) |
| `products/extra-cream-shorts.jpg` | Cream shorts, grey-stripe waistband, patch pocket. **Not in products.ts** | Not used yet |
| `film/hero.jpg` | Model in Heritage Rugby Polo (front: crest + "05"), stone wall, 1280×1600 | Hero still/poster (03) |
| `models/real-1.jpg` | Back view, Osseous tee at the pickleball court ("Born on the court"), 1280×1600 | Hero alt, about, seen-on, lineup placeholder (03, 11, 12) |
| `film/reel-1.mp4` | Creator reel (@saksham_upadhyay23): Rugby Polo + cream trousers, "hidden gem brand". 478×850, 14s, has IG watermark | Seen on (11) |
| `models/model-1.jpg` | AI character sheet, model 1 (Rugby Polo + black jogger, front/side/back/close-up), 1672×941. Added by client 2026-12-09 | Reference for the walk-up clip (04, 13) |
| `walkup/model-1-start.jpg` | AI start frame: model 1 far back in a burgundy studio, top spotlight, reflective floor, 1672×941 | Source frame for `walkup/model-1.mp4` (13) |
| `walkup/model-1-end.jpg` | AI end frame: model 1 posed close to camera, same studio, 1671×941 | Last frame for `walkup/model-1.mp4` (13) |
| `logo/dz-logo.png` | DZ mark cropped from the IG avatar (navy disc, white mark). **156px only.** | Compare only. Keep using the `Logo.tsx` SVG |

Logo vs inline SVG: same construction (open-bottom D, Z with a full-width mid bar). The real mark has **thinner strokes** (about 4.5 vs 7 in the 100 viewBox), its letters sit a little larger in the disc, and the white is cool white, not cream. Ask the client for the vector file.

## 2. References in `_refs/sorted/`

File names start with the original sheet id (`i##` = image, `v#` = video).

### hero — study in **03**
- `v1-kenless-site-recording.mp4`: KENLESS site. Giant word behind the model, particle hoodie, chrome KENLESS word, email signup. Also useful for 06 (particles) and 11 (chrome footer word).

### walkup-lineup — study in **04, 05**
- `i03-double12-lineup-black`: Double 12, 5 models in black on white with a floor reflection.
- `i05-double12-lineup-navy`: Double 12, navy/denim version of the same lineup.
- `i18-entire-studios-drop4-lineup`: Entire Studios, 5 in a straight line, dark floor, "AVAILABLE NOW". This is the target end frame.
- `i35-backstage-lineup-wall`: casual lineup against a white wall.
- `i36-runway-profile-row`: men in profile, receding row (depth/stagger idea).
- `i37-we-re-curved-lineup-layout`: WE.RE lookbook, models on a curved arc with spec text grid.
- `v4-pinterest-lineup-scroll.mp4`: Pinterest scroll for "lineup of models": runway, row shots, gallery walks.

### product-page — study in **09**
- `i21-asics-beams-slash-labels`: ASICS × BEAMS, the slash labels ("PANTS / HAT"). Use for COTTON / 240 GSM.
- `i20-zoom-boxes-on-red`: zoom boxes popping off the model (cap, jersey, hand, shoes).
- `i11-hgm-zoom-boxes-spec-sheet`: spec sheet with model, green line callouts, close-view boxes and prices.
- `i09-annotated-front-back-lookbook`: front and back illustration with arrow notes.
- `v3-floating-jacket-turn.mp4`: floating jacket turning in a dark warehouse (360 turn feel). Leather, vibe only. Also useful for 11 (floating tee).

### outfit-builder — study in **07** (and the outfit view in 09)
- `i17-puma-make-your-outfit`: Puma × A$AP, item grid left, model right, red room.
- `i16-remafits-hotspot-price-cards`: REMAFITS, dots on the model, elbow lines to burgundy price cards. Also useful for 05.
- `i14-fortnite-style-outfit-card`: game-skin card: item slots, price, CTA.

### hanger-rail — study in **08**
- `i19-ceiling-wire-spotlight-gallery`: pieces hanging on wires, a spotlight pool under each. This is the main ref.
- `i48-steel-hook-hangers-wires`: steel hook hangers on wires (leather jackets, use the hanger only).
- `i52-single-hanger-on-chain`: one piece on a chain-hung hanger, clean wall.
- `i24-nabr-rail-floor-shadow`: floating rail, soft floor shadows.
- `i13-malbon-rail-studio`: rolling rail in a moody studio, script word over it.

### about-founder — study in **12**
- `i38-sun-halo-portrait`: sun-halo disc behind a portrait on burgundy. NOT Umang.
- `i39-gig-poster-mixed-lettering`: gig poster with mixed red lettering.
- `i40-red-chair-portrait`: man in a red chair on a red/white fade.

### fonts — study in **01/14** (font swap) and any heading work
- `i43-akrola`, `i44-psilograph`: tall condensed display (the licensed targets for Anton).
- `i42-august`: condensed display on red.
- `i45-glinken`, `i46-theblock`: heavy burgundy-on-cream display.
- `i47-sizela`: condensed with a full alphabet.
- `i41-recoleta-berthold`: Recoleta serif + Berthold heavy pairing.

### colours — study in **01/03** (palette check)
- `i02-burgundy-cream-palette-10`, `i53-burgundy-cream-palette-16`: burgundy #800020 + cream ladders.
- `i51-mojo-mongoose-nero-alabaster-palette`: source of tan #BDA477-ish (Mongoose BD9A77) and nero #141211.
- `i01-burgundy-cream-fluid-gradient`: grainy burgundy/cream liquid gradient. Good for 07 (melt) and placeholders.
- `i54-raw-truth-brand-board-red-navy`: red + navy brand board (has denim, palette only).

### editorial-mood — general art direction (03, 06, 11, 12)
- `i49-naber-wax-seal-burgundy`: burgundy wax seal, premium paper (DZ Circle / about).
- `i50-craft-culture-couture-red`: dark burgundy, three spaced words (manifesto, 03).
- `i23-warm-spotlight-desert-set`: one warm spotlight scene (drop film, 11).
- `i12-jerseys-on-line-tiled-room`: garments on a washing line, tiled room.
- `i22-hows-stairs-daylight`: daylight street lookbook.
- `i25-studio-blue-single-look`, `i26-white-studio-single-look`: single full-body studio looks (walk-up pose, 04).

### video-refs — study in **11**
- `v2-ai-free-fall-drop3.mp4`: AI free-fall over a city, "DROP 3 · 20/03/2026" title. Use the reveal for RECORD 03 + date.

### off-brand — vibe only, never shown on site
Leather and denim: `i04` denim flat-lay, `i06 i07 i10 i15` denim pants, `i08` leather + denim front/back, `i27` leather tracksuit, `i28` Porsche leather duo, `i29 i30` leather racing/moto jackets, `i31 i33` leather back emboss/script (back-print placement idea), `i32` red leather "Breezy", `i34` Satoshi leather concept.

### dugazi-current — the current dugazi.com + Instagram (screenshots, not for publishing)
- `i65`: dugazi.com hero (Rugby Polo at the court, SS '26 bar, cotton marquee).
- `i66`: "New arrivals" tile (Osseous back print). Prices ₹1,095 / ₹1,195 visible.
- `i70`: "The Polo Edit" tile (same photo as `film/hero.jpg`).
- `i71`: @dugazi_ profile. 47 posts, "Born on the court", "RECORD 02 – Live now", highlights RECORD 02 / Drop 01.

## 2b. AI assets (added by the client, wired in prompt 05)
All `.jpg` stills were really PNG / lossless WebP; converted to real JPEG q92 at native size (1671/1672×941). Originals in `_refs/originals/` (git-ignored).
| File | What it is | Used by |
|---|---|---|
| `walkup/model-1..5.mp4` | Veo walk-to-camera clips, 1280×720, 7.93s. "Veo" watermark bottom-right (cropped out by `scripts/frames.mjs`). Model 1 overshoots after 3.6s (only 0–3.6s used) | Walk-up frames (05) |
| `walkup/model-N-start.jpg` / `-end.jpg` | First / last frame stills. `end` = poster, low-end fallback, model 1's final pose | Walk-up (05) |
| `walkup/lineup.jpg` | Real lineup of the 5 looks. Matte: `walkup/lineup-matte.webp` (`scripts/prep.py`) | Lineup + hover (05) |
| `turntable/heritage-rugby-polo.mp4` | Real 360° turn (long pauses front/back) → 72 frames even by angle | Product page turn (09) |
| `turntable/turn-osseous.jpg` + `-back.jpg` | Osseous front + back → `turntable/osseous-tee/front|back.webp` cut-outs, registered + colour-matched | Product page turn in WebGL (09) |
| `turntable/turn-rugby.jpg` | Front still of the rugby turn | Poster candidate (09) |
| `models/model-1..5.jpg` | AI character sheets. **Reference only, not shown** | — |
| `outfit/look-1..5.webp` | Full-body cut-outs of the 5 look models from `walkup/model-N-end.jpg` (`prep.py outfit`) | Make your outfit stage (07) |
| `outfit/<photo>.webp` | Garment cut-outs of the 8 look pieces from `products/*.jpg`; Osseous tee segmented out of the lifestyle photo (cloth model) | Outfit tiles + flat-lay + fly-to-bag (07) |
| `outfits/m{N}-{bottom}.jpg` + `.webp` | 10 outfit composites (model N's end frame wearing another look's joggers), made by `scripts/outfits.py` (segmentation + warp, no AI generation). `.webp` = cut-out for the stage | Make your outfit, "Shot on model" (08) |
| `rail/concrete.jpg` | Seamless dark-wine concrete texture, 512px, made by `scripts/concrete.py` | Rail + shop wall (08) |
| `outfit/fit.json` | Hanger fit per top cut-out (neckline, shoulder seams, arm slope, neck depth), made by `python scripts/fit.py`. Re-run after `prep.py outfit` | Rail + shop + product hangers (09) |
| `turntable/turntable.json` → `boxes` | Person box per rugby turntable frame (`python scripts/prep.py turnbox`, rembg) | Product page figure placement + zoom boxes (09) |
| `cotton/model.webp` | Full-body cut-out of model 1 (Rugby Polo + Authentic Jogger) from `walkup/model-1-end.jpg`, shoes kept, reflection + studio gaps removed (`prep.py cotton`). 314×885 | "Only cotton allowed" particles (06) |
| `tee/gandaberunda.webp` | Cut-out of `products/extra-gandaberunda-tee.jpg`, 2× upscaled (`python scripts/prep.py tee`) | Floating tee (11) |
| `film/reel-1.jpg` | Poster frame of `reel-1.mp4` at 5.5 s (the polo, not the shoes) | Seen on (11) |
| `footer/dugazi.json` | DUGAZI in Anton as one SVG path (`python scripts/glyphs.py`) | Footer chrome word (11) |

## 2c. Prompt 13 check (2026-12-11): found vs still placeholder

No new files arrived after prompt 12 (`public/assets` unchanged in git), so nothing new to wire in and no placeholder had a real file waiting. All 87 images are compressed JPG/WebP (6.3 MB total, largest under 350 KB; walk-up/turntable frames are WebP). Every `<img>` is either `next/image` (width/height set) or sits in a box with a fixed CSS size, so nothing shifts on load (CLS 0 on every page). The new product-page poster carries its intrinsic size.

| Asset | Status | On screen now |
|---|---|---|
| `products/*.jpg` (9 real + Heavy Jogger crop) | **Found** | Rail, shop, outfit builder, bag, search |
| Product photos: chest-stamp, side-note, gravitational, loud-front, robotic-angel tees, DZ leisure pants | Placeholder | "Coming to the rail" glass cards / colour silhouettes |
| `models/model-1..5.jpg`, `walkup/model-1..5.mp4` (+ frames), `walkup/lineup.jpg` | **Found** | Walk-up, lineup, outfit looks |
| `turntable/heritage-rugby-polo.mp4` (72 frames) | **Found** | 360° turn on the Rugby Polo page (+ new SSR poster of frame 1) |
| `turntable/osseous-tee/front + back` | **Found** | Osseous 3D photo turn |
| Turntables for Linen, Crest, joggers | Placeholder | 3D card turn |
| `film/hero.jpg` + `hero-cutout.webp` | **Found** | Hero still |
| `film/hero.mp4` / `hero.webm` | Placeholder | Hero cutout still + parallax |
| `film/drop-1..4.mp4` | Placeholder | Generated WebGL film (cotton → thread → sparks → stitch → title) |
| `film/floating-tee.mp4` | Placeholder | WebGL tee from `tee/gandaberunda.webp` |
| `film/cotton-macro.jpg` | Placeholder | Procedural knit in the hero lens |
| `film/reel-1.mp4` | **Found** (needs creator OK) | Seen on |
| `cotton/model.webp`, `outfit/*`, `outfits/*`, `rail/concrete.jpg`, `tee/gandaberunda.webp` | **Found** (made from the real assets) | Cotton scene, outfit builder, rail wall, floating tee |
| `about/umang.jpg` | Placeholder | Dark silhouette (never AI) |
| `about/workshop.mp4`, `about/thread.mp4` | Placeholder | Generated sparks / steel-to-thread scenes |
| `sfx/swoosh, tick, bag.mp3` | Placeholder | Generated WebAudio tones |
| `logo/dz-logo.png` (156 px) | Found (low-res) | Reference only; site uses the traced SVG. Icons + OG image are drawn from the same paths |

## 3. Still missing
- **Founder photo** `about/umang.jpg`: no photo is clearly Umang. Use the silhouette placeholder.
- **Studio front shots** for every product (we only have backs for the polos/joggers) and **higher-res** files (all studio shots are 533×666).
- Product photos for: `chest-stamp-tee`, `side-note-tee`, `gravitational-tee`, `loud-front-tee`, `robotic-angel-tee`, `heavy-jogger` (temporary crop in place), `dz-leisure-pants`. A studio shot for `osseous-tee`.
- Prices/names for the 5 extra products if the client wants them on the site.
- **Logo vector** (SVG/AI) — only a 156px avatar crop exists.
- Turntables for the other products (`turntable/<slug>.mp4`, real 360° clip) or front + back stills like Osseous.
- Films: `film/hero.mp4`, `film/drop-1..4.mp4`, `film/floating-tee.mp4`, `film/cotton-macro.jpg`.
- `about/workshop.mp4`, `about/thread.mp4`. (`rail/rail.jpg` is no longer needed: the rail is built in code on `rail/concrete.jpg`.)
- Sound: `sfx/swoosh.mp3`, `tick.mp3`, `bag.mp3`.
- More creator reels (`film/reel-2..n.mp4`) for "Seen on". Ask the creator before publishing `reel-1` (and for the handle: the card shows `@creator`).
- RECORD 03 drop date (film title card shows DATE TBC). Front shot of the Gandaberunda tee.
