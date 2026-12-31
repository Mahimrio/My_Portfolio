# Project Context: My_Portfolio

## Identity
- **Owner:** Mahim Abdullah Rianto (Mahimrio)
- **Stack:** Vite ^8 + React 19 + TypeScript ~6.0.2
- **Deployment:** GitHub Pages at `https://rianto.dev/` via GitHub Actions (`deploy.yml`) — builds on push to `main`, deploys with `actions/deploy-pages` (OIDC)
- **Base URL:** `/`. The domain is set in the repository settings (Settings, Pages), not with a `CNAME` file. The old `mahimrio.github.io/My_Portfolio/` address forwards here

## Quick Commands
| Command | Purpose |
|---|---|
| `npm run dev` | Start Vite dev server (`http://localhost:5173/`) |
| `npm run build` | `tsc -b && vite build` |
| `npm run lint` | `eslint .` |
| `npm test` | Unit tests of the handnote (`tests/`) |
| `npm run deploy` | `gh-pages -d dist` (legacy manual deploy — CI/CD now preferred) |
| `npm run preview` | `vite preview` (serve production build locally) |

## Required Check After Every Change: Scroll and Load Animations
**Every time you add a feature or update anything on the site, check that this problem has not come back before you say the work is done.** It has happened more than once: after a refresh, the entrance animations did not match the scrolling.

Test in a real browser, on the homepage, with motion on (not paused, no reduced motion):
1. **Scroll during loading:** refresh and scroll at once, while the loading screen is still up. The page must stay at the top until the screen starts to lift, and no entrance may play behind it.
2. **Scroll after loading:** refresh, wait for the loading screen to go, then scroll to the bottom at normal speed, and again fast. Every heading, card and featured project must animate as it enters from the bottom of the screen. None may appear late (already past the middle), be there without its animation, or stay hidden.
3. **Smoothness:** scroll through the page once, refresh, and scroll again. There must be no visible freezes, above all where 3D models load. Only the first visit in a new browser may have a few short ones.
4. **Phone size:** repeat steps 1 and 2 at 390px wide with touch scrolling.
5. **Back:** open a project page and go back. The page must return to the same place with nothing hidden.

Run it on `npm run dev` and on the production build (`npm run build`, then `npm run preview`). If a step fails, fix it and run all the steps again. In your final message, tell the owner the result of this check, and name any step you could not run.

Look here first when it fails: `Loader.tsx` (scroll lock), `lib/motion.ts` (`holdEntrances`, `playEntrance`, `ENTRANCE_START`), `Reveal.tsx`, `SmoothScroll.tsx` (measures positions again when the page height changes), and missing `await breathe()` calls in new scene files.

## Current UI State — Read Before Changing Anything
- **The hanging AUST ID card was removed entirely at the owner's request (2026-12-25).** The component, its styles, the GSAP `Draggable` registration and `public/assets/` are all gone. This replaces the earlier "keep the code, leave it hidden" rule. Do not bring it back unless the owner asks.
- **Write only `backdrop-filter` in `src/index.css`, never a `-webkit-backdrop-filter` line (2026-12-25):** When the `-webkit-` line comes after the standard one, the production CSS minifier drops the standard line, and Chrome and Edge then show no blur on the live site. The build adds the `-webkit-` version by itself. `npm run dev` does not minify, so check blur with `npm run build` and `npm run preview`.
- **Text on light blue buttons is navy (2026-12-25):** `Live Demo`, `See More` and the dark-mode `View Projects` button (`--hero-btn-text`) use `#06162f` text so they stay readable. Keep the blue shimmer gradients as they are.
- **Unified frosted glassmorphism cards (2026-12-19):** Per-project multi-color accents were removed from `ProjectsSection.tsx` at the owner's request (the `accent` field stays in `types/portfolio.ts`, `fallbackData.ts`, and Supabase CMS for compatibility). Both `.project-card-face` and `.cert-photo-card` share the same translucent frosted glass gradient, diagonal sheen (`::before`), subtle top-right blue radial highlight (`::after`), restrained icy hover rim, and monochrome `Featured` pill (`#f8fafc` dark mode / `#0f172a` light mode).
- **3D flip project cards, banners & Case Study pages (2026-12-19):** Clicking (or pressing `Enter`/`Space` on) a project card flips it to `.project-card-back` showing the full project description in `.project-back-content`. Keep `allowNestedScroll: true` enabled in `SmoothScroll.tsx` so mouse-wheel scrolling works inside overflowing card descriptions without dragging the scrollbar. Every project card displays bespoke `960×450` midnight-navy vector banner art (`public/projects/cards/<slug>.webp`), and clicking `Case Study →` opens the lazy-loaded dedicated page at `#/projects/<slug>`.
- **3D featured projects (2026-12-26, updated 2026-12-29):** `#projects` shows **6 featured 3D showcases** always visible (DhakaPath, HydroSense-SWOT, OfficeVolt, KendraFi, CampusOS, Vantage Arm Simulation), while **5 more 3D models** (DuiPata, SitePulse-5D, JARVIS AI, Fire Fighting Bot, ShasthyaHub-AI) and the remaining project cards live behind `More Builds`.
  - The list, texts and controls are in `src/showcase/showcases.ts`. Each model is one scene file (`cityScene.ts`, `floodScene.ts`, `officeScene.ts`, `escrowScene.ts`, `clinicScene.ts`, `campusScene.ts`, `opsScene.ts`, `sitepulseScene.ts`, `firebotScene.ts`, `jarvisScene.ts`, `armScene.ts`) built with `kit.ts` and run by `stage.ts` (camera, dragging, clicks, labels, quality). They use plain `three` and load only when the visitor comes close.
  - **Shared `WebGLRenderer` & 120 Hz+ cadence (2026-12-29):** `src/showcase/stage.ts` lazily creates **one** offscreen `WebGLRenderer` (`powerPreference: 'high-performance'`, `setScissorTest(true)`) and **one** shared `createReflections()` texture, growing monotonically (`ensureSharedSize()`) to prevent framebuffer reallocations and blitting each visible scene to its own 2D `<canvas>` via `drawImage`. Total WebGL contexts stay at **1** so adding more 3D models never triggers mobile browser context eviction. `FRAME_TIME = 6.5` ms unlocks 120 Hz+ displays while keeping adaptive DPR scaling (`watchSpeed`, initial clamp `1.5` mobile / `1.75` desktop) and `webglcontextlost`/`webglcontextrestored` recovery across all registered stages.
  - A model draws only while it is on screen and follows the motion toggle. While paused it still answers clicks.
  - `players.ts` keeps each model alive after its first start, so filtering or coming back from a project page never loads it twice.
  - Keep the `await breathe()` calls in the scene files and the steps in `startStage()` apart (`breathe()`, `compileAsync()`): done in one go they freeze the page. `reflections.ts` replaces three's `PMREMGenerator` for the same reason.
  - `public/projects/showcase/<slug>-dark.webp` and `-light.webp` show only where 3D or 2D canvas is not available. Make new ones when a model changes.
  - **Every model except DhakaPath was rebuilt or improved (2027-01-01):** each one is a real place that acts out what the project does, with people and readable screens. Do not go back to abstract cores, orbs on plinths and empty floors (JARVIS keeps its orb, because the app has one). Things visitors click must face the camera and must not be hidden by a roof or wall.
  - `src/showcase/props.ts` holds what models share: `createScreen()` (text and charts on a surface), `addPerson()`, `createWalker()`, `addTree()`, `addBush()` and `createSpark()` (a travelling light that also shows in light mode, where a glow alone turns white).
  - While motion is paused `step` is 0 but `delta` is not: a sequence the visitor starts (truck, PIN, revert PR) then jumps to its end.
  - When a button changes a value that has a slider, the scene calls `slide(command, value)` so the slider moves with it (Flash flood, Inflated bill).
  - Labels with the `showcase-label--minor` class hide on phones.
  - Fire Fighting Bot received its interactive 3D model (`firebotScene.ts`) on 2026-12-29 at the owner's request.
