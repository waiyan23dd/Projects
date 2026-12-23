import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import en from "./localization/en.json";
import my from "./localization/my.json";

const resources = {
  en: { translation: en },
  my: { translation: my }
};

i18n.use(initReactI18next).init({
  resources,
  lng: localStorage.getItem("gateLanguage") || "en",
  fallbackLng: "en",
  interpolation: { escapeValue: false }
});

export default i18n;
