# DUGAZI — progress

## Checklist
- [x] 00 — Setup
- [x] 01 — Design system + components
- [ ] 02 — Preloader, cursor, transitions, sound
- [ ] 03 — Hero + manifesto
- [ ] 04 — Walk-up lineup (desktop)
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
- Look 5 = Crest Polo (Royal Navy) + Revolutionary Jogger **Black** (Black added as a second Revolutionary Jogger colour).

## Known issues / notes
- Revolutionary Jogger "Black" is an assumption (blueprint mentions real "beige and black pants"). Change it in `products.ts` if DUGAZI sells another colour.
- Search icon is a placeholder (no search yet). Bag icon has no drawer yet (prompt 10).
- Header is cream-on-dark only; cream pages will need a light variant when one is built.
- `cacheComponents` is on: route segment configs like `dynamicParams` are not allowed; use `generateStaticParams` + Suspense instead.
- `drop` values in products.ts (approved): walk-up pieces = `RECORD 03`, the rest = `SS '26`. Change if the client says otherwise.
- Walk-up looks (approved): 1 Rugby Polo + Authentic Jogger · 2 Robotic Angel + Revolutionary Jogger (Sand Beige) · 3 Osseous + Heavy Jogger · 4 Linen Club Polo (Fawn) + DZ Leisure Pants · 5 Crest Polo (Royal Navy) + Revolutionary Jogger (Black).
- DZ logo: inline SVG in `Logo.tsx` (from blueprint). Drop the official file in `public/assets/logo/` to compare.

## Assets still needed
All of them (see CLAUDE.md → Assets). Placeholders are used until prompt 13.
