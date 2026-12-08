# DUGAZI — progress

## Checklist
- [x] 00 — Setup
- [ ] 01 — Design system + components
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

## Known issues / notes
- `cacheComponents` is on: route segment configs like `dynamicParams` are not allowed; use `generateStaticParams` + Suspense instead.
- `drop` values in products.ts are my assumption: walk-up pieces = `RECORD 03`, the rest = `SS '26`. Change if the client says otherwise.
- Walk-up looks (assumed): 1 Rugby Polo + Authentic Jogger · 2 Robotic Angel + Revolutionary Jogger · 3 Osseous + Heavy Jogger · 4 Linen Club Polo (Fawn) + DZ Leisure Pants · 5 Crest Polo (Royal Navy) + Revolutionary Jogger.
- DZ logo: not in `public/assets/logo/` yet; inline SVG comes in prompt 01 (from blueprint).

## Assets still needed
All of them (see CLAUDE.md → Assets). Placeholders are used until prompt 13.
