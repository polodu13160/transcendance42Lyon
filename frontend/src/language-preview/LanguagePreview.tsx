import { useState } from "react";
import { useTranslation } from "react-i18next";
import logo from "../assets/logo/logo_dark.svg";
import booster from "../assets/Booster.svg";

export default function LanguagePreview() {
    const { t, i18n } = useTranslation();
    const [opened, setOpened] = useState(false);

    return (
        <main className="app-shell min-h-dvh px-4 py-8 md:px-8">
            <div className="mx-auto max-w-4xl space-y-6">
                <header className="flex flex-wrap items-center justify-between gap-4">
                    <img src={logo} alt="MyGatchaGames" className="w-44" />
                    <a href="/" className="text-sm text-accent-soft underline">{t("back")}</a>
                </header>

                <section className="rounded-2xl border border-border bg-surface p-5">
                    <p className="text-sm text-muted">{t("preview")}</p>
                    <h1 className="mb-4 text-2xl font-bold">{t("settings")}</h1>
                    <label className="flex flex-wrap items-center gap-3">
                        {t("language")}
                        <select
                            className="rounded-lg border border-input-border bg-panel px-3 py-2"
                            value={i18n.resolvedLanguage}
                            onChange={(event) => void i18n.changeLanguage(event.target.value)}
                        >
                            <option value="en" lang="en">English</option>
                            <option value="es" lang="es">Español</option>
                        </select>
                    </label>
                </section>

                <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
                    <aside className="rounded-2xl border border-border bg-surface p-5">
                        <ul className="flex flex-wrap gap-2 sm:flex-col">
                            <li className="rounded-lg bg-accent-surface px-3 py-2 text-action">{t("openPack")}</li>
                            <li className="px-3 py-2 text-muted">{t("navigation")}</li>
                            <li className="px-3 py-2 text-muted">{t("browse")}</li>
                        </ul>
                    </aside>
                    <section className="rounded-2xl border border-border bg-surface p-5">
                        <h2 className="text-xl font-bold">{t("collection")}</h2>
                        <input
                            type="search"
                            aria-label={t("search")}
                            placeholder={t("search")}
                            className="mt-3 w-full rounded-lg border border-input-border bg-panel px-3 py-2 placeholder:text-muted"
                        />
                        <div className="mt-6 flex flex-col items-center gap-4">
                            <img src={booster} alt="" className="h-48 w-auto" />
                            <button
                                type="button"
                                onClick={() => setOpened(!opened)}
                                className="button-primary rounded-lg px-4 py-2 font-bold"
                            >
                                {t(opened ? "boosterOpened" : "openBooster")}
                            </button>
                        </div>
                    </section>
                </div>
            </div>
        </main>
    );
}
