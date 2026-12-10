import { createInstance } from "i18next";

import { I18nNamespaces } from "@/lib/constants/i18n.constants";

import notes from "../../../public/locales/en/notes.json";

const notesTranslations = createInstance();

void notesTranslations.init({
	fallbackLng: "en",
	initAsync: false,
	interpolation: { escapeValue: false },
	lng: "en",
	resources: { en: { [I18nNamespaces.Notes]: notes } },
});

export default notesTranslations;