- **Project grid & filters (2026-12-19, updated 2026-12-29):** the grid behind `More Builds`, and the one shown while filtering or searching (all 18 projects), has **3 columns** (`2` at `<= 1180px`, `1` at `<= 720px`). Filter pills are `All`, `Academic`, `Hackathon`, `AI Engineering` (`4`: DuiPata, SitePulse-5D, JARVIS AI, Vantage Arm Simulation), `Best of UI/UX`, and `Games` (`Zenith Protocol` is tagged `['best-of-ui-ux', 'games']`, not `academic`).
- **Certification grid, framing & filters (2026-12-19):** `#certificates` keeps **4 pinned featured cards** in a 4-column desktop grid with A4 landscape `aspect-ratio: 1.414 / 1` frames and a softly blurred ambient backdrop (`.cert-photo-backdrop`) behind `object-fit: contain` so landscape and portrait certificates fill cleanly with zero white sidebars or cropped text. Filter pills are `All`, `Honors`, `Courses`, `Participation`, and `Podium Finish`. The `Featured` badge sits on the top edge of the card so it never covers a certificate (2026-12-25).
- **Interactive Canvas 2D background & motion pause (2026-12-19):** Both the homepage and `#/projects/<slug>` Case Study pages share a single lazy-loaded `PortfolioBackground` (tilt-free rotating 3D cloud, all visible nearby cloud & star particles connected to the cursor, click ripples, folded cyan/blue wave ribbon, drawn at the full speed of the screen) plus a fixed bottom-left Pause/Play motion toggle synced with `prefers-reduced-motion` and tab visibility. The toggle must stop everything that loops: the background, hero typing and orbit, the skills rows (`LogoLoop` `paused` prop), and the button shimmer and footer dot (through the `is-motion-paused` class on `<html>`). Any new looping animation has to respect it. Neither background mounts on `#/admin`. Legacy `BackgroundCanvas.tsx` and `Particles.tsx` remain in the repo (cursor tilt also removed from `Particles.tsx`) but are no longer imported by `App.tsx`.
- **Custom `<TargetCursor />` (2026-12-19):** React Bits `<TargetCursor />` (`src/components/TargetCursor.tsx`) is mounted on all public views (`/` and `#/projects/<slug>`), disabled in `#/admin` and on touch devices, and respects `motionPaused` (`spinDuration={motionPaused ? 0 : 2}`).
- **Interactive upgrade (2026-12-26):**
  - **No Dhaka clock in About:** the owner did not like it. Do not bring it back. The navbar search button shows only the icon, but `Ctrl/Cmd + K` still opens quick search.
  - **Page changes** go through `useRoute.ts` and `routeTransition.ts`. Never let a loading placeholder appear inside a view transition: it crashes Safari's engine.
  - **Overlays** (quick search, certificate viewer) render outside `#root`, which is `inert` while one is open. Open them only through `lib/overlays.ts`.
  - **Phones (`<= 768px`)** show About texts, achievements, projects and certificates as `SwipeRow`s with every item and no See More button. Project cards list four technologies and `+N`.
  - **See More / Show Less** uses `useExpandGrid.ts`: images decode first, the grid height animates, and `ScrollTrigger.refresh()` runs only once nothing moves.
  - **New certificate image in `public/certificates/`:** also add a WebP copy (longest side 1000px) to `thumbs/` and its name to `certificateImages.ts`. Admin uploads are used as they are.
  - Skills are clickable only when a project uses them. New entrances and loops must respect `isMotionPaused()`.
- **Project pages, chat and live banners (2026-12-26):**
  - **Project addresses are real paths:** `/projects/<slug>/`. Build links with `getProjectPath()` and change page with `navigate()` (`src/lib/projectRoutes.ts`). Old `#/projects/<slug>` links are rewritten to the new address. Mentions of `#/projects/<slug>` elsewhere in this file mean this page.
  - **`build/projectPages.ts`** (Vite plugin) writes one HTML file per project with its own title, description, share image and JSON-LD, plus `sitemap.xml` and `404.html`. It reads projects from Supabase and falls back to `fallbackData.ts`. A project added in the admin panel works at once through `404.html`, but needs a new deploy for its own preview.
  - **New project share image:** add a 1200x630 JPG at `public/projects/share/<slug>.jpg`. Without one, `og-card.jpg` is used.
  - **Live banners:** `ProjectBanner.tsx` puts a canvas over the card picture. `bannerScenes.ts` holds one scene per slug, drawn in the picture's 960x450 coordinates; if a picture changes, its points must change too. `bannerStage.ts` keeps only one banner moving at a time and stops with the motion toggle.
  - **Rio (AI chat, renamed 2026-12-29):** Renamed from "Ask my portfolio" to **Rio** across `PortfolioChat.tsx`, `ChatButton.tsx`, `QuickSearch.tsx`, `portfolioChat.ts`, and `supabase/functions/portfolio-chat/index.ts`. Calls the public `portfolio-chat` Edge Function (redeploy after prompt changes); usage limits are counted in the database before Gemini is called, and `portfolioSearch.ts` falls back to site data when unreachable. CV facts for the AI are in `supabase/functions/portfolio-chat/profile.ts`: update them with the CV. Mobile `.chat-close` uses `onPointerDown` `e.preventDefault()` to avoid soft-keyboard blur jumps mid-tap, `100%` panel height instead of `100dvh` double-subtraction, explicit `z-index` layering, and a `44×44` mobile hit target (`40×40` desktop, `pointer-events: none` on the SVG).
