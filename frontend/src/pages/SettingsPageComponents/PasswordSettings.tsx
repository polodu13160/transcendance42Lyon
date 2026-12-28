import {FiKey} from "react-icons/fi";

export default function PasswordSettings() {

    const inputClass = "w-full min-w-0 rounded-xl border border-input-border bg-surface px-3 py-2.5 text-foreground"

    return (
        <section className="rounded-2xl border border-border bg-panel p-4 md:p-6">
            <h2 className="flex items-center gap-2 text-xl font-bold text-foreground">
                <FiKey className="text-accent" /> Change password
            </h2>
            <fieldset disabled className="mt-5 grid min-w-0 gap-4 md:grid-cols-3">
                <label className="flex min-w-0 flex-col gap-2 text-sm font-semibold text-muted">
                    Current password
                    <input type="password" autoComplete="current-password" name="lastpass" className={inputClass} />
                </label>
                <label className="flex min-w-0 flex-col gap-2 text-sm font-semibold text-muted">
                    New password
                    <input type="password" autoComplete="new-password" name="new_pass_1" className={inputClass} />
                </label>
                <label className="flex min-w-0 flex-col gap-2 text-sm font-semibold text-muted">
                    Confirm new password
                    <input type="password" autoComplete="new-password" name="new_pass_2" className={inputClass} />
                </label>
            </fieldset>
            <button type="button" disabled className="button-primary mt-5 w-full rounded-xl px-4 py-2.5 font-bold disabled:cursor-not-allowed sm:w-auto">
                Update password
            </button>
        </section>
    )
}
