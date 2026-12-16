import { createInstance } from "i18next";

import { I18nNamespaces } from "@/lib/constants/i18n.constants";

import snippets from "../../../public/locales/en/snippets.json";

const snippetsTranslations = createInstance();

void snippetsTranslations.init({
	fallbackLng: "en",
	initAsync: false,
	interpolation: { escapeValue: false },
	lng: "en",
	resources: { en: { [I18nNamespaces.Snippets]: snippets } },
});

export default snippetsTranslations;
