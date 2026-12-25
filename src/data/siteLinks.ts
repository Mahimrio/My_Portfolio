export const CONTACT_EMAIL = 'rockrianto231@gmail.com';

export const GITHUB_USERNAME = 'Mahimrio';

export const SOCIAL_LINKS = {
  linkedin: 'https://www.linkedin.com/in/mahimrio',
  github: `https://github.com/${GITHUB_USERNAME}`,
  whatsapp: 'https://wa.me/8801609302952',
  facebook: 'https://facebook.com/mahim.abdullah.rianto',
  instagram: 'https://www.instagram.com/mahim_abdullah?igsh=MXd1Znkwbzh2M295Mw==',
} as const;

export const DOCUMENTS = {
  resume: {
    title: 'Resume',
    href: `${import.meta.env.BASE_URL}resume.pdf`,
    filename: 'Mahim_Abdullah_Rianto_Resume.pdf',
  },
  cv: {
    title: 'CV',
    href: `${import.meta.env.BASE_URL}cv.pdf`,
    filename: 'Mahim_Abdullah_Rianto_CV.pdf',
  },
} as const;
