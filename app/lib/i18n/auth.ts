import { createInstance } from "i18next";

import { I18nNamespaces } from "@/lib/constants/i18n.constants";

import auth from "../../../public/locales/en/auth.json";

const authTranslations = createInstance();

void authTranslations.init({
	fallbackLng: "en",
	initAsync: false,
	interpolation: { escapeValue: false },
	lng: "en",
	resources: { en: { [I18nNamespaces.Auth]: auth } },
});

export default authTranslations;
