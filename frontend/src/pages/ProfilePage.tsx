import {useEffect, useState} from "react";
import {getProfile, type Profile} from "@/services/profileApi";
import ProfileSummary from "@/pages/ProfilePageComponents/ProfileSummary.tsx";
import FavoritesCarousel from "@/pages/ProfilePageComponents/FavoritesCarousel.tsx";

import CryptoChart from "./ProfilePageComponents/CryptoChart";

import ProfileStats from "@/pages/ProfilePageComponents/ProfileStats.tsx";

interface ProfilePageProps {
    username?: string
    address?: string | null
}

export default function ProfilePage({username, address}: ProfilePageProps) {

    const [profile, setProfile] = useState<Profile | null>(null)
    const [error, setError] = useState(false)
    const token = localStorage.getItem("access_token")
    const walletAddress = profile?.user.address_wallet || address

    useEffect(() => {
        if (!token || !username)
            return

        const controller = new AbortController()

        getProfile(token, username, controller.signal)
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

    const loading = Boolean(token && username && !profile && !error)

    return (
        <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 pb-[calc(env(safe-area-inset-bottom)+6rem)] md:p-8">
            <ProfileSummary username={profile?.user.nick_name || username} address={walletAddress} />
            <ProfileStats address={walletAddress}/>
            <div className="grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-2">
                {username && <FavoritesCarousel favorites={profile?.favorites_cards ?? []} loading={loading} error={error} />}
                {walletAddress ? (
                    <CryptoChart key={walletAddress} address={walletAddress} />
                ) : (
                    <p role="status" className="rounded-2xl border border-border bg-panel p-4 text-muted">
                        {loading ? "Loading wallet…" : error ? "Unable to load wallet." : "No wallet connected."}
                    </p>
                )}
            </div>
        </main>
    )
}
