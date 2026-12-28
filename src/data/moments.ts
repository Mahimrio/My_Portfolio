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
  certificate: RegExp;
  /** Certificate shown on the print until there is a photo. */
  certificateImage: string;
  /** A photo from the event, such as `moments/fastrobox.webp` in `public/`. */
  photo?: string;
  project?: { slug: string; title: string };
}

/** Newest first. Dates are the ones on the certificates. */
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
    certificateImage: 'certificates/AI Builders Congress 2026.jpeg',
    project: { slug: 'kendrafi', title: 'KendraFi' },
  },
  {
    id: 'nasa-space-apps',
    short: 'NASA',
    title: 'NASA Space Apps Challenge',
    result: 'Galactic Problem Solver',
    day: '14–15',
    month: 'Nov 2026',
    text: 'I entered HydroSense-SWOT, which turns 25 years of satellite rain data into harvest advice for farmers in the Haor basin.',
    host: 'NASA Space Apps Challenge',
    certificate: /nasa space apps/i,
    certificateImage: 'certificates/NASA Space Apps Challenge.jpeg',
    project: { slug: 'hydrosense-swot', title: 'HydroSense-SWOT' },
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
    certificateImage: 'certificates/FastRoboX BUBT.jpeg',
  },
  {
    id: 'iait-it-fest',
    short: 'IAIT Fest',
    title: '3rd IAIT National IT Fest',
    result: 'Runner Up, AI Hackathon',
    day: 'Aug',
    month: '2026',
    text: 'Runner Up in the AI Hackathon, against teams from across the country.',
    host: 'IAIT & NCC Bank',
    certificate: /iait.*achievement/i,
    certificateImage: 'certificates/IAIT National IT Fest Achievement.jpg',
  },
  {
    id: 'techathon',
    short: 'Techathon',
    title: 'Techathon Nationals & Rover Summit',
    result: 'Top 15, Team Prognosis',
    day: '10–11',
    month: 'Jul 2026',
    text: 'Team Prognosis built OfficeVolt here: a live view of the lights, fans and air conditioners an office forgets to switch off.',
    host: 'IUT Robotics Society',
    certificate: /^techathon/i,
    certificateImage: 'certificates/IUT Techathon.jpeg',
    project: { slug: 'officevolt', title: 'OfficeVolt' },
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
    certificateImage: 'certificates/RoboFusion UFTB.png',
  },
  {
    id: 'sciblitz',
    short: 'SciBlitz',
    title: 'SciBlitz 2.0',
    result: 'Finalist, AI Hackathon',
    day: 'Nov',
    month: '2025',
    text: 'A finalist in the AI Hackathon. The earliest one on this line.',
    host: 'IEEE CUET Student Branch',
    certificate: /sciblitz/i,
    certificateImage: 'certificates/Sciblitz CUET AI Hackathon.png',
  },
];
