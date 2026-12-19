import { createInstance } from "i18next";

const en = {
    settings: "Settings",
    language: "Language",
    preview: "Language preview",
    back: "Back to the site",
    navigation: "Collection",
    openPack: "Open Pack",
    browse: "Browse All",
    collection: "My collection",
    search: "Search for cards in my collection…",
    openBooster: "Open Booster",
    boosterOpened: "Booster opened",
};

const es: Record<keyof typeof en, string> = {
    settings: "Configuración",
    language: "Idioma",
    preview: "Vista previa del idioma",
    back: "Volver al sitio",
    navigation: "Colección",
    openPack: "Abrir sobre",
    browse: "Ver todas las cartas",
    collection: "Mi colección",
    search: "Buscar cartas en mi colección…",
    openBooster: "Abrir sobre",
    boosterOpened: "Sobre abierto",
};

const languageKey = "mygatchagames.language-preview";
const savedLanguage = localStorage.getItem(languageKey);
export const previewI18n = createInstance();

export async function initializePreviewLanguage() {
    await previewI18n.init({
        resources: { en: { translation: en }, es: { translation: es } },
        lng: savedLanguage === "es" ? "es" : "en",
        fallbackLng: "en",
        supportedLngs: ["en", "es"],
        interpolation: { escapeValue: false },
    });

    document.documentElement.lang = previewI18n.language;
    previewI18n.on("languageChanged", (language) => {
        document.documentElement.lang = language;
        localStorage.setItem(languageKey, language);
    });
}
