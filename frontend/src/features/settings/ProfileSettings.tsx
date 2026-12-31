import {changeNickname, type SettingsProfile} from "@/services/settingsApi";
import {FiCamera, FiUser} from "react-icons/fi";
import {useState} from "react";

interface ProfileSettingsProps {
    user?: SettingsProfile["user"]
    onNicknameChange: (nickname: string) => void
}

export default function ProfileSettings({user, onNicknameChange}: ProfileSettingsProps) {

    const [nickname, setNickname] = useState<string | null>(null)
    const [isSaving, setIsSaving] = useState(false)
    const [message, setMessage] = useState("")

    async function handleChangeNickname() {
        const token = localStorage.getItem("access_token")
        const newNickname = nickname?.trim()

        if (!token || !newNickname || newNickname === user?.nick_name || isSaving)
            return

        setIsSaving(true)
        setMessage("")

        try {
            await changeNickname(token, newNickname)
            onNicknameChange(newNickname)
            setNickname(newNickname)
            setMessage("Nickname updated!")
        } catch (error) {
            setMessage(error instanceof Error ? error.message : "Unable to update nickname.")
        } finally {
            setIsSaving(false)
        }
    }

    return (
        <section className="min-w-0 rounded-2xl border border-border bg-panel p-4 md:p-6">
            <h2 className="flex items-center gap-2 text-xl font-bold text-foreground">
                <FiUser className="text-accent" /> Profile
            </h2>

            <div className="my-6 flex items-center gap-4">
                <img src={user?.image_profile_url || "/avatar-default.png"} alt="Profile picture"
                     className="size-20 shrink-0 rounded-full border-2 border-accent object-cover md:size-24" />
                <div>
                    <p className="mb-2 font-semibold text-foreground">Profile picture</p>
                    <button type="button" disabled className="flex items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-sm font-bold text-accent disabled:cursor-not-allowed">
                        <FiCamera /> Change photo
                    </button>
                </div>
            </div>

            <div className="flex flex-col gap-2 border-t border-border pt-4">
                <label htmlFor="nickname" className="text-sm font-bold text-muted">Nickname</label>
                <input id="nickname" name="new_nickname" type="text" autoComplete="nickname" disabled={isSaving}
                       value={nickname ?? user?.nick_name ?? ""}
                       onChange={(event) => setNickname(event.target.value)} placeholder="New nickname" className="min-w-0 rounded-xl border border-input-border bg-surface px-3 py-2.5 text-foreground placeholder:text-muted" />
                <button type="button" onClick={handleChangeNickname}
                        disabled={isSaving || !nickname?.trim() || nickname.trim() === user?.nick_name} className="button-primary mt-2 rounded-xl px-4 py-2.5 font-bold disabled:cursor-not-allowed sm:self-start">
                    Save nickname
                </button>
                {message && <p role="status" className="text-sm text-accent">{message}</p>}
            </div>
        </section>
    )
}
