import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import ru from './locales/ru';
import en from './locales/en';
import ky from './locales/ky';

export const LANGS = [
  { code: 'ky', label: 'KG' },
  { code: 'ru', label: 'RU' },
  { code: 'en', label: 'EN' },
] as const;

const LANG_KEY = 'cinekg:lang';

i18n.use(initReactI18next).init({
  resources: { ru: { translation: ru }, en: { translation: en }, ky: { translation: ky } },
  lng: localStorage.getItem(LANG_KEY) ?? 'ru',
  fallbackLng: 'ru',
  interpolation: { escapeValue: false },
});

i18n.on('languageChanged', (lng) => {
  localStorage.setItem(LANG_KEY, lng);
  document.documentElement.lang = lng;
});
document.documentElement.lang = i18n.language;

export default i18n;
