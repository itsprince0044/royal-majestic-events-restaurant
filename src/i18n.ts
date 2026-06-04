import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

const resources = {
  en: {
    translation: {
      welcome: "Where Dining Meets Celebration",
      explore_menu: "Explore Menu",
      book_table: "Book a Table"
    }
  },
  ne: {
    translation: {
      welcome: "जहाँ भोजन उत्सव बन्छ",
      explore_menu: "मेनु हेर्नुहोस्",
      book_table: "टेबल बुक गर्नुहोस्"
    }
  }
};

i18n
  .use(initReactI18next)
  .init({
    resources,
    lng: "en",
    fallbackLng: "en",
    interpolation: {
      escapeValue: false
    }
  });

export default i18n;
