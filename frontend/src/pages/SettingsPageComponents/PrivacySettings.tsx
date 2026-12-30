import {FiDownload, FiShield, FiTrash2} from "react-icons/fi";
import {useState} from "react";
import {deleteAccount, requestDataExport} from "@/services/settingsApi.ts";

export default function PrivacySettings({onAccountDeleted}: {onAccountDeleted: () => void}) {

    const [isExporting, setIsExporting] = useState(false)
    const [message, setMessage] = useState("")

    const [confirmDelete, setConfirmDelete] = useState(false)
    const [isDeleting, setIsDeleting] = useState(false)
    const [deleteError, setDeleteError] = useState("")

    async function handleDeleteAccount() {
        const token = localStorage.getItem("access_token")
        if (!token || !confirmDelete || isDeleting)
            return

        setIsDeleting(true)
        setDeleteError("")

        try {
            await deleteAccount(token)
            if (localStorage.getItem("access_token") === token)
                onAccountDeleted()
        } catch {
            setDeleteError("Unable to confirm account deletion. Please check your account before trying again.")
        } finally {
            setIsDeleting(false)
            setConfirmDelete(false)
        }
    }

    async function handleExport() {
        const token = localStorage.getItem("access_token")
        if (!token || isExporting)
            return

        setIsExporting(true)
        setMessage("")

        try {
            await requestDataExport(token)
            setMessage("Export requested. Check your email.")
        } catch {
            setMessage("Unable to request your data. Please try again later.")
        } finally {
            setIsExporting(false)
        }
    }

    return (
        <section className="rounded-2xl border border-border bg-panel p-4 md:p-6">
            <h2 className="flex items-center gap-2 text-xl font-bold text-foreground">
                <FiShield className="text-accent" /> Data and privacy
            </h2>

            <div className="flex flex-col gap-4 border-b border-border py-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h3 className="font-bold text-foreground">Export my data</h3>
                    <p className="mt-1 text-sm text-muted">Receive a PDF of your personal information by email.</p>
                    {message && <p role="status" className="mt-2 text-sm text-accent">{message}</p>}
                </div>

                <button type="button" onClick={handleExport} disabled={isExporting || isDeleting} className="flex shrink-0 items-center justify-center gap-2 rounded-xl border border-accent bg-surface px-4 py-2.5 font-bold text-accent disabled:cursor-not-allowed">
                    <FiDownload />
                    {isExporting ? "Requesting…" : "Request export"}
                </button>
            </div>

            <div className="flex flex-col gap-4 pt-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h3 className="font-bold text-foreground">Delete my account</h3>
                    <p className="mt-1 text-sm text-muted">This permanently deletes your account and personal data and ends all sessions.</p>
                </div>
                <button type="button" disabled={isDeleting || isExporting} aria-expanded={confirmDelete}
                        onClick={() => {
                            setDeleteError("")
                            setConfirmDelete(!confirmDelete)
                        }}
                        className="flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl border border-red-400/60 bg-red-500/10 px-4 py-2.5 font-bold text-red-300 disabled:cursor-not-allowed disabled:opacity-50">
                    <FiTrash2 /> Delete account
                </button>
            </div>

            {deleteError && <p role="alert" className="mt-4 text-sm text-red-300">{deleteError}</p>}
            {confirmDelete && (
                <div className="mt-4 rounded-xl border border-red-400/60 bg-surface p-4">
                    <p className="font-bold text-foreground">Permanently delete your account?</p>
                    <p className="mt-1 text-sm text-muted">This cannot be undone.</p>
                    <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:justify-end">
                        <button type="button" disabled={isDeleting} onClick={() => setConfirmDelete(false)}
                                className="cursor-pointer rounded-xl border border-border px-4 py-2.5 font-bold text-foreground disabled:opacity-50">
                            Cancel
                        </button>
                        <button type="button" disabled={isDeleting || isExporting} onClick={handleDeleteAccount}
                                className="cursor-pointer rounded-xl bg-red-700 px-4 py-2.5 font-bold text-white enabled:hover:bg-red-600 disabled:cursor-wait disabled:opacity-50">
                            {isDeleting ? "Deleting…" : "Yes, delete my account"}
                        </button>
                    </div>
                </div>
            )}
        </section>
    )
}
