import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import en from "./locales/en.json";
import my from "./locales/my.json";

const getInitialLanguage = () => {
  if (typeof window === "undefined") return "my";
  const savedLanguage = window.localStorage.getItem("language");
  return savedLanguage === "en" || savedLanguage === "my" ? savedLanguage : "my";
};

i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    my: { translation: my },
  },
  lng: getInitialLanguage(),
  fallbackLng: "en",
  interpolation: { escapeValue: false },
  returnNull: false,
});

if (typeof document !== "undefined") {
  document.documentElement.lang = i18n.language === "my" ? "my" : "en";
}

i18n.on("languageChanged", (language) => {
  if (typeof window !== "undefined") window.localStorage.setItem("language", language);
  if (typeof document !== "undefined") {
    document.documentElement.lang = language === "my" ? "my" : "en";
  }
});

export default i18n;
