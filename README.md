<div align="center">

# Rianto.dev — Interactive Portfolio

**Mahim Abdullah Rianto's personal engineering portfolio — built with React 19, TypeScript, Vite 8, GSAP, and an interactive Canvas 2D starfield.**

[![Live Site](https://img.shields.io/badge/Live_Demo-mahimrio.github.io-2563eb?style=for-the-badge&logo=githubpages&logoColor=white)](https://mahimrio.github.io/My_Portfolio/)
[![React 19](https://img.shields.io/badge/React-19-20232a?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite 8](https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![GSAP](https://img.shields.io/badge/GSAP-3-88CE02?style=for-the-badge&logo=greensock&logoColor=white)](https://gsap.com/)
[![Supabase](https://img.shields.io/badge/Supabase-CMS-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)

<br />

<img src="./public/projects/interactive-portfolio.webp" alt="Rianto.dev portfolio landing page preview" width="100%" />

</div>

---

## Overview

`Rianto.dev` showcases full-stack web applications, embedded systems builds, hackathon awards, and certifications for **Mahim Abdullah Rianto** (CSE student at AUST, Dhaka, Bangladesh). The site pairs a unified frosted glassmorphism aesthetic and multi-font editorial typography with a 30 fps interactive Canvas 2D background, smooth scrolling, dedicated technical Case Study pages, live category filtering, and an optional lazy-loaded Supabase CMS with an AI-assisted admin workflow.

## Key Features

### Visual & Interactive Experience
- **Interactive Canvas 2D Background (`PortfolioBackground`):** Tilt-free rotating 3D 1,800-point starfield with a quiet mask behind hero copy, unified proximity cursor links across both cloud and star particles, click ripples, and a folded cyan/blue wave ribbon — capped at 30 fps with a persistent bottom-left **Pause / Play motion** toggle that stops every looping animation, synced to `prefers-reduced-motion` and tab visibility.
- **Editorial Hero & 3D Portrait (`HeroPortrait`):** Left-aligned editorial typography with pause-aware role typing and an inline SVG portrait featuring disk grain/grid clipping, floating tech tiles, and true 3D orbital depth occlusion (the orbiting cyan dot travels behind the portrait on the rear arc and in front on the front arc).
- **Custom `<TargetCursor />`:** Zero-dependency TypeScript/React 19 spring-physics reticle with corner-radius matching, click squeeze, `data-cursor-label` hints, and `mix-blend-mode: difference` — active on fine-pointer devices across public routes and disabled in `#/admin`.
- **Smooth Venom Theme Switch:** Full dark/light CSS custom-property theming with pre-paint initialization (no flash of wrong theme) and a View Transition API + GSAP polygon-clip reveal originating from the toggle button.
- **Floating Glass Capsule Navigation:** Strict top-to-bottom continuation order (`Home → About → More ▾ → Projects → Certificates → Contact`) with a sliding active tracker pill, responsive folding across tablet/mobile breakpoints, and a GSAP-animated **Resume / CV** dropdown.

### Content & Discovery
- **Quick Search (`Ctrl/Cmd + K`):** Jump to any project, section or certificate, download the CV, copy the email or switch theme from the keyboard.
- **Certificate Viewer:** Certificates zoom open on the page with next/previous, zoom and swipe. Matching awards open theirs too.
- **Clickable Skills:** Picking a skill shows the projects that use it.
- **Swipeable Phone Rows:** Projects, certificates and achievements become swipe rows on small screens.
- **Animated Case Study Navigation:** Project cards grow into their case study and shrink back on return.
- **Live Project Banners:** Every project banner has its own animation that follows the mouse, such as a bus on the DhakaPath route or water aimed by the Fire Fighting Bot.
- **Ask My Portfolio:** A small chat that answers questions from the projects, CV and certificates with Gemini, with usage limits. Setup is in `supabase/README.md`.
- **Playable 3D Projects:** the three featured projects are 3D models built with Three.js. Block roads in a small Dhaka and the DhakaPath bus finds another way, raise the water in the HydroSense-SWOT river basin while a satellite scans it, and switch the fans and lights of the OfficeVolt office while a gauge counts the watts. They load when you scroll near them and stop with the motion toggle.
- **Projects Showcase & 3D Flip Cards:** the other 11 projects sit behind See More in a full-width 3-column grid featuring bespoke `960×450` midnight-navy vector banner art (`public/projects/cards/*.webp`), click/keyboard 3D flip overviews with nested mouse-wheel scrolling (`allowNestedScroll`), and unified frosted glass styling.
- **Dedicated Case Study Pages (`/projects/<slug>/`):** Each project has its own address, search result and share preview. Lazy-loaded deep-dive pages with a matching floating capsule navbar, real `1440×900` landing-page screenshots paired with an on-demand interactive live `<iframe>` toggle, Challenge/Solution narratives, 2×2 Key Capabilities, a 4-step System Flow timeline, Engineering Highlights, Delivery Snapshot, an Architecture & Delivery breakdown, Previous/Next pagination, and the shared site footer.
- **Filter & Search Bars:** Reusable pill category filters with live counts and inline search across both **Projects** (`All`, `Academic`, `Hackathon`, `AI Engineering`, `Best of UI/UX`, `Games`) and **Certifications** (`All`, `Honors`, `Courses`, `Participation`, `Podium Finish`).
- **Certifications & Achievements:** 10 certificates (4 pinned featured + expandable) framed in A4 landscape `1.414 / 1` containers with softly blurred ambient backdrops so both landscape and portrait certificates fill cleanly with zero cropping, alongside 9 competition/hackathon/panelist awards.
- **Contact & Documents:** EmailJS contact form with an explicit `'idle' | 'sending' | 'success' | 'error'` state machine, direct social links, and downloadable Resume & full CV PDFs.

### Optional CMS & AI Admin (`#/admin`)
- Hidden, lazy-loaded admin workspace (`#/admin` or `Ctrl/Cmd + Shift + A`) gated by Supabase Auth and `admin_users` RLS policies (0 KB downloaded by regular visitors).
- Tabbed CRUD manager for achievements, projects, certificates, and skills, plus a natural-language / document-upload Gemini AI assistant (`supabase/functions/portfolio-agent`).
- Automatically falls back to typed static data (`src/data/fallbackData.ts`) whenever Supabase environment variables are unset or empty.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend Core** | React 19, TypeScript ~6.0, Vite 8 |
| **Motion & Graphics** | HTML5 Canvas 2D, GSAP 3 + `@gsap/react` (ScrollTrigger), Motion, Lenis Smooth Scroll, View Transition API |
| **Styling & Typography** | Global CSS Custom Properties (Dark/Light glassmorphism), Bricolage Grotesque, Plus Jakarta Sans, Instrument Serif, Space Grotesk, JetBrains Mono, Caveat |
| **Backend & CMS (Optional)** | Supabase (PostgreSQL, Auth, Storage, RLS, Edge Functions), Gemini AI (`portfolio-agent`) |
| **Integrations** | EmailJS (`@emailjs/browser`) |
| **Tooling & Hosting** | ESLint 9 (`typescript-eslint`, `react-hooks`), GitHub Actions CI/CD, GitHub Pages (OIDC) |

---

## Project Structure

```text
My_Portfolio/
├── .github/workflows/deploy.yml      # GitHub Actions build & Pages deploy (Node 22, OIDC)
├── public/
│   ├── certificates/                 # Certificate images & PDFs
│   ├── projects/
│   │   ├── *.webp                    # 11 captured 1440×900 Case Study landing screenshots
│   │   └── cards/*.webp              # 14 bespoke 960×450 project card banner illustrations
│   ├── cv.pdf                        # Full CV download
│   ├── resume.pdf                    # 1-page resume download
│   ├── favicon.svg
│   └── og-card.jpg                   # OpenGraph / Twitter preview image
├── src/
│   ├── assets/                       # hero-portrait.webp, logo.png, my-photo.jpg
│   ├── components/
│   │   ├── admin/                    # Lazy-loaded #/admin CMS & Gemini agent UI
│   │   ├── animations/               # Scroll-triggered Reveal & RevealHeading
│   │   ├── canvas/                   # PortfolioBackground (Canvas 2D) & legacy R3F files
│   │   ├── overlays/                 # Quick search, certificate viewer & portfolio chat
│   │   ├── pages/                    # ProjectCaseStudyPage (/projects/<slug>/)
│   │   ├── sections/                 # Hero, HeroPortrait, About, Achievements, Projects, Certificates, Contact, Socials
│   │   ├── ui/                       # Button, Card, FilterSearchBar, FoldSend, Input, LogoLoop, SwipeRow, CountUp, SearchButton
│   │   ├── CvResumeDropdown.tsx      # GSAP-animated Resume / CV menu
│   │   ├── Footer.tsx                # Shared footer across homepage & Case Studies
│   │   ├── Layout.tsx                # Navbar + main + Footer shell
│   │   ├── Loader.tsx                # Initial loading overlay
│   │   ├── Navbar.tsx                # Floating glass capsule navbar with sliding pill tracker
│   │   ├── SmoothScroll.tsx          # Lenis + ScrollTrigger integration
│   │   └── TargetCursor.tsx          # Custom spring-physics reticle cursor
│   ├── context/
│   │   └── PortfolioDataContext.tsx  # Stale-while-revalidate Supabase provider w/ static fallback
│   ├── data/
│   │   ├── fallbackData.ts           # Typed static portfolio dataset
│   │   └── projectCaseStudies.ts     # README-grounded technical case studies for all 14 projects
│   ├── lib/                          # portfolioApi, portfolioFilters, projectPreviews, projectSlug, supabase, themeTransition, colorUtils, downloadFile
│   ├── types/portfolio.ts            # Shared TypeScript interfaces
│   ├── App.tsx                       # Routing, shared background, TargetCursor & motion toggle
│   ├── index.css                     # Centralized design tokens, glassmorphism & responsive rules
│   └── main.tsx                      # Entry point, ErrorBoundary & GSAP plugin registration
└── supabase/                         # Schema, RLS policies, Edge Function & setup docs
```

---

## Getting Started

### Prerequisites
- **Node.js** 20+ (CI uses Node 22)
- **npm** 10+

### Local Setup

1. **Clone the repository**
   ```bash
   git clone https://github.com/Mahimrio/My_Portfolio.git
   cd My_Portfolio
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables** *(optional for browsing; required for contact form & CMS)*
   ```bash
   cp .env.example .env
   ```
   Fill in the values inside `.env` (see [Environment Variables](#environment-variables) below).

4. **Start the development server**
   ```bash
   npm run dev
   ```
   Open `http://localhost:5173/My_Portfolio/` (note the `/My_Portfolio/` Vite base path).

---

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Starts the Vite dev server with HMR at `/My_Portfolio/` |
| `npm run build` | Type-checks (`tsc -b`) and builds the production bundle into `dist/` |
| `npm run preview` | Serves the production build locally for verification |
| `npm run lint` | Runs ESLint across all `.ts` and `.tsx` files |
| `npm run deploy` | Legacy manual deploy via `gh-pages -d dist` (CI/CD is preferred) |

---

## Environment Variables

| Variable | Required | Purpose |
|---|---|---|
| `VITE_EMAILJS_SERVICE_ID` | Contact form | EmailJS service identifier |
| `VITE_EMAILJS_TEMPLATE_ID` | Contact form | EmailJS template identifier |
| `VITE_EMAILJS_PUBLIC_KEY` | Contact form | EmailJS public key |
| `VITE_SUPABASE_URL` | Optional (CMS) | Supabase project URL (falls back to `fallbackData.ts` if unset) |
| `VITE_SUPABASE_ANON_KEY` | Optional (CMS) | Supabase anon public key |

> **Security note:** `GEMINI_API_KEY` belongs exclusively in Supabase Edge Function secrets — never in frontend `VITE_*` variables. See [`supabase/README.md`](./supabase/README.md) for database schema, RLS policies, and Edge Function setup.

---

## Deployment

Pushes to `main` (or manual `workflow_dispatch` triggers) run [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml):

1. Checks out the repository and sets up **Node 22**.
2. Installs dependencies with `npm ci`.
3. Builds with `npm run build`, injecting repository secrets for EmailJS and Supabase.
4. Publishes `dist/` to **GitHub Pages** via `actions/upload-pages-artifact` and `actions/deploy-pages` (OIDC).

---

## Author

**Mahim Abdullah Rianto** — B.Sc. in Computer Science & Engineering, AUST · Dhaka, Bangladesh

- **Portfolio:** [mahimrio.github.io/My_Portfolio](https://mahimrio.github.io/My_Portfolio/)
- **GitHub:** [@Mahimrio](https://github.com/Mahimrio)
- **LinkedIn:** [Mahim Abdullah](https://www.linkedin.com/in/mahimrio)
- **Email:** [rockrianto231@gmail.com](mailto:rockrianto231@gmail.com)
