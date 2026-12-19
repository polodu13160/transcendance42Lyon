import { createRoot } from "react-dom/client";
import { I18nextProvider } from "react-i18next";
import "../styles/global.css";
import LanguagePreview from "./LanguagePreview";
import { initializePreviewLanguage, previewI18n } from "./translations";

await initializePreviewLanguage();
const root = document.getElementById("root");

if (root) {
    createRoot(root).render(
        <I18nextProvider i18n={previewI18n}>
            <LanguagePreview />
        </I18nextProvider>,
    );
}
