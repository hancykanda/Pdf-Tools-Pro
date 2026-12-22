/** Lightweight UI language support. Only interface chrome is translated — facts never. */
export const LANGS = ['en', 'sw', 'fr', 'ar', 'pt', 'ha'] as const;
export type Lang = (typeof LANGS)[number];
export const LANG_LABELS: Record<Lang, string> = {
  en: 'English', sw: 'Kiswahili', fr: 'Français', ar: 'العربية', pt: 'Português', ha: 'Hausa',
};

const DICT: Record<string, Record<Lang, string>> = {
  'nav.tools': { en: 'PDF Tools', sw: 'Zana za PDF', fr: 'Outils PDF', ar: 'أدوات PDF', pt: 'Ferramentas PDF', ha: 'Kayan PDF' },
  'nav.papers': { en: 'Past Papers', sw: 'Mitihani ya Zamani', fr: 'Sujets d’examen', ar: 'امتحانات سابقة', pt: 'Provas antigas', ha: 'Tsofaffin jarrabawa' },
  'nav.notes': { en: 'Notes', sw: 'Vidokezo', fr: 'Notes', ar: 'ملاحظات', pt: 'Notas', ha: 'Bayanai' },
  'nav.books': { en: 'Books', sw: 'Vitabu', fr: 'Livres', ar: 'كتب', pt: 'Livros', ha: 'Littattafai' },
  'nav.analysis': { en: 'Book Analysis', sw: 'Uchambuzi wa Vitabu', fr: 'Analyse de livres', ar: 'تحليل الكتب', pt: 'Análise de livros', ha: 'Nazarin littattafai' },
  'nav.schools': { en: 'Schools', sw: 'Shule', fr: 'Écoles', ar: 'مدارس', pt: 'Escolas', ha: 'Makarantu' },
  'nav.contact': { en: 'Contact', sw: 'Mawasiliano', fr: 'Contact', ar: 'اتصل بنا', pt: 'Contato', ha: 'Tuntuɓi' },
  'nav.search': { en: 'Search', sw: 'Tafuta', fr: 'Rechercher', ar: 'بحث', pt: 'Pesquisar', ha: 'Nema' },
  'nav.jobs': { en: 'Jobs', sw: 'Kazi', fr: 'Emplois', ar: 'وظائف', pt: 'Vagas', ha: 'Ayyuka' },
  'ui.language': { en: 'Language', sw: 'Lugha', fr: 'Langue', ar: 'اللغة', pt: 'Idioma', ha: 'Harshe' },
  'nav.education': { en: 'Education', sw: 'Elimu', fr: 'Éducation', ar: 'التعليم', pt: 'Educação', ha: 'Ilimi' },
  'nav.results': { en: 'Results', sw: 'Matokeo', fr: 'Résultats', ar: 'النتائج', pt: 'Resultados', ha: 'Sakamako' },
  'nav.careers': { en: 'Careers', sw: 'Kazi', fr: 'Carrières', ar: 'الوظائف', pt: 'Carreiras', ha: 'Ayyuka' },
  'auth.login': { en: 'Log in', sw: 'Ingia', fr: 'Connexion', ar: 'تسجيل الدخول', pt: 'Entrar', ha: 'Shiga' },
  'auth.signup': { en: 'Sign up free', sw: 'Jisajili bure', fr: 'Inscription gratuite', ar: 'إنشاء حساب', pt: 'Cadastre-se', ha: 'Yi rajista kyauta' },
  'auth.dashboard': { en: 'Dashboard', sw: 'Dashibodi', fr: 'Tableau de bord', ar: 'لوحة التحكم', pt: 'Painel', ha: 'Allon' },
  'schools.home': { en: 'Home', sw: 'Mwanzo', fr: 'Accueil', ar: 'الرئيسية', pt: 'Início', ha: 'Gida' },
  'schools.find': { en: 'Find a School', sw: 'Tafuta Shule', fr: 'Trouver une école', ar: 'ابحث عن مدرسة', pt: 'Encontrar escola', ha: 'Nemo makaranta' },
  'schools.match': { en: 'Match Me', sw: 'Nilinganishe', fr: 'Trouver mon école', ar: 'طابقني', pt: 'Combine-me', ha: 'Daidaita ni' },
  'schools.browse': { en: 'Browse', sw: 'Vinjari', fr: 'Parcourir', ar: 'تصفح', pt: 'Explorar', ha: 'Bincika' },
  'schools.resources': { en: 'Resources', sw: 'Rasilimali', fr: 'Ressources', ar: 'الموارد', pt: 'Recursos', ha: 'Albarkatu' },
  'schools.results': { en: 'NECTA Results', sw: 'Matokeo ya NECTA', fr: 'Résultats NECTA', ar: 'نتائج NECTA', pt: 'Resultados NECTA', ha: 'Sakamakon NECTA' },
  'schools.rankings': { en: 'School Rankings', sw: 'Orodha ya Shule', fr: 'Classement des écoles', ar: 'تصنيف المدارس', pt: 'Classificação', ha: 'Jerin makarantu' },
  'schools.countries': { en: 'Countries', sw: 'Nchi', fr: 'Pays', ar: 'الدول', pt: 'Países', ha: 'Kasashe' },
  'schools.shortlist': { en: 'Saved Shortlist', sw: 'Orodha Yangu', fr: 'Liste enregistrée', ar: 'القائمة المحفوظة', pt: 'Lista salva', ha: 'Jerin da aka adana' },
  'schools.list': { en: 'List your school', sw: 'Sajili shule yako', fr: 'Inscrire votre école', ar: 'أضف مدرستك', pt: 'Cadastre sua escola', ha: 'Jera makarantarka' },
  'schools.forSchools': { en: 'For Schools', sw: 'Kwa Shule', fr: 'Pour les écoles', ar: 'للمدارس', pt: 'Para escolas', ha: 'Ga makarantu' },
  'schools.papers': { en: 'Past Papers & Answers', sw: 'Mitihani na Majibu', fr: 'Sujets et corrigés', ar: 'الامتحانات والإجابات', pt: 'Provas e respostas', ha: 'Jarrabawa da amsoshi' },
  'schools.notes': { en: 'Notes & Books', sw: 'Notisi na Vitabu', fr: 'Notes et livres', ar: 'الملاحظات والكتب', pt: 'Notas e livros', ha: 'Bayanai da littattafai' },
  'schools.analysis': { en: 'Book Analyses', sw: 'Uchambuzi wa Vitabu', fr: 'Analyses de livres', ar: 'تحليل الكتب', pt: 'Análises de livros', ha: 'Nazarin littattafai' },
  'schools.tools': { en: 'Free PDF Tools', sw: 'Zana za PDF', fr: 'Outils PDF gratuits', ar: 'أدوات PDF مجانية', pt: 'Ferramentas PDF grátis', ha: 'Kayan PDF kyauta' },
  'jobs.title': { en: 'Daily jobs', sw: 'Kazi za kila siku', fr: 'Emplois du jour', ar: 'وظائف اليوم', pt: 'Vagas diárias', ha: 'Ayyukan yau da kullum' },
  'jobs.sub': { en: 'Fresh listings from public job APIs. Always apply on the original source page.', sw: 'Kazi mpya kutoka kwa APIs za umma. Omba kwenye chanzo halisi.', fr: 'Offres fraîches d’APIs publiques. Postulez sur la source.', ar: 'وظائف جديدة من واجهات عامة. تقدم عبر المصدر.', pt: 'Vagas de APIs públicas. Candidate-se na fonte.', ha: "Sabbin ayyuka daga APIs na jama'a. Nemi a tushen." },
  'jobs.search': { en: 'Job title or company', sw: 'Kazi au kampuni', fr: 'Poste ou entreprise', ar: 'المسمى أو الشركة', pt: 'Vaga ou empresa', ha: 'Aiki ko kamfani' },
  'jobs.country': { en: 'All countries', sw: 'Nchi zote', fr: 'Tous les pays', ar: 'كل الدول', pt: 'Todos os países', ha: 'Dukkan kasashe' },
  'jobs.apply': { en: 'Apply on original posting →', sw: 'Omba kwenye chanzo →', fr: 'Postuler sur la source →', ar: 'تقدم عبر المصدر ←', pt: 'Candidate-se na fonte →', ha: 'Nemi a tushen →' },
  'jobs.source': { en: 'Source', sw: 'Chanzo', fr: 'Source', ar: 'المصدر', pt: 'Fonte', ha: 'Tushe' },
  'country.title': { en: 'Schools by country', sw: 'Shule kwa nchi', fr: 'Écoles par pays', ar: 'المدارس حسب الدولة', pt: 'Escolas por país', ha: 'Makarantu ta ƙasa' },
  'country.sub': { en: 'Browse verified school directories from public sources.', sw: 'Vinjari orodha za shule zilizothibitishwa kutoka vyanzo vya umma.', fr: 'Parcourez les annuaires vérifiés.', ar: 'تصفح أدلة المدارس الموثقة.', pt: 'Navegue pelos diretórios verificados.', ha: 'Bincika jerin makarantun da aka tabbatar.' },
};

export function langFromCookie(value?: string | null): Lang {
  return (LANGS as readonly string[]).includes(value || '') ? (value as Lang) : 'en';
}

/** Browser-side dictionary getter (facts are never passed through this). */
export function tr(lang: Lang, key: string): string {
  return DICT[key]?.[lang] ?? DICT[key]?.en ?? key;
}