- **Entrances and the loading screen (2026-12-26):** while `Loader.tsx` covers the page, scrolling is locked and entrances wait (`holdEntrances()` in `lib/motion.ts`), so none play unseen after a refresh. New entrances must go through `playEntrance(animation, self.getVelocity())` with `ENTRANCE_START`, and need `lazy: false` next to `immediateRender: true` (without it, About showed with no animation after most refreshes). `SmoothScroll.tsx` measures trigger positions again when the page height changes.
- **Small notes in the hero (2026-12-28):** `HeroNotes.tsx` holds a rolling line beside the portrait (`HeroJourney`, from 1320px wide) and rotating quotes under the buttons (`HeroQuote`, from 1181px wide, only quotes with a known source). They are placed over the layout: the hero's own layout must not change for them. The owner turned down a strip of info cards, a list of wins and a liquid venom creature in the hero.
- **Section titles (2026-12-28):** every section has a line of its own instead of a plain name, with a terminal command above it that types itself out (`src/data/sectionTitles.ts`, drawn by `RevealHeading.tsx`). The plain name stays in the `aria-label`. A new section needs its own command and line. The menu keeps the plain names.
- **Research and Moments (2026-12-28):** `#research` comes after Projects and `#moments` after Certificates.
  - **Research** (`src/data/research.ts`, `ResearchSection.tsx`) shows the owner's proposals: the ASRG one on maternal health (`ExplainFigure.tsx`) and the Aegis-Edge thesis proposal (`CheckFigure.tsx`). The ASRG one is submitted and Aegis-Edge is in progress; neither is approved or published. Keep the status wording until the owner says otherwise. The figures use made-up numbers and say so.
  - **Every research entry needs a PDF as proof** (owner's rule) in `public/research/`. Remove phone numbers, emails, student IDs, signatures and budgets from the public copy first. The ASRG PDF there is such a copy: never replace it with the original form.
  - **Moments** (`src/data/moments.ts`, `MomentsSection.tsx`) is a pile of prints to drag. The owner chose these six events (2026-12-29); each print is the owner's own 900x1200 collage in `public/moments/`, with a 1200x1600 copy of the same name in `full/` for `View full photo` (`PhotoViewer.tsx`; it and the certificate viewer share `ImageViewer.tsx`). Never invent photos or stories.
  - A Moments photo that is not 3:4 (IAPC) sets `crop` in `moments.ts`; the viewer still shows all of it.
  - **Cursor on part of a button:** put `data-cursor-box` on the part `TargetCursor` should frame (the dots of the Moments line use it).
  - In the navbar both have their own link in page order (2026-12-29). At `<= 1340px` they fold into More, and the marker then stays on Projects during Research and on Certificates during Moments (`BAR_ITEMS`).
  - Going back from a project page opened far from its card returns to that link (`linkedSlugRef` in `useRoute.ts`).
- **Mobile polish, About, Hero scroll cue & back-to-top (2026-12-29):**
  - **No "Latest on GitHub" in About:** removed from `AboutGrid.tsx` and `src/index.css` at the owner's request; do not bring it back unless asked.
  - **Mobile hero portrait on top:** at `<= 680px`, `.hero-inner` uses `flex-direction: column-reverse` so `HeroPortrait` appears above `.hero-intro` while desktop stays 2-column.
  - **Mobile About swipe cards:** `.about-texts > *` resets `grid-column: auto; min-width: 0;` (and `.about-texts .about-card` sets `min-width: 0; height: 100%;`) at `<= 768px` so "What I Do" and "My Interests" wrap properly inside `SwipeRow`.
  - **Hero scroll cue:** frosted-glass pill with animated scroll-wheel dot (standard `backdrop-filter` only, `translate: -50% 0` so GSAP `y` entrance stays centered, dark/light styles, pauses under `is-motion-paused` and `prefers-reduced-motion`).
  - **Back-to-top button:** stacked visibly above `.chat-btn` at `z-index: 500` on desktop, tablet, and mobile (`#06162f` icon contrast, `window.scrollY > 300` checked on mount, respects `isMotionPaused()`).
- **About cards show what they say (2027-01-01):** the owner found the plain text cards not eye-catching. The layout and the owner's words stay.
  - `Who I Am` is a large statement whose words light up (`ui/LightUpText.tsx`; words between asterisks stand out). Numbers have one tick per item, and Live demos shows its share of all projects.
  - `WireDemo.tsx` (What I Do): a switch in a browser window lights an LED on a board. `DigitReader.tsx` (My Interests, the owner's choice): a real neural network reads a digit while it is drawn. `lib/readDigit.ts` runs it, `data/digitNetwork.ts` holds its weights (7 KB, trained on MNIST, 96.6% on the test digits). Everything it shows is real: never fake the answer or the neurons. Everything in this section must be about tech: the owner turned down a cricket game and a maze.
  - Building Now shows the owner's own list (`BUILDING` in `AboutGrid.tsx`), not every project marked `inDevelopment`.
  - Both scenes, and the first Building Now picture, take their height from `--demo-height`, which grows on very wide screens. The owner's screen is about 2400px wide: check that width too.
- **Handnotes (2027-01-01): add one only when the owner says so.** A handnote is a notebook with turning pages inside a project's case study, mainly for Agentic AI and ML projects.
  - When the owner says "add the handnote section" (or similar) for a project, create `src/content/handnotes/<slug>.ts` following `docs/handnote/WRITING.md`. Never add one to a project on your own.
  - **When the owner gives a PDF of handwritten notes, make the handnote from that PDF:**
    1. Find out which project it is for. Ask if it is not clear, or if that project already has a handnote.
    2. Run `python scripts/handnote_from_pdf.py "<pdf>" <slug> "<title>"` (add `--pages 1-8,10` for a part). It makes a picture of every page and a draft with the pages in the PDF's order. Keep all pages and their order unless the owner says otherwise.
    3. Look at every picture. Write a short title, an `alt` and a `transcript` for each page from what is really written there. Mark words that cannot be read as `[unclear]`: never guess, correct or add to the notes.
    4. Before it can go live, look for phone numbers, emails, addresses, student IDs, signatures, other people's names, passwords and API keys, and for pages copied from a book or a paid course. Tell the owner what is there and wait for the answer.
    5. The handwritten pages are the handnote. Do not retype them as blocks or add pages of your own unless the owner asks.
    6. Check it in `npm run dev` on desktop and phone size, run `npm run build`, and tell the owner which words were unclear.
    7. Never commit the PDF itself. It can hold hidden data.
  - Without a PDF, ask for the notes first: photos of handwritten pages, or what the project does, why, the hardest problem, results and what to change. Use only those and the project's README and code. Never invent numbers, results or quotes, and ask about what is missing.
  - Photos of real pages become `scan` pages, with the pictures in `public/handnotes/<slug>/`. For agents use a `flow` with `loop`, for ML `formula` and `chart`.
  - The code is in `src/handnote/`. `flipbook.ts` owns everything inside the stage and must not import React or project data. Text is never inserted as HTML. The build checks every note and stops on mistakes. `npm test` runs the unit tests.
  - Page addresses are `#/handnote/<page>`. A plain `#name` on a project page leads to the homepage.
  - `Digit Reader (Demo)` (`data/demoProject.ts`, `content/handnotes/demo/`) shows every block. It exists only in `npm run dev`: never move it to the live site.
- **ML Engineering filter (2027-01-01):** the pill shows by itself with the first project in that category. Add new projects to `CURATED_PROJECT_CATEGORIES` in `portfolioFilters.ts`: `ai-engineering` for agents and LLM work, `ml-engineering` for trained models, or both.
- **Smoothness (2027-01-01):** the goal is 120 fps where the screen can show it, also on weak phones. Measured: a slow phone's hero went from 51 to about 200 fps.
  - **Animate only `transform` and `opacity`.** Never loop `background-position`, `filter`, sizes or SVG attributes: they repaint every frame. The button shimmer is a sliding `::before` strip for this reason, and the portrait is two still SVG layers with the dot and star as layers of their own (never animate anything inside those SVGs, the noise filter makes a repaint very slow).
  - **A new looping CSS animation** goes into the `LOOPS` list in `src/lib/liveLoops.ts` and the "Loops play only on the screen" block in `index.css`. Loops off the screen cost as much as visible ones.
  - **Weak devices** get the `is-lite` class (`src/lib/quality.ts`): panels lose their blur and get a fuller color, and 3D models draw less. A new glass surface needs its selector in the `is-lite` block in `index.css`.
  - 3D models get ready in small steps in `startStage()` (renderer, reflections, each material, a few shapes at a time). Keep them apart.
  - A few short pauses on the very first visit are Chrome compiling its own drawing shaders. They are gone on the next visit.
- **Strict Git workflow:** Never commit, push, open a PR, or deploy without the owner's explicit command.

## Project Structure
```
src/
├── main.tsx                        Entry point, ErrorBoundary, registers ScrollTrigger (no StrictMode)
├── App.tsx                         Root: PortfolioDataProvider, TargetCursor, shared PortfolioBackground + motion toggle, #/admin & #/projects/<slug> lazy routes, SmoothScroll, Layout
├── index.css                       All global styles + scoped .admin-* & .case-study-* & .filter-* & .target-cursor* styles (~8150 lines, dark/light CSS custom properties)
├── types/
│   └── portfolio.ts                Shared TypeScript types for achievements, projects, certificates, skills, and AgentProposal
├── data/
│   ├── fallbackData.ts             Static fallback data (9 achievements, 14 projects, 10 certificates, 21 skills)
│   └── projectCaseStudies.ts       README-grounded technical case study details (challenge, solution, 4 capabilities, architecture, 4-step systemFlow, engineeringHighlights, outcome) for all 14 projects + dynamic fallback
├── context/
│   └── PortfolioDataContext.tsx    Stale-while-revalidate Supabase provider with static fallback & ScrollTrigger refresh
├── lib/
│   ├── caseStudies.ts, routeTransition.ts, useRoute.ts   Hash routes, case study loading and the card-to-page animation
│   ├── overlays.ts, createStore.ts, projectsView.ts      Shared state for overlays and the Projects filters
│   ├── quality.ts, liveLoops.ts, useOnScreen.ts          Weak-device look, loops only on screen
│   ├── scrollControl.ts, motion.ts, theme.ts             Scroll jumps and locks, pause checks, theme switch
│   ├── useExpandGrid.ts, useCardGlow.ts, useMediaQuery.ts  See More animation, pointer glow, breakpoints
│   ├── certificateImages.ts, githubActivity.ts           Certificate thumbnails and award matching, latest GitHub repos (cached 1 hour)
│   ├── colorUtils.ts               Accent/color helper utilities (used by admin panel)
│   ├── downloadFile.ts             CV/Resume PDF download helper (fetches the file, falls back to a plain link)
│   ├── portfolioApi.ts             Supabase CRUD, Storage asset upload, initial seeding, and portfolio-agent invoker
│   ├── portfolioFilters.ts         Multi-category tagging helpers & metadata for Projects and Certifications filters
│   ├── projectPreviews.ts          Registry & URL resolvers for Case Study landing screenshots (`public/projects/*.webp`) and card banners (`public/projects/cards/*.webp`)
│   ├── projectSlug.ts              `toProjectSlug()` and `getProjectSlugFromHash()` helpers for `#/projects/<slug>` routing
│   ├── supabase.ts                 Safe Supabase client singleton + resolveAssetUrl() helper
│   └── themeTransition.ts          View Transition API + GSAP polygon-clip ("venom" / "antivenom") theme switch effect
├── content/handnotes/              One notebook per project, named after its slug (`demo/` only while developing)
├── handnote/                       Notebook: types, checks, drawings, page drawing, flip engine
├── showcase/
│   ├── showcases.ts                11 3D showcases (6 featured + 5 in More Builds): order, texts, controls
│   ├── stage.ts                    Single shared WebGLRenderer blitted to per-showcase 2D canvases (120 Hz+ cadence)
│   ├── players.ts                  Keeps each model alive between visits to the section
│   ├── props.ts                    People, trees, screens with text and travelling lights for the models
│   ├── kit.ts, reflections.ts      Shapes, theme colours, lights and shared reflections for the models
│   └── cityScene.ts, floodScene.ts, officeScene.ts, escrowScene.ts, clinicScene.ts, campusScene.ts, opsScene.ts, sitepulseScene.ts, firebotScene.ts, jarvisScene.ts, armScene.ts   One 3D model each
├── components/
│   ├── admin/
│   │   ├── AdminApp.tsx            Lazy-loaded #/admin shell, auth/admin_users guard, and 1-click DB seeding
│   │   ├── AdminLogin.tsx          Email/password Supabase Auth login form
│   │   ├── AdminAgentChat.tsx      Natural-language + certificate image/PDF Gemini AI agent with preview & approval
│   │   └── AdminContentManager.tsx Tabbed manual CRUD & reordering manager for achievements/certs/projects/skills
│   ├── animations/
│   │   └── Reveal.tsx              Scroll-triggered one-shot entrance animation (`once: true`, `fullHeight` and `disabled` props)
│   ├── canvas/
│   │   ├── BackgroundCanvas.tsx    Legacy R3F Canvas (retained in repo, no longer mounted by App.tsx)
│   │   ├── Particles.tsx           Legacy 1800-point R3F particle sphere (auto-rotation only, cursor tilt removed)
│   │   ├── PortfolioBackground.tsx Lazy background wrapper (WebGL 2 with a Canvas 2D fallback, DPR clamp, visibility/pause handling, themechange listener, CSS gradient fallback)
│   │   ├── portfolioBackgroundGl.ts The background in WebGL 2 shaders
│   │   └── portfolioBackgroundDraw.ts The same in Canvas 2D, as the fallback (ambient radials, pointer halo, tilt-free 3D cloud with quiet mask, unified cursor links, click ripples, folded wave ribbon)
│   ├── pages/
│   │   └── ProjectCaseStudyPage.tsx Dedicated `#/projects/<slug>` page with floating capsule navbar, screenshot/live-iframe browser frame, balanced Overview/Tech Stack mosaic, System Flow timeline, Engineering Highlights, 2-card Architecture & Delivery breakdown, pagination & Footer
│   ├── sections/
│   │   ├── HeroPortrait.tsx        Inline SVG portrait (`hero-portrait.webp`), disk grain/grid, true 3D orbital depth occlusion (rear/front split dot), spinning star, `Caveat` "Dhaka, BD" label, React/chip glass tiles
│   │   ├── HeroSection.tsx         2-column left-aligned editorial hero, pause-aware typing (3 roles), bio, CTAs, socials, scroll cue
│   │   ├── WireDemo.tsx, DigitReader.tsx   The things to play with in the About cards
│   │   ├── AboutGrid.tsx           About texts, count-up numbers, Building Now
│   │   ├── AboutSection.tsx        About cards, scroll-driven Education timeline, draggable `LogoLoop` skill rows, Strengths
│   │   ├── AchievementsSection.tsx 9 competition, hackathon & panelist awards in responsive card grid
│   │   ├── FeaturedProject.tsx     One featured project: its 3D model, controls and texts
│   │   ├── ProjectsSection.tsx     6 featured 3D showcases + 5 3D models and remaining cards behind More Builds, FilterSearchBar, AI banner art, 3D flip overview, Case Study CTA, Live Demo & View Code links
│   │   ├── ResearchSection.tsx, ExplainFigure.tsx, CheckFigure.tsx   Research proposals with their ideas to try
│   │   ├── MomentsSection.tsx      Pile of event prints to drag, with a line of dates
│   │   ├── CertificatesSection.tsx 10 certificates (4 pinned featured + 6 expandable), FilterSearchBar, A4 `1.414/1` blurred-backdrop frames, frosted glass styling
│   │   ├── ContactSection.tsx      2-column layout + EmailJS form (state machine) with the `FoldSend` submit button
│   │   └── SocialsSection.tsx      5 social media link cards (LinkedIn, GitHub, WhatsApp, FB, IG)
│   ├── handnote/                   HandnoteSection (the notebook in a case study) and HandnoteText
│   ├── overlays/                   QuickSearch, CertificateViewer, Overlays (portal) and useModal
│   ├── ui/
│   │   ├── CountUp.tsx, SearchButton.tsx, SwipeRow.tsx   Counting numbers, navbar search icon, phone swipe rows
│   │   ├── Button.tsx              Variants: primary, outline, ghost
│   │   ├── Card.tsx                Glassmorphism card wrapper
│   │   ├── FilterSearchBar.tsx     Reusable pill category filter + live count + inline search bar with clear button
│   │   ├── FoldSend.tsx            React Bits `FoldSend` submit button for the contact form (uses `motion`)
│   │   ├── Input.tsx               Labeled input with consistent styling (label linked to its field through `useId()`)
│   │   └── LogoLoop.tsx            React Bits `LogoLoop` for the Technical Skills rows (`paused` prop follows the motion toggle)
│   ├── CvResumeDropdown.tsx        GSAP-animated Resume / CV dropdown (Resume first, CV second), optional controlled props (`isOpen`, `onOpenChange`), sliding highlight & cursor spotlight
│   ├── Footer.tsx                  Shared site footer (homepage & Case Study pages): brand, Explore links, Connect socials, CV/Resume PDFs, admin lock link, back-to-top button
│   ├── Layout.tsx                  Navbar + main + Footer wrapper
│   ├── Loader.tsx                  Full-screen loading bar (simulated progress, 60ms interval)
│   ├── Navbar.tsx                  Floating glass capsule navbar in strict document continuation order (`Home → About → More ▾ → Projects → Certificates → Contact`), sliding `.nav-tracker` pill, responsive folding, compact mobile menu
│   ├── SmoothScroll.tsx            Lenis smooth scroll integration with GSAP ScrollTrigger (`allowNestedScroll: true`)
│   └── TargetCursor.tsx            TypeScript/React 19 port of React Bits `<TargetCursor />` (spring brackets, `data-cursor-label`, `blendMode: 'difference'`, fine-pointer only)
└── assets/
    ├── hero-portrait.webp          Optimized mirrored portrait cutout (`724×922`) used by HeroPortrait
    ├── logo.png                    Custom 3D monogram logo mark used in navbar, footer & loader
    └── my-photo.jpg                Original profile photo (retained untouched)
public/
├── certificates/                   Certificate images & PDF (11 files referenced by CertificatesSection)
├── projects/
│   ├── *.webp                      11 captured `1440×900` landing-page screenshots for Case Study browser previews
│   └── cards/*.webp                14 cohesive AI-generated `960×450` midnight-navy vector banners for project cards
├── cv.pdf                          Downloadable updated full CV (linked from CvResumeDropdown & Footer)
├── favicon.png                     Site favicon (linked from `index.html`)
├── favicon.svg                     SVG version of the favicon (not linked)
├── og-card.jpg                     OpenGraph / Twitter card image (1200×630)
├── icons.svg                       SVG icon sprite
├── logo.png                        Apple touch icon (linked from `index.html`)
└── resume.pdf                      Downloadable 1-page resume (linked from CvResumeDropdown & Footer)
.github/
└── workflows/
    └── deploy.yml                  GitHub Actions CI/CD: build + deploy to GitHub Pages on push to main
```

## Key Technical Decisions

### Smooth Scrolling (Lenis + GSAP)
- `SmoothScroll` wraps public views using Lenis (`^1.3.23`) in window mode
- Automatically skipped when `(prefers-reduced-motion: reduce)` matches
- Config: `duration: 0.85`, exponential ease-out, `smoothWheel: true`, `wheelMultiplier: 1.15`, `touchMultiplier: 1.5`, `allowNestedScroll: true`
- Lenis drives `ScrollTrigger.update()` on scroll; GSAP ticker drives `lenis.raf()` (with `lagSmoothing(500, 33)`) and cleans up on unmount
- Refreshes `ScrollTrigger` once Lenis initializes, on `window` `load`, and when filter/search state changes

### CSS Architecture & Typography / Theming
- All styles live in `src/index.css` (`~8150 lines`) — no CSS modules or co-located CSS files
- Full theming via `:root` custom properties and `data-theme="dark" | "light"`
- `index.html` initializes `data-theme` pre-paint from `localStorage` or `prefers-color-scheme`
- Theme switching dispatches a `'themechange'` `CustomEvent` (consumed by `PortfolioBackground` and `ProjectCaseStudyPage`) and uses `runThemeTransition` in `src/lib/themeTransition.ts`: View Transition API + GSAP polygon-clip reveal that always spreads from the theme button: dark is the "venom" and light is the "antivenom", with the same tendril effect. Never make light mode shrink the venom back. The button shows what a click releases (`ui/ThemeIcon.tsx`): a syringe in dark mode, a venom face in light mode (owner's choice, 2026-12-28) (`SPREAD_DURATION = 2.2s`, `HOLD_BUFFER = 0.12s`, ease `'sine.inOut'`), with instant fallback when unsupported or under reduced motion
- Multi-font stack (loaded in `index.html`): **Bricolage Grotesque** (display headings), **Plus Jakarta Sans** (UI/body), **Instrument Serif** (editorial italic accent), **Space Grotesk** (tech stack tags), **JetBrains Mono** (monospace metadata/labels), and **Caveat** (`"Dhaka, BD"` hero annotation)
- Glassmorphism: unified translucent frosted panels (`backdrop-filter: blur(22px) saturate(145%)`, diagonal `::before` sheen, radial `::after` highlight) across navbar, project cards, certification cards, filter bars, and Case Study panels; OG blue shimmer `Live Demo` buttons (`btn-shimmer`)

### Navigation (Homepage & Case Study)
- **Homepage `Navbar.tsx`:** Single floating glass capsule (`min(92%, 1320px)`, `top: 18px` → `9px` when scrolled) in **strict top-to-bottom continuation order** so the sliding `.nav-tracker` pill never jumps backward:
  - Desktop (`> 1340px`): `Home → About → More ▾ (Education, Skills, Achievements) → Projects → Research → Certificates → Moments → Contact`
  - Small desktop (`1001px–1340px`): `Research` and `Moments` fold into `More ▾`
  - Medium (`761px–1000px`): `Certificates` folds into `More ▾`
  - Tablet (`681px–760px`): `Certificates` and `Contact` fold into `More ▾`
  - Mobile (`<= 680px`): compact dropdown sheet listing all 8 sections in document order (no legacy bottom tab bar)
- Right cluster: theme toggle + `CvResumeDropdown` (Resume first, CV second; mutually exclusive `openMenu: null | 'more' | 'documents' | 'mobile'`).
- **Case Study Navbar (`ProjectCaseStudyPage.tsx`):** Mirrors the floating glass capsule (`width: min(94vw, 1520px)`), placing **`Rianto.dev`** on the left, centered scroll-tracked section links (`Preview` when live, `Overview`, `Breakdown` — `Tech Stack` intentionally omitted), theme toggle + `CvResumeDropdown` on the right, and **`← Back to Projects`** positioned directly underneath `Rianto.dev`.
- **Footer cross-route navigation (`App.tsx`):** Clicking any Footer Explore link (`#about`, `#projects`, etc.) from a Case Study page bypasses the loader, returns to the homepage, smoothly scrolls to the target section, and refreshes `ScrollTrigger`.

### Interactive Canvas 2D Background (`PortfolioBackground`)
- Lazy-loaded once in `App.tsx` for both `/` and `#/projects/<slug>` (not mounted on `#/admin`)
- `portfolioBackgroundDraw.ts`: ambient radials + pointer halo, tilt-free rotating 3D 1,800-point cloud with hero-copy quiet mask & scroll dimming, near drifting stars, **unified cursor connection links** (`165px` desktop / `120px` mobile with smooth proximity fade across both `cloud` and `stars`), click ripple rings (max 3), and folded cyan/blue dotted wave ribbon with reusable `Float32Array` buffers
- Drawn with WebGL 2 in `portfolioBackgroundGl.ts` at the full speed of the screen. `portfolioBackgroundDraw.ts` draws the same picture with Canvas 2D at 30 fps where WebGL 2 is missing: change both together. Clamped DPR (`1.5` mobile / `1.75` desktop), pauses cleanly on `document.hidden` or via the bottom-left `.motion-toggle-btn`

### Hero & Portrait (`HeroSection.tsx`, `HeroPortrait.tsx`)
- 2-column left-aligned editorial hero with `Mahim Abdullah Rianto.` (`Instrument Serif` italic + underline SVG), pause-aware `TypingEffect` (`Full-Stack Developer`, `Embedded Systems Developer`, `CSE Student at AUST`), bio, CTA buttons, GitHub/LinkedIn circles, and `SCROLL` cue
- `HeroPortrait.tsx`: inline SVG (`viewBox="0 0 520 506"`, `useId()` safe def IDs) with silhouette-masked mirrored `hero-portrait.webp`, clipped disk grain/grid, **true 3D orbital depth occlusion** (orbiting cyan dot split into synchronized rear and front `<circle>` layers at `ORBIT_SPLIT_KEY_TIMES = '0;0.5082'` so it travels behind the portrait on the rear arc and in front on the front arc), spinning 8-spoke star, `Caveat` `"Dhaka, BD"` label, and floating React / microchip glass tiles

### Custom Cursor (`TargetCursor.tsx`)
- Zero-dependency TypeScript + React 19 ESLint-compliant port of React Bits `<TargetCursor />`
- Targets `.cursor-target, a, button, [role="button"]`, uses `mix-blend-mode: difference`, spring physics, corner-radius matching, click squeeze, parallax lean, and `data-cursor-label` cues (`Flip`/`Flip Back`, `Open`, `Visit`, `Source`, `Interact`, `Previous`, `Next`)
- Active only on `(hover: hover) and (pointer: fine)` devices outside `#/admin`; stops spinning when `motionPaused` is enabled

### Dedicated Case Study Pages (`#/projects/<slug>`)
- Lazy-loaded via `ProjectCaseStudyPage.tsx` (keyed inner component on `slug`)
- **Band 1:** Full-width (`min(1520px, 94vw)`) asymmetric split — Hero card (`5fr`) + Browser Preview Frame (`7fr`) displaying real `1440×900` `.webp` landing-page screenshots (for all 11 deployed projects) with floating **Launch Interactive Preview** toggle to switch to live `<iframe>`; non-live projects show a companion Build Profile card.
- **Band 2:** Equal-height mosaic (`align-items: stretch`, `7fr / 5fr`):
  - Left (`01 / Overview — About the Project`): description prose, **The Challenge** / **The Solution** pair, 2×2 numbered **Key Capabilities & Features**, and 4-tile **Delivery Snapshot** footer strip.
  - Right (`02 / Technology — Tech Stack`): `Space Grotesk` tags, 4-step connected **System Flow** timeline, **Engineering Highlights**, and bottom-anchored **Resources** links (`↗`). When Overview is the taller card, the steps and highlights share the spare height.
- **Band 3:** 2 floating frosted glass cards under the `Architecture & Delivery` heading (**System Architecture**, **Delivery & Outcome**). The challenge text appears only in Overview and the architecture text only here, so nothing repeats on the page.
- **Band 4:** Full-width Previous / All Projects / Next pagination bar + shared site `<Footer />`.

### Contact Form (EmailJS)
- Environment variables: `VITE_EMAILJS_SERVICE_ID`, `VITE_EMAILJS_TEMPLATE_ID`, `VITE_EMAILJS_PUBLIC_KEY`
- State machine: `'idle' | 'sending' | 'success' | 'error'`
- 5 form fields: `user_name`, `user_email`, `user_phone` (optional), `subject`, `message`
- Contact info panel: Email, Phone, Location (`Dhaka, Bangladesh`), University Email

### Known Issue: removeChild Error During HMR
- A `NotFoundError: removeChild` DOM exception can occur during Vite HMR when React 19 reconciliation conflicts with Lenis/GSAP DOM operations
- `ErrorBoundary` in `src/main.tsx` catches runtime errors and renders a diagnostic view
- Development-only HMR hazard; production builds are stable

### CI/CD (GitHub Actions)
- `.github/workflows/deploy.yml` runs on push to `main` + manual `workflow_dispatch`
- Concurrency group `pages-deploy` with `cancel-in-progress: true`
- Node 22, `npm ci`, injects EmailJS secrets as env vars during build, deploys via `actions/deploy-pages` (OIDC)

## Data Structures

### Achievements (AchievementsSection.tsx)
```ts
{ place: string, category: string, event: string, scope: string, accent: string, icon: 'trophy' | 'medal' | 'star' }
// Current (9 items in a responsive card grid, 3×3 on desktop):
//   1. 1st Runners Up — AI Hackathon       | 3rd IAIT National IT Fest             (Nationals)
//   2. 2nd Runners Up — IoT Hackathon      | FastRoboX 1.0 · IEEE Student Branch   (Nationals)
//   3. Top 5 — UI/UX                       | AUST CSE Carnival 7.0                 (University)
//   4. Top 10 — Techathon                  | UFTB RoboFusion 1.0                   (Nationals)
//   5. Top 10 — Project Showcase           | AUST CSE Carnival 8.0                 (University)
//   6. 9th Place — IAPC                    | AUST CSE Carnival 8.0                 (University)
//   7. Top 15 — Techathon                  | IUT Techathon & Rover Summit          (Nationals)
//   8. Finalist — AI Hackathon             | SciBlitz 2.0 · CUET IEEE Branch       (Nationals)
//   9. Star Panelist — Member (Fall 2025)  | AUSTCAIC                              (University)
```

### Projects (ProjectsSection.tsx & `src/lib/portfolioFilters.ts`)
```ts
{ title, subtitle, description, tags: string[], role, github: string | null, live: string | null, inDevelopment?: boolean, featured?: boolean, accent: string }
// Current (14 projects, 3 featured with 3D models + 11 in the 3-col grid behind See More, unified frosted glass cards + 960×450 banner art in public/projects/cards/<slug>.webp):
// Filter pills: All (14), Academic (5), Hackathon (7), AI Engineering (0 — reserved for future), Best of UI/UX (6), Games (1)
//   Pinned (6):
//     1. DhakaPath             | live: dhaka-path.vercel.app (Featured, screenshot)         | [hackathon, best-of-ui-ux]
//     2. HydroSense-SWOT       | live: nasa-hackathon-seven.vercel.app (Featured, shot)   | [hackathon]
//     3. KendraFi              | live: kendrafi.vercel.app (Featured, In Dev, shot)       | [hackathon]
//     4. InternLink            | live: intern-link-eight.vercel.app (shot)                | [academic]
//     5. ShasthyaHub-AI        | live: shasthyahub-ai.vercel.app (shot)                   | [hackathon]
//     6. OfficeVolt            | live: officevolt.vercel.app (shot)                       | [hackathon]
//   Expanded (8):
//     7. Heaven Furniture Mart | live: heaven-furniture-mart-alpha.vercel.app (shot)      | [hackathon, best-of-ui-ux]
//     8. CampusOS              | live: cse-carnival-8-aibuild-hackathon-iota.vercel.app (shot) | [hackathon, best-of-ui-ux]
//     9. Eventify              | live: eventi-fy.me (shot)                                | [academic]
//    10. Interactive Portfolio | live: rianto.dev (shot)             | [best-of-ui-ux]
//    11. Zenith Protocol       | live: null (In Dev)                                      | [best-of-ui-ux, games]
//    12. MRP                   | live: null                                               | [academic]
//    13. LockIn                | live: mahimrio.github.io/LockIn/ (In Dev, shot)          | [academic, best-of-ui-ux]
//    14. Fire Fighting Bot     | github: null, live: null                                 | [academic]
```

### Certifications (CertificatesSection.tsx & `src/lib/portfolioFilters.ts`)
```ts
{ title, issuer, date, description, image?: string, credentialId?: string, link?: string, accent?: string, featured?: boolean, previewTags?: { topLeft, topRight, heading, subtext, footerText } }
// Current (10 certificates, 4 pinned featured + 6 expandable, A4 1.414/1 blurred-backdrop frames, frosted glass cards):
// Filter pills: All, Honors, Courses, Participation, Podium Finish
// Images & PDFs served from `public/certificates/`.
//   Pinned / Featured (4):
//     1. 3rd IAIT National IT Fest – AI Hackathon Certificate of Achievement (Runner Up)   | [podium-finish, honors]
//     2. FastRoboX 1.0 – IoT Hackathon Certificate of Achievement (2nd Runner Up)          | [podium-finish, honors]
//     3. 2026 NASA Space Apps Challenge – Galactic Problem Solver                          | [honors, participation]
//     4. RoboFusion 1.0 – Techathon Certificate of Participation                           | [participation]
//   Expanded (6):
//     5. 3rd IAIT National IT Fest – AI Hackathon Certificate of Participation             | [participation]
//     6. SciBlitz 2.0 – AI Hackathon Certificate of Achievement                            | [honors]
//     7. Unpacking AI – Practical Foundations Certificate                                  | [courses]
//     8. Techathon 2026 – Hackathon Certificate of Participation                           | [participation]
//     9. Securing the Digital Future – Certificate of Participation                        | [participation]
//    10. Future-Proof Your Cyber Career – Certificate of Participation                     | [participation]
```

### Education (AboutSection.tsx)
```ts
{ degree, status: 'Ongoing' | 'Completed', institution, result, year,
  courseworkLabel?: string, coursework?: string[], achievements?: string[],
  extraCurricular?: string[], skillsAcquired?: string }
// Current: BSc in CSE (AUST), HSC (SPSC), SSC (Monipur High School & College)
// Notes:
//   - BSc displays `Coursework (Relevant)` (incl. Computer Networks, Introduction to AI, Operating Systems)
//   - BSc omits `achievements` (deduplicated against standalone Achievements section); HSC & SSC keep General Board Scholarship `achievements`
//   - BSc Involvement includes Associate Executive - AUSTCAIC, Member - AUSTPIC, Member - AUSTIDC, national robotics competitions, and Student Mentor for SSC and HSC as Home Tutor
```

### Contact Info (ContactSection.tsx)
```ts
{ icon: JSX.Element, label, value, href: string | null }
// Current: Email (rockrianto231@gmail.com), Phone (+880 1609302952),
//          Location (Dhaka, Bangladesh), University Email (mahim.cse.20230104015@aust.edu)
```

### Social Links (SocialsSection.tsx)
```ts
{ name, url, icon: JSX.Element, color: string }
// Current: LinkedIn, GitHub, WhatsApp, Facebook, Instagram
```

### Skills (AboutSection.tsx)
```ts
// Categories: languages, frameworks, databases, tools
// Languages:   Assembly, C, C++, Java, JavaScript, TypeScript
// Frameworks:  React.js, Next.js, Node.js, Django, PHP Laravel
// Databases:   MySQL, MSSQL, MongoDB, Firebase, Supabase
// Tools:       Git, VS Code, Arduino, Proteus, iGraphics
// Icons from:  https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons
// Fallback:    first 3 uppercase letters of skill name
```

### Strengths / Soft Skills (AboutSection.tsx)
```ts
// Heading: "Strengths" (4 items):
//   Teamwork & Collaboration, Problem-Solving, Tutoring & Mentoring, Analytical Thinking
```

## Environment Variables
```
VITE_EMAILJS_SERVICE_ID=
VITE_EMAILJS_TEMPLATE_ID=
VITE_EMAILJS_PUBLIC_KEY=
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```
See `.env.example`. Also configured as GitHub repository secrets for CI/CD builds. `GEMINI_API_KEY` is stored exclusively in Supabase Edge Function secrets (never in frontend `VITE_*` variables).

### Supabase CMS & Gemini Admin Agent (`#/admin`)
- Access the hidden admin panel via `#/admin` or `Ctrl + Shift + A` / `Cmd + Shift + A` (`AdminApp` is lazy-loaded so regular visitors download 0 KB of admin code).
- When `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` are unset or Supabase tables are empty, `PortfolioDataContext` seamlessly falls back to `src/data/fallbackData.ts`.
- Database schema, RLS policies (`admin_users`), Storage bucket (`portfolio-assets`), and the `portfolio-agent` Gemini 3.5 Flash-Lite (configurable via `GEMINI_MODEL`) Edge Function live under `supabase/` (see `supabase/README.md`).

## Git Branches
- `main` — production
- Recent merged PRs (`#56`–`#71`):
  - `#71` `fix/visual-polish-and-remove-id-card` — glass blur fix, visual polish, AUST ID card removed
  - `#70` `fix/cv-resume-downloads-and-linkedin` — repaired CV/Resume PDF downloads (`.gitattributes`, `downloadFile.ts`) and updated LinkedIn links
  - `#69` `feature/logo-loop-skills` — React Bits `LogoLoop` rows for Technical Skills
  - `#68` `feature/fold-send-contact-button` — React Bits `FoldSend` submit button on the contact form
  - `#67` `fix/light-mode-live-demo-gradient` — kept the blue `Live Demo` gradient in light mode
  - `#66` `docs/update-agents-and-readme` — documentation refresh
  - `#65` `feature/case-study-filters-banners-glass-ui` — Case Study overhaul, navbar continuation order, filter/search bars, 14 bespoke project banners, 3-col grid, frosted glass cert cards with A4 frames
  - `#64` `feature/target-cursor` — React Bits `<TargetCursor />` integration across public views
  - `#63` `fix/particle-tilt-and-cursor-links` — disabled particle cursor tilt, connected all nearby cloud & star particles to cursor
  - `#62` `feature/hero-navbar-background-redesign` — Canvas 2D `PortfolioBackground`, floating glass capsule navbar, editorial `HeroSection`/`HeroPortrait` with true 3D orbital dot depth occlusion
  - `#61` `feature/ui-typography-projects-case-study` — multi-font typography, unified glassmorphic project cards, slower venom theme switch, initial `#/projects/<slug>` Case Study page
  - `#60` `fix/gemini-model-update` — updated Gemini agent model to `gemini-3.5-flash-lite`
  - `#59` `fix/admin-agent-error-and-color-randomizer` — Edge Function auth/error details & accent randomizer
  - `#58`–`#57` `feature/footer-redesign` — custom 3D monogram logo, favicon & full-navigation footer
  - `#56` `fix/seed-not-null-defaults` — explicit defaults on batch-seed insert rows
- Earlier merged PR branches (`#46`–`#53`): `feature/hide-id-card`, `feature/scroll-animation-performance`, `feature/project-accents-and-new-certs`, `feature/add-new-projects-and-internlink-live`, `feature/add-kendrafi-and-dhakapath`, `feature/featured-projects-and-card-scroll`, `feature/scroll-education-timeline`

## Recent Changes (merged to `main`)
1. **Live Demo buttons & alignment** (`feature/live-demo-buttons`, `fix/align-view-code-button`) — right-aligned `Live Demo` & `View Code` links on project cards
2. **GitHub Actions CI/CD** — `.github/workflows/deploy.yml` builds and deploys to GitHub Pages on push to `main`
3. **Venom View Transition theme switch** (`src/lib/themeTransition.ts`) — slowed GSAP polygon tendril reveal (`2.2s` / `1.9s`, `sine.inOut`) with pre-paint theme script in `index.html`
4. **Achievements section** — standalone grid displaying 9 competition, hackathon & panelist awards
5. **Interactive 3D AUST ID Card Lanyard** — hidden in PR `#46`, then removed entirely on 2026-12-25 (entry 14)
6. **Scroll-driven Education timeline** (PR `#53`) — animated track fill (`scaleY`), tracking orb, and `.is-reached` milestone dots synchronized via `ResizeObserver` + `ScrollTrigger`
7. **CV / Resume animated dropdown & brand redesign** (PR `#57`–`#58`) — `CvResumeDropdown.tsx` (Resume first, CV second), custom 3D monogram `logo.png`, full-navigation `Footer.tsx`, and updated `public/cv.pdf` + `public/resume.pdf`
8. **Multi-font typography & slower theme transition** (PR `#61`) — upgraded to `Bricolage Grotesque`, `Plus Jakarta Sans`, `Instrument Serif`, `Space Grotesk`, `JetBrains Mono`, and `Caveat`; unified frosted glassmorphic project cards; initial `#/projects/<slug>` Case Study route
9. **Homepage background, floating capsule navbar & editorial hero** (PR `#62`) — lazy Canvas 2D `PortfolioBackground` + pause/play motion toggle, floating glass capsule navbar, `HeroPortrait.tsx` (`hero-portrait.webp`) with true 3D orbital cyan dot depth occlusion
10. **Tilt-free particles & unified cursor connections** (PR `#63`) — removed cursor-driven particle tilting from both `portfolioBackgroundDraw.ts` and `Particles.tsx`; connected all visible nearby `cloud` and `stars` particles to the cursor with smooth proximity fade
11. **React Bits `<TargetCursor />` integration** (PR `#64`) — strict TypeScript/React 19 port across `/` and `#/projects/<slug>` (disabled on `#/admin` and touch devices), synced with `motionPaused` and `data-cursor-label` cues
12. **Case Study overhaul, navbar continuation order, filters, project banners & glass cert cards** (PR `#65`):
    - Shared `PortfolioBackground` on Case Study pages (removed legacy `BackgroundCanvas` from bundle)
    - Captured 11 real landing-page `.webp` previews (`public/projects/*.webp`) + live `<iframe>` toggle
    - Full-width balanced Case Study layout with README-grounded `projectCaseStudies.ts` (Challenge/Solution, Key Capabilities, Architecture Notes, 4-step System Flow timeline, Engineering Highlights, Delivery Snapshot), floating capsule navbar (`Rianto.dev` left, `← Back to Projects` underneath, no `Tech Stack` nav item), and shared `<Footer />` with smooth section-hash return
    - Reordered main `Navbar.tsx` into strict top-to-bottom continuation order (`Home → About → More ▾ → Projects → Certificates → Contact`)
    - Added reusable `FilterSearchBar.tsx` + `portfolioFilters.ts` for Projects (`All`, `Academic`, `Hackathon`, `AI Engineering (0)`, `Best of UI/UX`, `Games` — `Zenith Protocol` removed from `Academic`) and Certifications (`All`, `Honors`, `Courses`, `Participation`, `Podium Finish`)
    - Generated 14 cohesive `960×450` midnight-navy vector project banners (`public/projects/cards/*.webp`) and switched `#projects` to a full-width 3-column grid (6 pinned)
    - Updated certification cards to A4 `1.414 / 1` frames with blurred ambient backdrops and matched `.cert-photo-card` to the exact frosted glass transparency & chrome of `.project-card-face`
13. **Skills rows, contact button & downloads** (PRs `#67`–`#70`) — `LogoLoop` Technical Skills rows, `FoldSend` contact submit button, light-mode `Live Demo` gradient, repaired CV/Resume downloads and LinkedIn links
14. **Visual fixes & ID card removal** (`fix/visual-polish-and-remove-id-card`):
    - Removed the hanging AUST ID card completely (component, styles, `Draggable`, `public/assets/`)
    - Restored the frosted glass blur in production builds by removing the `-webkit-backdrop-filter` lines
    - The motion toggle now also stops the skills rows, button shimmer and footer dot, and is smaller on tablets and phones so it covers less text
    - Linked every contact form label to its field, and stopped the university email wrapping mid-word on phones
    - Navy text on light blue buttons, readable `Connect ↗` links, `Featured` badge on the card edge, 3×3 achievements on desktop, exact `See More` counts
    - Case Study pages no longer repeat text (removed the `Architecture Notes` box and the `Problem & Context` card)
