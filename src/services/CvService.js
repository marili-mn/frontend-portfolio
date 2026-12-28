const CV_FILES = {
  es: 'assets/pdf/Nahuel Marcilli - CV Ingeniería Software.pdf',
  pt: 'assets/htmlTemplates/resume_ats_pt.html'
};
const DEFAULT_CV = 'assets/pdf/Nahuel Marcilli - Software Engineer Resume.pdf';

export const getCvUrl = (lang) => CV_FILES[lang] || DEFAULT_CV;
