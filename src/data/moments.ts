export interface Moment {
  id: string;
  /** Short name on the timeline. */
  short: string;
  title: string;
  /** Handwritten on the print. */
  result: string;
  day: string;
  month: string;
  text: string;
  host: string;
  /** Finds the certificate in the portfolio data by its title. */
  certificate?: RegExp;
  /** File name of the 900x1200 print in `public/moments/`, with a 1200x1600 copy in `full/`. */
  photo: string;
  /** For a photo that is not 3:4: the shape of its print, and which part of the photo it shows. */
  crop?: { ratio: number; position: string };
  project?: { slug: string; title: string };
}

/** Newest first. Dates come from the certificates and event banners. */
export const MOMENTS: Moment[] = [
  {
    id: 'ai-builders-congress',
    short: 'AI Congress',
    title: 'AI Builders Congress',
    result: 'Top 10 of 1,100 teams!',
    day: '26',
    month: 'Dec 2026',
    text: 'A finalist in the FinSphere AI domain of Idea to Unicorn. KendraFi, my financing project for small shops, was built for it.',
    host: 'CloudCamp Bangladesh & Daffodil International University',
    certificate: /ai builders congress/i,
    photo: 'ai-builders-congress.webp',
    project: { slug: 'kendrafi', title: 'KendraFi' },
  },
  {
    id: 'mu-cse-fest',
    short: 'MU CSE Fest',
    title: 'MU CSE Fest 2026',
    result: 'Top 50 of 270+ teams!',
    day: '3–6',
    month: 'Dec 2026',
    text: 'A finalist in the Inter-University AI Builders Hackathon at Metropolitan University, with team AUST_AirGap.',
    host: 'Metropolitan University CSE Society & Phitron',
    certificate: /mu inter-university/i,
    photo: 'mu-cse-fest.webp',
    project: { slug: 'duipata', title: 'DuiPata' },
  },
  {
    id: 'fastrobox',
    short: 'FastRoboX',
    title: 'FastRoboX 1.0',
    result: '2nd Runner Up, AUST_Airgap',
    day: '13',
    month: 'Nov 2026',
    text: 'Second Runner Up in the IoT Hackathon of this national robotics competition, with team AUST_Airgap.',
    host: 'IEEE BUBT Student Branch & BUBT',
    certificate: /fastrobox/i,
    photo: 'fastrobox.webp',
  },
  {
    id: 'iait-it-fest',
    short: 'IAIT Fest',
    title: '3rd IAIT National IT Fest',
    result: 'Runner Up, AI Hackathon',
    day: 'Aug',
    month: '2026',
    text: 'Runner Up in the AI Hackathon, with team AUST_AirGap. Our project was DhakaPath, a route finder for Dhaka.',
    host: 'IAIT & NCC Bank',
    certificate: /iait.*achievement/i,
    photo: 'iait-it-fest.webp',
    project: { slug: 'dhakapath', title: 'DhakaPath' },
  },
  {
    id: 'iapc',
    short: 'IAPC',
    title: 'Intra AUST Programming Contest',
    result: '9th place, BuggedOut',
    day: 'Jul',
    month: '2026',
    text: 'Ninth place in the IAPC at AUST CSE Carnival 8.0, with team BuggedOut. My best finish in four editions.',
    host: 'Ahsanullah University of Science and Technology',
    photo: 'iapc.webp',
    crop: { ratio: 0.84, position: '60% 50%' },
  },
  {
    id: 'robofusion',
    short: 'RoboFusion',
    title: 'RoboFusion 1.0',
    result: 'Top 10, Techathon',
    day: 'Mar',
    month: '2026',
    text: 'A Top 10 place in the Techathon at the University of Frontier Technology, Bangladesh.',
    host: 'UFTB Robotics Club & Walton',
    certificate: /robofusion/i,
    photo: 'robofusion.webp',
  },
];
