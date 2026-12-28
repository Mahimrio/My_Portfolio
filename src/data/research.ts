export interface Proposal {
  id: string;
  /** Bold start of the line above the title. Change it only when the real status changes. */
  status: string;
  statusDetail: string;
  title: string;
  subtitle: string;
  summary: string;
  detail: string;
  methods: string[];
  team?: { role: string; name: string }[];
  planTitle: string;
  plan: { when: string; step: string }[];
  /** The proof: a PDF in `public/research/`, without contact details, IDs, signatures or budgets. */
  pdf: string;
  figure: 'explain' | 'check';
}

/** Research proposals. None is approved or published yet, and nothing here may suggest that. */
export const PROPOSALS: Proposal[] = [
  {
    id: 'maternal-health',
    status: 'Submitted',
    statusDetail: 'to the AUST Student Research Grant (ASRG)',
    title: 'Explainable Artificial Intelligence (XAI) for Global Maternal-Health Risk Prediction',
    subtitle: 'A Transparent and Generalizable Framework',
    summary:
      'Models can spot a high-risk pregnancy, but doctors rarely see why, so few of them trust the answer. We propose a model that shows its reasons for every patient, and is checked for fairness and by clinicians.',
    detail:
      'Two public datasets from Bangladesh: 1,013 records of vital signs (UCI) and 609 hospital records (Mendeley).',
    methods: ['SHAP', 'LIME', 'Explainable Boosting Machines', 'XGBoost', 'Fuzzy logic'],
    team: [
      { role: 'Co-Principal Investigator', name: 'Mahim Abdullah Rianto' },
      { role: 'Principal Investigator', name: 'Sanjida Amin Erin' },
      { role: 'Project Mentor', name: 'Md Hasan Al Kayem, Lecturer, CSE' },
    ],
    planTitle: 'The proposed year',
    plan: [
      { when: 'Oct 2026', step: 'Problem and ethics' },
      { when: 'Dec 2026', step: 'Data' },
      { when: 'Feb 2027', step: 'Models' },
      { when: 'Apr 2027', step: 'Explanations' },
      { when: 'Jun 2027', step: 'Fairness and clinicians' },
      { when: 'Aug 2027', step: 'Prototype and paper' },
    ],
    pdf: 'research/asrg-maternal-health-proposal.pdf',
    figure: 'explain',
  },
  {
    id: 'aegis-edge',
    status: 'Thesis proposal',
    statusDetail: 'prepared for supervisor review',
    title: 'Aegis-Edge and NARV',
    subtitle: 'A Deterministically Grounded Edge Architecture for Safety-Directive Synthesis',
    summary:
      'In a factory, a language model that changes one number can hurt someone. Aegis-Edge lets fixed rules decide what is dangerous. The model only words the instruction, and every number in it is checked before anyone reads it.',
    detail:
      'Designed to run offline on a Raspberry Pi 5, with small models of 0.5 to 1.5 billion parameters. If a check fails, an approved template is shown instead.',
    methods: ['Retrieval (RAG)', 'Quantized LLM', 'llama.cpp', 'Constrained decoding', 'MQTT'],
    planTitle: 'The proposed tests',
    plan: [
      { when: 'Stage 0', step: 'Pipeline on a computer' },
      { when: 'Stage 1', step: 'Raspberry Pi 5, 8 GB' },
      { when: 'Stage 2', step: 'Raspberry Pi 5, 4 GB' },
      { when: 'Stage 3', step: 'Industrial pilot' },
    ],
    pdf: 'research/aegis-edge-thesis-proposal.pdf',
    figure: 'check',
  },
];

/** Example weights for the first figure. They are not results of the study. */
export const EXAMPLE_BASE = 10;
export const EXAMPLE_FACTORS = [
  { name: 'Blood pressure', push: 32, startsHigh: true },
  { name: 'Blood sugar', push: 26, startsHigh: true },
  { name: 'Heart rate', push: 12, startsHigh: false },
  { name: 'Temperature', push: 8, startsHigh: false },
];

/** Example gas limit for the second figure, and the wrong one the model writes when it slips. */
export const EXAMPLE_LIMIT = 50;
export const EXAMPLE_SLIP = 500;
