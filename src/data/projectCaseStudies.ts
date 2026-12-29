import type { ProjectItem } from '../types/portfolio';

export interface CaseStudyCapability {
  title: string;
  detail: string;
}

export interface CaseStudyFlowStep {
  layer: string;
  detail: string;
}

export interface ProjectCaseStudyDetail {
  challenge: string;
  solution: string;
  keyCapabilities: CaseStudyCapability[];
  architecture: string;
  systemFlow: CaseStudyFlowStep[];
  engineeringHighlights: string[];
  outcome: string;
  isCustom?: boolean;
}

const formatHost = (url: string) =>
  url.replace(/^https?:\/\//, '').replace(/\/$/, '');

const getOpeningSentence = (description: string): string => {
  const firstParagraph = description.split(/\n{2,}/)[0]?.trim() ?? '';
  const sentenceMatch = firstParagraph.match(/^.*?[.!?](?:\s|$)/);
  if (sentenceMatch && sentenceMatch[0].length >= 40) {
    return sentenceMatch[0].trim();
  }
  return firstParagraph.length > 200
    ? `${firstParagraph.slice(0, 197).trimEnd()}...`
    : firstParagraph;
};

export const PROJECT_CASE_STUDIES: Record<string, ProjectCaseStudyDetail> = {
  dhakapath: {
    challenge:
      'Dhaka commuters rely on fragmented social posts to navigate student half-passes, rain-driven rickshaw surges, and sudden road blockades that standard map apps miss.',
    solution:
      'A Banglish/Bangla/English transit intelligence app that combines crowd-verified street alerts, statutory fare rules, and multi-leg routing across buses, Metro Rail, and rickshaws.',
    keyCapabilities: [
      {
        title: 'Multi-Constraint Trip Search',
        detail:
          'Typed or spoken Banglish/Bangla/English queries respecting budget, student half-pass, and avoid-hub filters with boarding landmarks for every leg.',
      },
      {
        title: 'Dynamic Fares & Disruption Rerouting',
        detail:
          'Statutory fare engine (bus student 50% with 10 BDT floor, metro, rickshaw/CNG surge ranges) plus scenario simulator and instant detour calculation.',
      },
      {
        title: 'Crowd Verification & Safety Log',
        detail:
          'Graph-grounded route verification with Bayesian crowd corroboration (30-minute half-life) and rule-based contradiction checks that filter fake alerts.',
      },
      {
        title: 'Signboard Scanner & Offline Card',
        detail:
          'Upload bus signboard or fare-chart photos via Gemini Vision to propose verified graph edges, and export lightweight offscreen-canvas route cards for offline use.',
      },
    ],
    architecture:
      'Next.js 15 App Router frontend with Leaflet + OpenStreetMap and a Next.js BFF talking to a Python FastAPI routing/validation core, backed by Supabase Postgres.',
    systemFlow: [
      {
        layer: 'Client & Voice UI',
        detail: 'Next.js 15 App Router with Leaflet map, Web Speech input, and offscreen-canvas route card export.',
      },
      {
        layer: 'Next.js BFF Layer',
        detail: 'Normalizes Banglish/Bangla requests, fare constraints, and signboard photo uploads safely.',
      },
      {
        layer: 'FastAPI Routing Core',
        detail: 'Runs graph-grounded multi-leg search, statutory fare checks, and Bayesian alert scoring.',
      },
      {
        layer: 'Supabase Postgres',
        detail: 'Persists hubs, transit edges, verified alerts, and Safety Log entries on free-tier infrastructure.',
      },
    ],
    engineeringHighlights: [
      'Route grounding verifier checks every generated leg against the live transit graph.',
      'Time-decayed Bayesian corroboration (30-minute half-life) filters contradictory crowd reports.',
      'Exports offline PNG route cards (< 45 KB) when mobile data drops mid-commute.',
    ],
    outcome:
      'Delivered as a live, open-stack urban transit prototype at dhaka-path.vercel.app supporting voice briefings, offline PNG route cards, and real-time alert simulation.',
    isCustom: true,
  },
  'hydrosense-swot': {
    challenge:
      'In Bangladesh’s flash-flood-vulnerable Haor basin, early pre-monsoon storms threaten ripening Boro rice that feeds millions, yet raw satellite datasets are hard to translate into local advisories.',
    solution:
      'A multi-decadal Earth observation analytics and flood-advisory platform combining 25 years (2001–2025) of NASA satellite precipitation data with river hydrodynamic views.',
    keyCapabilities: [
      {
        title: 'Decadal Trend Detective',
        detail:
          'Analyzes 25 years of NASA GPM IMERG satellite observations to evaluate intensifying pre-monsoon precipitation patterns against natural variability.',
      },
      {
        title: 'SWOT Hydrodynamic Ingestion',
        detail:
          'Data pipeline and coordinate transformation workflow combining NASA SWOT river data with offline fixtures for resilient demonstration and replay.',
      },
      {
        title: 'Agrarian Flood Triage',
        detail:
          'Translates river reach thresholds and rainfall intensity into plain-language harvest advisories tailored to Haor basin farmers.',
      },
      {
        title: 'Interactive Visualization & AI',
        detail:
          'Next.js dashboard featuring Three.js spatial visuals, bilingual English/Bangla UI, Gemini API explanations, and Supabase persistence.',
      },
    ],
    architecture:
      'Python ingestion and preprocessing pipelines feed structured SWOT/IMERG datasets and offline fixtures into a Next.js + Three.js web app backed by Supabase and Gemini API.',
    systemFlow: [
      {
        layer: 'Satellite Ingestion',
        detail: 'Python pipelines normalize 25 years (2001–2025) of GPM IMERG and NASA SWOT RiverSP datasets.',
      },
      {
        layer: 'Fixtures & Transform',
        detail: 'Coordinate transformations and cached offline fixtures keep replay deterministic without live API stalls.',
      },
      {
        layer: 'Analysis & Advisory',
        detail: 'Evaluates pre-monsoon trend signals and pairs river thresholds with Gemini API summaries.',
      },
      {
        layer: 'Spatial Web UI',
        detail: 'Next.js + Three.js bilingual dashboard backed by Supabase presents clear harvest guidance.',
      },
    ],
    engineeringHighlights: [
      'Uses deterministic offline fixtures so hydrodynamic views remain testable without external downtime.',
      'Combines long-horizon climate trend detection with practical Haor rice-harvest advisory cards.',
      'Supports instant English / Bangla switching across triage banners and bulletins.',
    ],
    outcome:
      'Submitted for the NASA International Space Apps Challenge 2026 ("Be An Earth System Trend Detective!") and deployed live at nasa-hackathon-seven.vercel.app.',
    isCustom: true,
  },
  kendrafi: {
    challenge:
      'Small neighborhood shopkeepers in Bangladesh face steep informal lending rates and lack collateral, creating a working-capital bottleneck for wholesale restocking.',
    solution:
      'A zero-trust cooperative risk and programmable B2B escrow protocol where neighboring merchants co-guarantee 30-day wholesale restock financing released directly to verified suppliers.',
    keyCapabilities: [
      {
        title: 'Cooperative Guarantor Model',
        detail:
          'Structures peer merchant guarantor shares and approval workflows so wholesale capital moves directly from lender to verified supplier escrow.',
      },
      {
        title: 'Multi-Agent Risk Engine',
        detail:
          'Python FastAPI core evaluating cooperative repayment capacity, sandbox stress scenarios, and risk scoring with transparent decision logs.',
      },
      {
        title: 'Programmable B2B Escrow',
        detail:
          'Solidity 0.8.20 smart contracts developed and tested with Foundry targeting Base Sepolia to enforce deterministic escrow release rules.',
      },
      {
        title: 'Full-Stack Compliance Workspace',
        detail:
          'Next.js 15 App Router workspace with RLS-protected Supabase Postgres (mapped via Prisma) and bilingual English/Bangla financial summaries.',
      },
    ],
    architecture:
      'Next.js 15 frontend and BFF route layer paired with a Python FastAPI serverless risk core, Supabase Postgres with RLS, and Solidity contracts built with Foundry on Base Sepolia.',
    systemFlow: [
      {
        layer: 'Merchant Workspace',
        detail: 'Next.js 15 App Router UI manages restock loans, guarantor approvals, and bilingual summaries.',
      },
      {
        layer: 'BFF & Risk API',
        detail: 'Next.js BFF routes proxy scoring requests to a serverless Python FastAPI core.',
      },
      {
        layer: 'Supabase & Prisma',
        detail: 'Row-Level Security protects cooperative accounts, audit logs, and sandbox datasets.',
      },
      {
        layer: 'Base Sepolia Escrow',
        detail: 'Solidity 0.8.20 contracts tested via Foundry enforce supplier-only B2B escrow releases.',
      },
    ],
    engineeringHighlights: [
      'Direct-to-supplier escrow eliminates cash diversion risk in 30-day wholesale credit cycles.',
      'Automated test coverage across Python (pytest) and smart contracts (forge test).',
      'Packaged to fit Vercel Next.js + Python serverless constraints (< 65 MB bundle).',
    ],
    outcome:
      'Active build for the International AI Builders Congress 2026 (FinSphere AI · SME Capital Engine), live in preview at kendrafi.vercel.app with ongoing contract and SaaS-readiness iterations.',
    isCustom: true,
  },
  internlink: {
    challenge:
      'University career offices often coordinate student applications, employer postings, counselor reviews, and interview prep across disconnected spreadsheets and email threads.',
    solution:
      'A unified university career and internship portal connecting students, companies, counselors, and admins in one role-aware workspace enhanced with AI preparation tools.',
    keyCapabilities: [
      {
        title: 'Multi-Role Career Workflows',
        detail:
          'Dedicated views and permissions for students, employers, career counselors, and administrators managing internships end to end.',
      },
      {
        title: 'AI Resume & Job Matching',
        detail:
          'Streamlines resume analysis, skill alignment against open internships, and structured interview preparation inside the portal.',
      },
      {
        title: 'BFF Token Security Pattern',
        detail:
          'Next.js Route Handlers act as a Backend-for-Frontend keeping 7-day refresh tokens in httpOnly, Secure cookies while issuing 15-minute JWT access tokens.',
      },
      {
        title: 'Relational Domain Schema',
        detail:
          'ASP.NET Core 8 Web API with Entity Framework Core 8 and Npgsql managing 15 normalized PostgreSQL tables hosted on Supabase.',
      },
    ],
    architecture:
      'Browser communicates strictly with Next.js App Router BFF handlers (Vercel), which proxy authenticated requests to an ASP.NET Core 8 Web API (Render) backed by Supabase PostgreSQL.',
    systemFlow: [
      {
        layer: 'Browser (Zero Tokens)',
        detail: 'Next.js App Router client UI keeps sensitive refresh credentials completely out of JS storage.',
      },
      {
        layer: 'Next.js BFF Proxy',
        detail: 'Route handlers store 7-day httpOnly Secure refresh cookies and forward short-lived Bearer JWTs.',
      },
      {
        layer: 'ASP.NET Core 8 API',
        detail: 'Enforces role-based authorization, business rules, and EF Core 8 queries over Render.',
      },
      {
        layer: 'Supabase PostgreSQL',
        detail: 'Stores 15 normalized relational tables accessed cleanly through Npgsql.',
      },
    ],
    engineeringHighlights: [
      'Split-token BFF architecture eliminates localStorage JWT exposure to XSS attacks.',
      'Designed explicitly around university SQA standards for AUST CSE 3200 + CSE 3224.',
      'CI workflow checks builds continuously on every push to GitHub.',
    ],
    outcome:
      'Built for AUST CSE 3200 (implementation) and CSE 3224 (design/SQA) with CI checks and live deployment at intern-link-eight.vercel.app.',
    isCustom: true,
  },
  'shasthyahub-ai': {
    challenge:
      'Rural patients in Bangladesh face limited specialist access, English-heavy medical interfaces, and unreliable connectivity on entry-level smartphones.',
    solution:
      'A bilingual (Bangla + English) offline-capable PWA combining four specialized healthcare AI agents, a general voice-ready assistant, and a family caregiver layer.',
    keyCapabilities: [
      {
        title: 'Nayan AI (Eye Screening)',
        detail:
          'Analyzes close-up eye photos for cataract, diabetic retinopathy, and conjunctivitis triage with urgency guidance and on-device TensorFlow.js fallback.',
      },
      {
        title: 'ScriptGuard (Prescription OCR)',
        detail:
          'Maps 65+ Bangladeshi drug brands to generics, checks interactions against OpenFDA evidence, builds dose reminders, and works offline via Tesseract.js.',
      },
      {
        title: 'GlycoVision (Meal Analysis)',
        detail:
          'Estimates calories, macros, glycemic load, and health risk flags tuned to 85+ local Bangladeshi dishes with healthier swap suggestions.',
      },
      {
        title: 'Lokhon & Poribar Care Layer',
        detail:
          'Zero-LLM weighted symptom screening with emergency escalation paths (999 / 16263 / 16463), plus family health summaries and caregiver nudge alerts.',
      },
    ],
    architecture:
      'Installable Next.js 15 PWA using Supabase, TanStack Query, shadcn/ui, Google Gemini and Groq Llama APIs, plus streaming in-page AI composers and offline fallbacks.',
    systemFlow: [
      {
        layer: 'Offline-Ready PWA',
        detail: 'Next.js 15 + shadcn/ui supports Bangla/English, low-end phones, and installable offline shells.',
      },
      {
        layer: 'On-Device Fallback',
        detail: 'Runs Tesseract.js OCR and TensorFlow.js eye triage locally when connectivity drops.',
      },
      {
        layer: 'Multi-Agent AI Layer',
        detail: 'Streams context-aware replies via Google Gemini & Groq Llama alongside OpenFDA lookups.',
      },
      {
        layer: 'Supabase & Poribar',
        detail: 'Stores reports, dose schedules, conversation history, and family caregiver nudges.',
      },
    ],
    engineeringHighlights: [
      'Deterministic zero-LLM triage guarantees red-flag symptoms escalate safely without hallucination.',
      'In-page AI composers offer Simple Words and Doctor Questions modes with streaming stop control.',
      'Localized around 65+ Bangladeshi medicines and 85+ everyday local meals.',
    ],
    outcome:
      'Showcased at AUST CSE Carnival 8.0 and SciBlitz AI Challenge 2026; live at shasthyahub-ai.vercel.app with continuous CI verification.',
    isCustom: true,
  },
  officevolt: {
    challenge:
      'Small offices routinely waste electricity through air conditioners, fans, and lights left running after hours because teams lack live visibility or automated alerts.',
    solution:
      'A real-time energy monitoring dashboard and companion Discord bot driven by a single shared backend simulating 15 smart devices across 3 office rooms.',
    keyCapabilities: [
      {
        title: 'Live Device Simulation Engine',
        detail:
          'Backend tick engine toggles smart devices every ~10 seconds across 3 rooms while remaining directly portable to ESP32-connected relays.',
      },
      {
        title: 'Socket.IO Real-Time Telemetry',
        detail:
          'Pushes instant deviceUpdate, usageUpdate, alertTriggered, and alertResolved events to the interactive SVG office floorplan.',
      },
      {
        title: 'Smart Alerting & Auto-Resolve',
        detail:
          'Detects after-hours usage and prolonged runtime anomalies, automatically clearing alerts once power conditions normalize.',
      },
      {
        title: 'Decoupled Discord Bot',
        detail:
          'discord.js v14 bot supporting slash commands and prefix aliases, communicating with the backend strictly over HTTP REST endpoints.',
      },
    ],
    architecture:
      'Single Express + Socket.IO API server exposes REST endpoints (/api/devices, /api/rooms/:room, /api/usage, /api/alerts) consumed by both the React + Vite UI and standalone Discord bot.',
    systemFlow: [
      {
        layer: 'Device Tick Engine',
        detail: 'In-memory simulator toggles 1–3 of 15 smart devices across 3 rooms on a ~10 s interval.',
      },
      {
        layer: 'Express + Socket.IO',
        detail: 'Serves initial REST state and broadcasts live updates, usage deltas, and alert transitions.',
      },
      {
        layer: 'React SVG Dashboard',
        detail: 'Animates spinning fans and glowing lights in sync with live room power totals.',
      },
      {
        layer: 'Discord Bot & AI',
        detail: 'discord.js v14 queries HTTP endpoints only; DeepSeek API summarizes abnormal usage.',
      },
    ],
    engineeringHighlights: [
      'Zero shared runtime code between backend and Discord bot keeps deployment cleanly decoupled.',
      'Smart alert rules auto-resolve once devices switch off after hours.',
      'Device abstraction swaps directly onto physical ESP32 relays with minimal API change.',
    ],
    outcome:
      'Built for Techathon 2026 by Team Prognosis with AI-assisted insights via DeepSeek API and deployed live at officevolt.vercel.app.',
    isCustom: true,
  },
  'heaven-furniture-mart': {
    challenge:
      'A bespoke luxury furniture studio in Chattogram needed an editorial web presence that conveys craftsmanship and spatial calm rather than looking like a generic e-commerce grid.',
    solution:
      'A conversion-focused landing page crafted around smooth scroll choreography, refined serif/sans typography, and friction-free consultation lead capture.',
    keyCapabilities: [
      {
        title: 'Scroll-Driven Motion Design',
        detail:
          'Choreographed section reveals using GSAP 3, ScrollTrigger, SplitText, and Framer Motion synchronized with Lenis smooth scrolling.',
      },
      {
        title: 'Editorial Typography System',
        detail:
          'Pairs self-hosted Cormorant Garamond display serif with Manrope UI text via next/font for fast loading and consistent visual hierarchy.',
      },
      {
        title: 'CSS-First Design Tokens',
        detail:
          'Built with Tailwind CSS v4 @theme tokens for disciplined surface contrast, spacing rhythm, and seamless responsive scaling.',
      },
      {
        title: 'Validated Consultation Forms',
        detail:
          'Type-safe inquiry capture powered by React Hook Form and Zod validation with zero-infrastructure deployment on Vercel.',
      },
    ],
    architecture:
      'Next.js 16 App Router with React 19, strict TypeScript, Tailwind CSS v4, GSAP 3 + Lenis, and Zod-validated form flows.',
    systemFlow: [
      {
        layer: 'Design Tokens & Fonts',
        detail: 'Tailwind v4 @theme tokens pair self-hosted Cormorant Garamond with Manrope.',
      },
      {
        layer: 'Scroll Choreography',
        detail: 'Lenis smooth scrolling drives GSAP ScrollTrigger and SplitText section timelines.',
      },
      {
        layer: 'Form Validation',
        detail: 'React Hook Form + Zod validate consultation inquiries on the client before submission.',
      },
      {
        layer: 'Vercel Edge Output',
        detail: 'Next.js 16 App Router ships lean static-first pages with minimal runtime overhead.',
      },
    ],
    engineeringHighlights: [
      'Uses CSS-first Tailwind v4 tokens for consistent color, spacing, and typography rhythm.',
      'Self-hosted Google fonts prevent layout shifts during initial hero paint.',
      'Zero heavy backend dependencies needed for fast consultation lead capture.',
    ],
    outcome:
      'Built for the RACDOX Hackathon and deployed live at heaven-furniture-mart-alpha.vercel.app.',
    isCustom: true,
  },
  campusos: {
    challenge:
      'University students lose track of room changes, deadlines, events, and announcements because critical campus updates are scattered across messaging groups and notice boards.',
    solution:
      'A unified, role-based university operating system featuring real-time CRUD dashboards, Gemini function-calling automation, and vision-based notice parsing.',
    keyCapabilities: [
      {
        title: '5 Synchronized Campus Systems',
        detail:
          'Full CRUD across Schedules, Rooms, Events, Announcements, and Assignments backed by Supabase Realtime UI synchronization.',
      },
      {
        title: 'Autonomous AI Agent',
        detail:
          'Uses Gemini function calling for multi-source reasoning, room bookings, event registrations, clarifying questions, and strict authorization refusals.',
      },
      {
        title: 'Hierarchical RBAC Pipeline',
        detail:
          'Scoped permissions separating Super Admin, Data Managers (CR / SR), and Student accounts with an approval workflow.',
      },
      {
        title: 'Vision Entry & Public Audit Trail',
        detail:
          'Parses photos of physical notices or routines via Gemini Vision into a human-in-the-loop review queue, logging every mutation to a public timeline.',
      },
    ],
    architecture:
      'Next.js 15 frontend with Tailwind CSS v4, shadcn/ui, Zod v4, and React Hook Form connected directly to Supabase Postgres, Auth, Storage, and Realtime.',
    systemFlow: [
      {
        layer: 'Role-Aware Dashboard',
        detail: 'Next.js 15 + shadcn/ui renders tailored controls for Super Admin, CR/SR, and Students.',
      },
      {
        layer: 'Gemini Tool-Calling',
        detail: 'Executes room bookings, schedule lookups, and event registrations with permission checks.',
      },
      {
        layer: 'Vision Review Queue',
        detail: 'Gemini Vision parses notice photos into structured drafts awaiting human approval.',
      },
      {
        layer: 'Supabase Realtime DB',
        detail: 'Broadcasts instant updates across 5 campus modules and writes immutable audit entries.',
      },
    ],
    engineeringHighlights: [
      'Every write action passes Zod v4 validation and logs to a transparent public audit trail.',
      'AI agent asks clarifying questions on vague prompts and refuses unauthorized actions.',
      'Eliminates stale group-chat notices by unifying CRUD and vision ingestion in one app.',
    ],
    outcome:
      'Built for AUST CSE Carnival 8.0 (AI Build Hackathon) and deployed live at cse-carnival-8-aibuild-hackathon-iota.vercel.app.',
    isCustom: true,
  },
  eventify: {
    challenge:
      'Event organizers and attendees need a reliable online marketplace capable of handling paginated discovery, user authentication, and safe ticket transactions without coupling UI and server logic.',
    solution:
      'A decoupled REST-driven event marketplace separating a responsive React frontend from a Laravel REST API and MySQL database.',
    keyCapabilities: [
      {
        title: 'Event Discovery & Hosting',
        detail:
          'Paginated browsing alongside organizer tools to publish events, manage capacity, and configure ticket tiers cleanly.',
      },
      {
        title: 'Ticket Booking Engine',
        detail:
          'Handles authenticated checkout flows, booking persistence, and inventory tracking against a relational MySQL schema.',
      },
      {
        title: 'Decoupled REST Architecture',
        detail:
          'Clear API boundary between the React.js client and PHP Laravel backend for independent scaling and maintainable frontend development.',
      },
      {
        title: 'Team Collaboration Workflow',
        detail:
          'Co-built in a 4-member university engineering team with defined frontend, backend, and project-lead ownership.',
      },
    ],
    architecture:
      'React.js SPA consuming structured REST endpoints served by PHP Laravel and persisted in MySQL.',
    systemFlow: [
      {
        layer: 'React.js Client',
        detail: 'Serves event discovery, pagination, organizer forms, and authenticated booking views.',
      },
      {
        layer: 'REST API Boundary',
        detail: 'Clean JSON endpoints decouple UI iteration from server-side business logic.',
      },
      {
        layer: 'Laravel Backend',
        detail: 'Enforces auth, ticket inventory validation, and structured transaction handling.',
      },
      {
        layer: 'MySQL Database',
        detail: 'Persists users, events, ticket tiers, and booking records relationally.',
      },
    ],
    engineeringHighlights: [
      'Clean frontend/backend separation enabled parallel work across a 4-person team.',
      'Paginated discovery keeps listing pages responsive as event counts grow.',
      'Structured ticket state prevents overselling during concurrent bookings.',
    ],
    outcome:
      'Shipped live at eventi-fy.me as a full-stack team project supporting event creation, discovery, and online ticketing.',
    isCustom: true,
  },
  'interactive-portfolio': {
    challenge:
      'Standard developer portfolios often feel static and fail to demonstrate animation craft, performance discipline, and maintainable content management.',
    solution:
      'A custom React 19 + TypeScript portfolio pairing a 30 fps interactive Canvas 2D starfield/wave background, smooth GSAP choreography, multi-font typography, and a hidden Supabase CMS.',
    keyCapabilities: [
      {
        title: 'Interactive Canvas 2D Field',
        detail:
          'Rotating 3D particle cloud, proximity cursor links, click ripples, and folded cyan wave ribbon with pause/play motion and reduced-motion support.',
      },
      {
        title: 'Editorial Hero & 3D Flip Cards',
        detail:
          'Silhouette-masked portrait with true 3D orbital depth occlusion, glassmorphic flip cards, and dedicated wide Case Study pages with real previews.',
      },
      {
        title: 'Venom Theme Transition',
        detail:
          'Full dark/light CSS variable theming animated via View Transition API polygon clips expanding from the theme toggle button.',
      },
      {
        title: 'Lazy-Loaded CMS & AI Agent',
        detail:
          'Hidden #/admin route powered by Supabase Auth, RLS, Storage, and a Gemini Edge Function with zero admin bundle overhead for visitors.',
      },
    ],
    architecture:
      'Vite 8 + React 19 + TypeScript SPA styled in a centralized CSS custom-property system, using Lenis + GSAP ScrollTrigger and stale-while-revalidate Supabase loading with static fallbacks.',
    systemFlow: [
      {
        layer: 'Static Fallback Layer',
        detail: 'Instant initial render from typed fallback datasets so the site never blocks on network latency.',
      },
      {
        layer: 'Canvas & Motion UI',
        detail: '30 fps Canvas 2D background, TargetCursor spring physics, Lenis scroll, and GSAP timelines.',
      },
      {
        layer: 'Lazy Route Splits',
        detail: 'Case Study pages and #/admin CMS load on demand so public visitors stay lean.',
      },
      {
        layer: 'GitHub Actions CI/CD',
        detail: 'Builds with Node 22 and deploys automatically to GitHub Pages via OIDC.',
      },
    ],
    engineeringHighlights: [
      'Honors prefers-reduced-motion and pauses loops cleanly when tabs are hidden.',
      'True 3D SVG depth occlusion splits the hero orbital dot across rear and front layers.',
      'Custom React Bits TargetCursor stays disabled inside #/admin and on touch devices.',
    ],
    outcome:
      'Continuously deployed to GitHub Pages via GitHub Actions OIDC pipeline at mahimrio.github.io/My_Portfolio/.',
    isCustom: true,
  },
  'zenith-protocol': {
    challenge:
      'Monolithic web game portals become brittle as new games are added, coupling game assets, global state, and backend validation together.',
    solution:
      'A modular plugin-architecture game platform where a React Host App lazy-loads self-contained game modules on demand over a shared event bus.',
    keyCapabilities: [
      {
        title: 'Plugin Host Architecture',
        detail:
          'Central React shell dynamically imports independent game modules only when launched, keeping initial load lean and isolating game code.',
      },
      {
        title: 'Shared Event Bus & State',
        detail:
          'Coordinates lifecycle events between loaded game plugins and the host shell using Zustand state management and GSAP 3 transitions.',
      },
      {
        title: 'Backend Validation & Auth',
        detail:
          'Laravel 11 REST API backed by MySQL 8+ handles user authentication, score submission, and server-side state integrity.',
      },
      {
        title: 'Audit-Hardened Codebase',
        detail:
          'Resolved 17 documented audit findings across plugin loading, state handling, and backend contracts during active platform iteration.',
      },
    ],
    architecture:
      'React 18+ + Vite + TypeScript + Zustand frontend host communicating over a shared event bus with a Laravel 11 + MySQL 8+ backend.',
    systemFlow: [
      {
        layer: 'React Host Shell',
        detail: 'Manages routing, user session, navigation chrome, and dynamic plugin mounting.',
      },
      {
        layer: 'Lazy Game Modules',
        detail: 'Self-contained games load via dynamic import() only when selected by the player.',
      },
      {
        layer: 'Event Bus & Zustand',
        detail: 'Decouples game lifecycle, score emits, and pause states from the host UI.',
      },
      {
        layer: 'Laravel 11 + MySQL',
        detail: 'Validates authentication, submitted scores, and persistent leaderboards server-side.',
      },
    ],
    engineeringHighlights: [
      'Dynamic imports prevent unused game bundles from inflating initial startup time.',
      'Shared event bus keeps plugin contracts narrow and straightforward to extend.',
      'Closed 17 audit issues across state transitions and backend validation.',
    ],
    outcome:
      'Currently in active development on GitHub with modular game plugin infrastructure and hardened API contracts.',
    isCustom: true,
  },
  mrp: {
    challenge:
      'Consumers often lack transparent, publicly accessible pricing baselines for essential goods, making it difficult to spot sudden spikes or syndicate manipulation.',
    solution:
      'A public market rate management web app designed to track, store, and display essential commodity prices transparently.',
    keyCapabilities: [
      {
        title: 'Public Price Visibility',
        detail:
          'Surfaces structured market rates clearly so everyday consumers can check expected commodity pricing before purchasing.',
      },
      {
        title: 'Flexible Document Storage',
        detail:
          'Uses MongoDB to store evolving product categories, market entries, and price updates without rigid schema bottlenecks.',
      },
      {
        title: 'Responsive React Interface',
        detail:
          'Component-driven React.js UI focused on scannable tables and quick category lookup across desktop and mobile screens.',
      },
      {
        title: 'Consumer Awareness Mission',
        detail:
          'Designed to discourage unfair pricing practices by making historical and current market rates openly viewable.',
      },
    ],
    architecture:
      'React.js frontend paired with MongoDB document persistence for tracking and serving public market rate entries.',
    systemFlow: [
      {
        layer: 'Public Web UI',
        detail: 'React.js interface lists essential goods with clean, scannable pricing views.',
      },
      {
        layer: 'Category Lookup',
        detail: 'Organizes items by commodity type so shoppers locate reference rates quickly.',
      },
      {
        layer: 'Data Layer',
        detail: 'MongoDB stores flexible product documents and updated market rate entries.',
      },
      {
        layer: 'Transparency Output',
        detail: 'Publishes open pricing benchmarks aimed at discouraging syndicate overcharging.',
      },
    ],
    engineeringHighlights: [
      'Simple, readable UI prioritizes fast price lookup on everyday consumer devices.',
      'Flexible MongoDB schema accommodates varying commodity units and market entries.',
      'Focused squarely on practical civic transparency and consumer awareness.',
    ],
    outcome:
      'Delivered as a collaborative repository on GitHub focused on civic price transparency.',
    isCustom: true,
  },
  lockin: {
    challenge:
      'Managing alternating Pattern A / B university class weeks alongside personal discipline goals across a 14-week semester is tedious in generic calendar apps.',
    solution:
      'A fast, mobile-first static React routine tracker tailored specifically to AUST CSE semester schedules and 98-day habit consistency.',
    keyCapabilities: [
      {
        title: 'Alternating Week Schedule View',
        detail:
          'Displays the full A1 group timetable with Pattern A / B week switching, theory vs. lab badges, room numbers, and faculty details.',
      },
      {
        title: '98-Day Semester Tracker',
        detail:
          'Visual 14-week progress grid featuring circular day-completion rings, weekly breakdowns, and a 4-pillars discipline framework.',
      },
      {
        title: 'Zero-Backend Persistence',
        detail:
          'All checkbox and completion state persists automatically across reloads via browser localStorage with zero login friction.',
      },
      {
        title: 'Mobile-First Dark UI',
        detail:
          'Crafted with Tailwind CSS v3 for rapid one-handed checks on phones with purple, green, and amber status accents.',
      },
    ],
    architecture:
      'Lightweight Vite + React 18 + Tailwind CSS static SPA using localStorage persistence and GitHub Pages SPA routing.',
    systemFlow: [
      {
        layer: 'Timetable Data',
        detail: 'Static A1 group schedule maps Pattern A / B alternating weeks, rooms, and labs.',
      },
      {
        layer: 'React Tracker UI',
        detail: 'Renders daily checklists and 14-week circular completion rings cleanly on mobile.',
      },
      {
        layer: 'localStorage Sync',
        detail: 'Saves habit and day-completion progress instantaneously in the browser.',
      },
      {
        layer: 'GitHub Pages SPA',
        detail: 'Serves zero-backend static assets with SPA route fallback support.',
      },
    ],
    engineeringHighlights: [
      'Zero server or authentication friction means instant load on campus connections.',
      'Color-coded theory vs. lab cues reduce morning timetable confusion.',
      'Lightweight Vite bundle stays snappy even on older mobile browsers.',
    ],
    outcome:
      'Deployed live at mahimrio.github.io/LockIn/ and iterated continuously for semester workflow improvements.',
    isCustom: true,
  },
  'fire-fighting-bot': {
    challenge:
      'Early fire response in enclosed or hazardous spaces exposes responders to heat, smoke, and delayed manual detection.',
    solution:
      'An autonomous Arduino-powered robot engineered to detect flame sources, steer directly toward the hazard, and suppress it using an onboard water pump.',
    keyCapabilities: [
      {
        title: 'Flame Detection & Sensing',
        detail:
          'Integrates directional sensor inputs polled in C on a microcontroller loop to locate active heat or flame sources quickly.',
      },
      {
        title: 'Autonomous Navigation',
        detail:
          'Drives motor control logic to approach the detected fire at an effective spraying distance while maintaining stability.',
      },
      {
        title: 'Active Water Suppression',
        detail:
          'Triggers an onboard relay/pump actuator to spray water directly onto the target zone until sensor readings clear.',
      },
      {
        title: 'Circuit Simulation in Proteus',
        detail:
          'Validated wiring, controller timing, and actuator responses inside Proteus before physical hardware assembly and testing.',
      },
    ],
    architecture:
      'Embedded C firmware running on an Arduino microcontroller with sensor array input, motor driver control, pump actuation, and Proteus circuit simulation.',
    systemFlow: [
      {
        layer: 'Sensor Array Input',
        detail: 'Directional flame sensors sample surrounding heat signatures continuously.',
      },
      {
        layer: 'Arduino C Control',
        detail: 'Decision loop compares sensor channels and selects steering vs. suppress state.',
      },
      {
        layer: 'Motor Driver Stage',
        detail: 'Guides chassis approach toward the active flame at effective spray range.',
      },
      {
        layer: 'Pump Actuation',
        detail: 'Relay engages water spray until flame readings drop back to safe baseline.',
      },
    ],
    engineeringHighlights: [
      'Pre-validated full schematic and timing behavior in Proteus before hardware soldering.',
      'Compact embedded C loop keeps reaction latency tight on microcontroller hardware.',
      'Unifies sensing, navigation, and physical suppression inside one autonomous build.',
    ],
    outcome:
      'Completed as a standalone embedded systems and robotics build demonstrating end-to-end sensing, decision logic, and physical actuation.',
    isCustom: true,
  },
  duipata: {
    challenge:
      'Autonomous incident-response bots risk making unsafe production changes or hallucinating root causes during noisy outages, leaving on-call engineers unable to audit why an action fired.',
    solution:
      'A bounded AI incident commander that runs an 8-stage investigation pipeline, constrains the model to versioned YAML guardrails and an explicit action ladder, and keeps final authority with named humans and an L0 kill switch.',
    keyCapabilities: [
      {
        title: '8-Stage Incident Pipeline',
        detail:
          'Walks every alert through Collect → Observe → Correlate → Attribute → Decide → Remediate → Verify → Learn with pinned fixture clocks and config snapshot IDs.',
      },
      {
        title: 'Config-Driven Safety Chain',
        detail:
          'Thresholds for SLO exclusions, safety guards, allowed actions, mechanisms, and port adapters live in YAML files (slo.yaml, safety_chain.yaml, ladder.yaml, mechanisms.yaml, adapters.yaml).',
      },
      {
        title: '3-Tier Reasoning Failover',
        detail:
          'Routes reasoning from Groq (openai/gpt-oss-120b) to local Ollama (qwen3:8b) to a deterministic rules engine guarded by a circuit breaker (2 failures in 60s opens for 120s).',
      },
      {
        title: 'RBAC, Kill Switch & Audit Trail',
        detail:
          'Enforces four demo roles (On-call SRE, Platform engineer, Service owner, Engineering manager), forces Autonomy L0 immediately on kill switch, and logs every state change in PostgreSQL.',
      },
    ],
    architecture:
      'Next.js 15 / React 19 / TypeScript operator console talking through nginx to dual FastAPI instances, backed by PostgreSQL 16 event-sourced audit storage, OTel Collector, Prometheus, Loki, Tempo, Grafana, and swappable GitOps/reasoning adapters.',
    systemFlow: [
      {
        layer: 'Collect & Observe',
        detail: 'Loads scenario telemetry bundles, scores SLIs from raw requests, and applies YAML-driven exclusion rules.',
      },
      {
        layer: 'Correlate & Attribute',
        detail: 'Cross-checks metrics, logs, traces, and change events to rank hypotheses and pinpoint the exact broken object and field.',
      },
      {
        layer: 'Safety Chain & Decide',
        detail: 'Runs deterministic guards in code (human recency, blast radius, ladder, autonomy L0–L3, kill switch) before proposing a revert.',
      },
      {
        layer: 'Remediate & Verify Saga',
        detail: 'Opens a field-exact Git revert PR (simulated by default), confirms cause removal after hold, and records PIR learnings.',
      },
    ],
    engineeringHighlights: [
      'Passes 36/36 local scenario replays across acceptance cases A–H, Part II (I–Q), faulty reasoning (R), and 10 policy variants.',
      'Re-seed and rename verification remaps IDs, SHAs, and emails consistently while preserving identical root-cause decisions.',
      'Labels every metric honestly as measured, implemented, simulated, or proposed to avoid fabricated claims.',
      'Enforces mandatory rationale on approve, reject, and escalate actions across role-gated API endpoints.',
    ],
    outcome:
      'Built for the MU CSE Fest 2026 AI Builders Hackathon (Powered by Phitron) Grand Finale challenge CHA-BAGAN OPS AI, deployed with a live interactive web console at dui-pata.vercel.app.',
    isCustom: true,
  },
  'sitepulse-5d': {
    challenge:
      'Construction contractors bill cumulatively while owners rely on paper measurement books and unlinked chat photos, allowing inflated running bills to drain budgets months before inspections catch shortfalls.',
    solution:
      'A phone-only, bill-first EVM vision engine where two independent models inspect 1–4 smartphone site photos blindly, feeding deterministic Python Decimal rupee accounting and a 6-rule payment gate.',
    keyCapabilities: [
      {
        title: 'Blind Dual-Model Perception',
        detail:
          'Roboflow YOLOv11 (construction-progress-monitoring-d1qhs/1) and Google Gemini 3.1 Flash-Lite (temp=0) never see the contractor\'s claim or each other\'s output, eliminating anchoring bias.',
      },
      {
        title: 'One-Way Cross-Check Rule',
        detail:
          'Flags contradictions automatically when Gemini reports a stage at >= 20% while YOLOv11 finds < 1% segmentation mask coverage, protecting against optimistic hallucinations.',
      },
      {
        title: 'Zero-LLM Decimal Payment Engine',
        detail:
          'Pure Python Decimal computes RCC slab progress (Formwork 30%, Rebar 30%, Concrete 35%, Curing 5%), subtracts paid_to_date, and enforces 6 ordered rules for Release, Part Payment, Hold & Inspect, or Needs Photos.',
      },
      {
        title: 'Local Photo Hygiene Checks',
        detail:
          'Pillow parses and strips EXIF metadata (timestamp, GPS distance) while ImageHash (pHash) catches reused site photos before recommendations reach the engineer.',
      },
    ],
    architecture:
      'Next.js 16 / React 19 / Tailwind CSS 4 frontend on Vercel paired with a FastAPI 0.168 gateway on Render, SQLite 5-table store, parallel Roboflow YOLOv11 + Gemini 3.1 Flash-Lite clients, and deterministic Decimal accounting.',
    systemFlow: [
      {
        layer: 'Upload & Hygiene',
        detail: 'Validates 1–4 smartphone photos, extracts/strips EXIF metadata, checks freshness/GPS, and detects duplicate images via pHash.',
      },
      {
        layer: 'Parallel Vision Pass',
        detail: 'Runs YOLOv11 segmentation masks and Gemini 3.1 Flash-Lite structured stage percentages independently with zero claim leakage.',
      },
      {
        layer: 'Cross-Check & Decimal EVM',
        detail: 'Reconciles model disagreements and calculates exact rupee payout net of earlier payments using pure Python Decimal.',
      },
      {
        layer: 'Engineer Decision Control',
        detail: 'Presents annotated outlines, rule trace, and ledger so the site engineer can accept, override with a written note, or request retakes.',
      },
    ],
    engineeringHighlights: [
      '46 passing Pytest unit and integration tests covering payment math (PE-01..18), photo checks (PC-01..06), vision pipeline (VP-01..06), and API routes.',
      'Ships 3 unedited NTUCE CC BY 4.0 preset cases (Matched Bill, Bill Ahead, Inflated Bill) playable immediately with zero API keys.',
      'Clean gap rules: <= 5 pts Release, 5.1–12 pts Part Payment, > 12 pts Hold & Inspect (₹0), with provisional refusal on occluded photos.',
      'Explicitly separates progress verification from structural certification and strips EXIF metadata before persistence.',
    ],
    outcome:
      'Built for Inceptrix 3.0 — Round 1 (Open Innovation), deployed with live Next.js frontend at sitepulse-5d.vercel.app and FastAPI backend on Render.',
    isCustom: true,
  },
  'jarvis-ai': {
    challenge:
      'Most personal voice assistants rely on cloud wake-word/STT/TTS pipelines, feel detached from the desktop OS, and lack a single interface that combines streaming reasoning, native automation, and audio-reactive feedback.',
    solution:
      'A frameless Electron + React 19 + FastAPI desktop assistant uniting a 3D Fibonacci particle orb HUD with a fully offline wake/STT/TTS voice loop, multi-model tool-calling brain, and native Windows OS control.',
    keyCapabilities: [
      {
        title: '3D Audio-Reactive HUD',
        detail:
          '5,000-dot Three.js Fibonacci sphere orb with 9 animated protocol states, audio-reactive speaking deformation, boot cinematic, live weather, and FPS/RAM/network telemetry.',
      },
      {
        title: 'Fully Offline Desktop Voice Loop',
        detail:
          'Runs openWakeWord ("Hey Jarvis") over WebSocket, energy-VAD PCM capture, faster-whisper (small.en, int8) STT, and locally cloned Pocket TTS voice playback with zero cloud speech dependency.',
      },
      {
        title: 'Multi-Model Tool-Calling Brain',
        detail:
          'Routes streaming requests across Groq Llama 3.3 70B (actions), GPT-OSS 120B (reasoning), and Gemini Flash (fresh web queries) while speaking responses sentence by sentence in parallel.',
      },
      {
        title: 'Native Windows Desktop Agent',
        detail:
          'Electron 43 IPC shell spawns the FastAPI server automatically and executes OS commands: launch apps, type into focused windows, volume/mute, screenshots, lock/shutdown, DuckDuckGo search, and Gmail IMAP.',
      },
    ],
    architecture:
      'Frameless Electron 43 shell hosting React 19 / Vite 8 / TypeScript / Three.js UI connected over IPC for Windows control and HTTP/WebSocket to a local FastAPI (:8765) voice server running openWakeWord, faster-whisper, Pocket TTS, DuckDuckGo, and IMAP.',
    systemFlow: [
      {
        layer: 'Offline Wake & Capture',
        detail: 'Mic streams 16 kHz PCM into /wake/ws running openWakeWord until "Hey Jarvis" triggers energy-VAD utterance capture.',
      },
      {
        layer: 'Local Transcription',
        detail: 'FastAPI /stt/transcribe converts audio locally via faster-whisper int8 without sending raw voice to cloud services.',
      },
      {
        layer: 'Multi-Model Routing',
        detail: 'LLM router picks Groq or Gemini, streams text tokens, and fires structured tool calls for OS IPC, search, or mail.',
      },
      {
        layer: 'Cloned Voice Synthesis',
        detail: 'Pocket TTS synthesizes sentences locally in parallel with text display while driving the audio-reactive 3D orb.',
      },
    ],
    engineeringHighlights: [
      'Silent boot keeps Jarvis quiet until wake word detection, with optional auto-start on Windows login.',
      'Packaged into a one-click NSIS Windows installer (Jarvis Setup 1.0.0.exe) with automatic backend path discovery.',
      'Supports browser fallback speech/STT when run outside the Electron desktop shell.',
      'Includes Live Feed (Currents API + Hacker News fallback), Memory log, System, Network, Tools, and Settings panels.',
    ],
    outcome:
      'Built as a standalone local-first desktop AI engineering project combining 3D WebGL UI, offline neural speech models, and real OS automation.',
    isCustom: true,
  },
  'vantage-arm-simulation': {
    challenge:
      'Testing robotic arm kinematics, voice control, and autonomous PIN-entry sequences directly on physical hardware risks servo brownouts, collisions, and unsafe unchecked AI commands.',
    solution:
      'A web-based 3D URDF simulation suite funneling five input adapters (dashboard, joystick, keyboard, voice, and Gemini agentic layer) through one validated MotionController safety gate with damped-least-squares inverse kinematics.',
    keyCapabilities: [
      {
        title: 'URDF 7-Joint Arm Visualization',
        detail:
          'Renders 6_dof_arm.urdf in Three.js (joint_1–joint_6 plus redundant stylus_pitch) alongside the calibrated 3D 6-key PIN test panel from key.config.json.',
      },
      {
        title: 'DLS Jacobian IK Solver',
        detail:
          'Resolves target end-effector coordinates directly at the stylus_tip frame rather than earlier links, handling redundancy cleanly without joint-limit explosions.',
      },
      {
        title: 'Single Validated MotionController',
        detail:
          'Every command adapter funnels through one choke point checking URDF joint limits, workspace reachability, and NaN bounds before animating — returning structured rejection reasons on failure.',
      },
      {
        title: 'Autonomous PIN & 5 Control Modes',
        detail:
          'Supports live dashboard sliders, joystick GUI, keyboard control, Web Speech voice parsing, autonomous multi-digit PIN entry, and optional Zod-validated Gemini agentic commands.',
      },
    ],
    architecture:
      'Next.js 15 / React 18 / TypeScript frontend using Three.js + urdf-loader, Zustand joint state store, custom DLS IK solver, single MotionController safety gate, Zod-typed /api/agentic Gemini endpoint, and ESP32 + PCA9685 Wokwi schematic.',
    systemFlow: [
      {
        layer: 'Multi-Adapter Input',
        detail: 'Dashboard, joystick, keyboard, voice parser, or Gemini API emits unified MotionCommand objects.',
      },
      {
        layer: 'IK Resolution',
        detail: 'Target pose or pressKey index resolves via key.config.json into candidate joint angles for stylus_tip.',
      },
      {
        layer: 'Safety Gate Validation',
        detail: 'MotionController verifies URDF joint limits, reachability, and finite bounds — rejecting unsafe commands with spoken reasons.',
      },
      {
        layer: 'Smooth Actuation & Telemetry',
        detail: 'Interpolates joint trajectories across the 3D URDF model while updating live telemetry and activity logs.',
      },
    ],
    engineeringHighlights: [
      'Explicitly models stylus_pitch as a redundant 7th DOF in the real URDF rather than silently ignoring it.',
      'Prevents unchecked agentic motion commands by enforcing validation inside one shared controller pipeline.',
      'Includes complete hardware pin-mapping docs for ESP32 + PCA9685 servo driver with dedicated 5–6V rail and 470–1000 µF smoothing cap.',
      'Deployed live at vantage-arm-simulation.vercel.app for instant browser testing without local ROS installation.',
    ],
    outcome:
      'Built by Team Manties for Techathon Nationals & Rover Summit 2026, deployed live on Vercel with full architecture, IK, and hardware audit documentation.',
    isCustom: true,
  },
};

export function getProjectCaseStudyDetail(
  slug: string,
  project: ProjectItem
): ProjectCaseStudyDetail {
  const existing = PROJECT_CASE_STUDIES[slug.toLowerCase().trim()];
  if (existing) return existing;

  const coreStack =
    project.tags.slice(0, 4).join(', ') +
    (project.tags.length > 4 ? `, and ${project.tags.length - 4} more tools` : '');

  return {
    challenge: getOpeningSentence(project.description),
    solution: `Engineered as ${project.role} to deliver ${project.subtitle} with a clean, maintainable technical foundation.`,
    keyCapabilities: [
      {
        title: 'Core Implementation',
        detail: `Built and structured around ${coreStack || 'modern web technologies'} for reliable performance.`,
      },
      {
        title: 'Role & Ownership',
        detail: `Primary contribution focused on ${project.role}, covering end-to-end design and execution.`,
      },
      {
        title: 'Architecture Discipline',
        detail: 'Structured for clear separation of concerns, straightforward iteration, and readable code.',
      },
      {
        title: 'Delivery Readiness',
        detail: project.live
          ? `Deployed publicly at ${formatHost(project.live)} for direct access and testing.`
          : 'Packaged for local or hardware execution with reproducible setup.',
      },
    ],
    architecture: `Implemented using ${coreStack || 'a tailored stack'} by ${project.role}.`,
    systemFlow: [
      {
        layer: 'Interface Layer',
        detail: 'User-facing experience designed for clarity, responsiveness, and quick interaction.',
      },
      {
        layer: 'Application Logic',
        detail: `Core workflows structured using ${project.tags.slice(0, 2).join(' & ') || 'the project stack'}.`,
      },
      {
        layer: 'Data & State',
        detail: 'Manages persistence, validation, and reliable state updates across features.',
      },
      {
        layer: 'Deployment',
        detail: project.live
          ? `Accessible online at ${formatHost(project.live)}.`
          : 'Configured for local or hardware execution.',
      },
    ],
    engineeringHighlights: [
      `Built end to end with role ownership as ${project.role}.`,
      `Combines ${project.tags.length} core technologies for maintainable delivery.`,
      project.inDevelopment
        ? 'Actively iterated with incremental improvements.'
        : 'Packaged as a complete, testable build.',
    ],
    outcome: `${
      project.inDevelopment
        ? 'Currently under active development with ongoing feature rollouts.'
        : 'Delivered as a complete build.'
    } ${
      project.live
        ? `Live deployment accessible at ${formatHost(project.live)}.`
        : 'Designed for local or hardware execution.'
    }`,
    isCustom: false,
  };
}
