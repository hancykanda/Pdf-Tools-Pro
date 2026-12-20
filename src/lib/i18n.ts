/** Lightweight UI language support. Only interface chrome is translated — facts never. */
export const LANGS = ['en', 'sw', 'fr', 'ar', 'pt'] as const;
export type Lang = (typeof LANGS)[number];
export const LANG_LABELS: Record<Lang, string> = {
  en: 'English', sw: 'Kiswahili', fr: 'Français', ar: 'العربية', pt: 'Português',
};

const DICT: Record<string, Record<Lang, string>> = {
  'nav.tools': { en: 'PDF Tools', sw: 'Zana za PDF', fr: 'Outils PDF', ar: 'أدوات PDF', pt: 'Ferramentas PDF' },
  'nav.papers': { en: 'Past Papers', sw: 'Mitihani ya Zamani', fr: 'Sujets d’examen', ar: 'امتحانات سابقة', pt: 'Provas antigas' },
  'nav.notes': { en: 'Notes', sw: 'Vidokezo', fr: 'Notes', ar: 'ملاحظات', pt: 'Notas' },
  'nav.books': { en: 'Books', sw: 'Vitabu', fr: 'Livres', ar: 'كتب', pt: 'Livros' },
  'nav.analysis': { en: 'Book Analysis', sw: 'Uchambuzi wa Vitabu', fr: 'Analyse de livres', ar: 'تحليل الكتب', pt: 'Análise de livros' },
  'nav.schools': { en: 'Schools', sw: 'Shule', fr: 'Écoles', ar: 'مدارس', pt: 'Escolas' },
  'nav.contact': { en: 'Contact', sw: 'Mawasiliano', fr: 'Contact', ar: 'اتصل بنا', pt: 'Contato' },
  'nav.search': { en: 'Search', sw: 'Tafuta', fr: 'Rechercher', ar: 'بحث', pt: 'Pesquisar' },
  'auth.login': { en: 'Log in', sw: 'Ingia', fr: 'Connexion', ar: 'تسجيل الدخول', pt: 'Entrar' },
  'auth.signup': { en: 'Sign up free', sw: 'Jisajili bure', fr: 'Inscription gratuite', ar: 'إنشاء حساب', pt: 'Cadastre-se' },
  'auth.dashboard': { en: 'Dashboard', sw: 'Dashibodi', fr: 'Tableau de bord', ar: 'لوحة التحكم', pt: 'Painel' },
};

export function langFromCookie(value?: string | null): Lang {
  return (LANGS as readonly string[]).includes(value || '') ? (value as Lang) : 'en';
}

/** Browser-side dictionary getter (facts are never passed through this). */
export function tr(lang: Lang, key: string): string {
  return DICT[key]?.[lang] ?? DICT[key]?.en ?? key;
}
