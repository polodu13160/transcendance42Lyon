import {useEffect, useState} from "react";
import {getSettingsProfile, type SettingsProfile} from "@/services/settingsApi";
import PersonalInfo from "./SettingsPageComponents/PersonalInfo";
import ProfileSettings from "./SettingsPageComponents/ProfileSettings";
import PasswordSettings from "./SettingsPageComponents/PasswordSettings";
import PrivacySettings from "./SettingsPageComponents/PrivacySettings";

interface SettingsPageProps {
    username?: string
    onAccountDeleted: () => void
    onPasswordChanged: () => void
    onNicknameChange: (nickname: string) => void
}

export default function SettingsPage({username, onNicknameChange, onPasswordChanged, onAccountDeleted}: SettingsPageProps) {

    const [profile, setProfile] = useState<SettingsProfile | null>(null)
    const [error, setError] = useState(false)
    const token = localStorage.getItem("access_token")

    useEffect(() => {
        if (!token || !username)
            return

        const controller = new AbortController()

        getSettingsProfile(token, username, controller.signal)
            .then((data) => {
                if (!controller.signal.aborted)
                    setProfile(data)
            })
            .catch(() => {
                if (!controller.signal.aborted)
                    setError(true)
            })

        return () => controller.abort()
    }, [token, username])


    return (
        <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 pb-[calc(env(safe-area-inset-bottom)+6rem)] md:p-8">
            <header className="mt-4">
                <h1 className="text-4xl font-bold text-foreground">Settings</h1>
                <p className="mt-2 text-muted">Manage your profile, security and personal data.</p>
            </header>

            {error && <p role="alert" className="text-muted">Unable to load your profile.</p>}
            <div className="grid min-w-0 gap-6 lg:grid-cols-2">
                <ProfileSettings user={profile?.user} onNicknameChange={onNicknameChange} />
                <PersonalInfo user={profile?.user} />
            </div>

            <PasswordSettings onPasswordChanged={onPasswordChanged} />
            <PrivacySettings onAccountDeleted={onAccountDeleted} />
        </main>
    )
}
