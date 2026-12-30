import {FiKey} from "react-icons/fi";
import {useState} from "react";
import {changePassword} from "@/services/settingsApi.ts";

export default function PasswordSettings({onPasswordChanged}: {onPasswordChanged: () => void}) {

    const inputClass = "w-full min-w-0 rounded-xl border border-input-border bg-surface px-3 py-2.5 text-foreground"
    const [message, setMessage] = useState("")
    const [lastpassword, setLastpassword] = useState("")
    const [newPassword, setNewPassword] = useState("")
    const [newConfirmPassword, setNewConfirmPassword] = useState("")
    const [isSaving, setIsSaving] = useState(false)


    async function handleChangePassword() {

        const token = localStorage.getItem("access_token")

        if (isSaving || !token || !lastpassword || !newPassword || !newConfirmPassword) {
            return
        }
        if (newPassword !== newConfirmPassword) {
            setMessage("Passwords do not match")
            return
        }

        if (newPassword === lastpassword) {
            setMessage("Choose a password different from your current one.")
            return
        }

        setIsSaving(true)
        setMessage("")

        try {
            await changePassword(token, lastpassword, newPassword, newConfirmPassword)
            if (localStorage.getItem("access_token") === token)
                onPasswordChanged()
        } catch (error) {
            setMessage(error instanceof Error ? error.message : "Unable to update password.")
        } finally {
            setIsSaving(false)
        }
    }

    return (
        <section className="rounded-2xl border border-border bg-panel p-4 md:p-6">
            <h2 className="flex items-center gap-2 text-xl font-bold text-foreground">
                <FiKey className="text-accent" /> Change password
            </h2>
            <fieldset disabled={isSaving} className="mt-5 grid min-w-0 gap-4 md:grid-cols-3">
                <label className="flex min-w-0 flex-col gap-2 text-sm font-semibold text-muted">
                    Current password
                    <input value={lastpassword}
                           onChange={(event) => setLastpassword(event.target.value)} type="password" autoComplete="current-password" name="lastpass" className={inputClass} />
                </label>
                <label className="flex min-w-0 flex-col gap-2 text-sm font-semibold text-muted">
                    New password
                    <input value={newPassword}
                           onChange={(event) => setNewPassword(event.target.value)} type="password" autoComplete="new-password" name="new_pass_1" className={inputClass} />
                </label>
                <label className="flex min-w-0 flex-col gap-2 text-sm font-semibold text-muted">
                    Confirm new password
                    <input value={newConfirmPassword}
                           onChange={(event) => setNewConfirmPassword(event.target.value)} type="password" autoComplete="new-password" name="new_pass_2" className={inputClass} />
                </label>
            </fieldset>
            <button type="button" onClick={handleChangePassword}
                    disabled={isSaving || !lastpassword || !newPassword || !newConfirmPassword} className="button-primary mt-5 w-full rounded-xl px-4 py-2.5 font-bold disabled:cursor-not-allowed sm:w-auto">
                Update password
            </button>
            {message && <p role="status" className="mt-2 text-sm text-accent">{message}</p>}
        </section>
    )
}
