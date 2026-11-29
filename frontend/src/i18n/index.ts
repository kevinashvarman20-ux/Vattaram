import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import enAdmin from "./locales/en/admin.json";
import enCommon from "./locales/en/common.json";
import enExpert from "./locales/en/expert.json";
import enFarmer from "./locales/en/farmer.json";
import enPublic from "./locales/en/public.json";

import taAdmin from "./locales/ta/admin.json";
import taCommon from "./locales/ta/common.json";
import taExpert from "./locales/ta/expert.json";
import taFarmer from "./locales/ta/farmer.json";
import taPublic from "./locales/ta/public.json";

const resources = {
  en: {
    common: enCommon,
    public: enPublic,
    farmer: enFarmer,
    admin: enAdmin,
    expert: enExpert,
  },
  ta: {
    common: taCommon,
    public: taPublic,
    farmer: taFarmer,
    admin: taAdmin,
    expert: taExpert,
  },
} as const;

void i18n.use(initReactI18next).init({
  resources,
  lng: "en",
  fallbackLng: "en",
  defaultNS: "common",
  ns: ["common", "public", "farmer", "admin", "expert"],
  interpolation: {
    escapeValue: false,
  },
});

export default i18n;
