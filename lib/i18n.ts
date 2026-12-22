export const locales = ["en", "ar"] as const;
export type Locale = (typeof locales)[number];
export function isLocale(value: string): value is Locale { return locales.some(locale => locale === value); }
export const messages = {
  "en": {
    "nav": [
      "Home",
      "Projects",
      "Services",
      "Experience",
      "About",
      "Contact"
    ],
    "skip": "Skip to content",
    "theme": "Change color theme",
    "menu": "Navigation"
  },
  "ar": {
    "nav": [
      "الرئيسية",
      "مشاريعي",
      "الخدمات",
      "الخبرات",
      "نبذة",
      "تواصل"
    ],
    "skip": "انتقل إلى المحتوى",
    "theme": "تغيير المظهر",
    "menu": "التنقل"
  }
} as const;
export const sectionIds = ["home", "projects", "services", "experience", "about", "contact"] as const;
