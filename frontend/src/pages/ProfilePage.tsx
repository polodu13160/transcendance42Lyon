import {useEffect, useState} from "react";
import {getProfile, searchPlayers, ProfileNotFoundError, ProfileUnavailableError, type Profile, type PublicPlayer} from "@/services/profileApi";
import ProfileSummary from "@/pages/ProfilePageComponents/ProfileSummary.tsx";
import FavoritesCarousel from "@/pages/ProfilePageComponents/FavoritesCarousel.tsx";
import {useParams} from "react-router"

import CryptoChart from "./ProfilePageComponents/CryptoChart";

import ProfileStats from "@/pages/ProfilePageComponents/ProfileStats.tsx";
import PlayerSearch from "@/pages/ProfilePageComponents/PlayerSearch.tsx";

interface ProfilePageProps {
    username?: string
    address?: string | null
}

export default function ProfilePage({username: connectedUsername, address}: ProfilePageProps) {

    const {username} = useParams()
    const playerName = username ?? connectedUsername
    return (
        <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 pb-[calc(env(safe-area-inset-bottom)+6rem)] md:p-8">
            <PlayerSearch />
            <PlayerProfile key={playerName} username={playerName} address={username ? null : address} />
        </main>
    )
}

function PlayerProfile({username: playerName, address}: ProfilePageProps) {

    const [profile, setProfile] = useState<Profile | null>(null)
    const [publicPlayer, setPublicPlayer] = useState<PublicPlayer | null>(null)
    const [error, setError] = useState<Error | null>(null)
    const [retry, setRetry] = useState(0)
    const token = localStorage.getItem("access_token")
    const walletAddress = profile?.user.address_wallet || publicPlayer?.address_wallet || address

    useEffect(() => {
        if (!token || !playerName)
            return

        let ignore = false

        getProfile(token, playerName)
            .catch(async (reason) => {
                if (ignore || address !== null || !(reason instanceof ProfileUnavailableError))
                    throw reason

                const players = await searchPlayers(token, playerName)
                const player = players.find((player) => player.nick_name === playerName)
                if (!player)
                    throw reason

                if (!ignore)
                    setPublicPlayer(player)
            })
            .then((data) => {
                if (!ignore && data)
                    setProfile(data)
            })
            .catch((reason) => {
                if (!ignore)
                    setError(reason instanceof Error ? reason : new Error("Unable to load profile."))
            })

        return () => { ignore = true }
    }, [token, playerName, retry, address])

    if (error)
        return (
            <p role="alert" className="rounded-2xl border border-border bg-panel p-4 text-foreground">
                {error instanceof ProfileNotFoundError ? "Player not found." : (
                    <>
                        Unable to load this profile.
                        <button type="button" className="ml-3 cursor-pointer font-bold text-accent" onClick={() => {
                            setError(null)
                            setRetry((count) => count + 1)
                        }}>
                            Retry
                        </button>
                    </>
                )}
            </p>
        )

    const loading = Boolean(token && playerName && !profile && !publicPlayer)

    return (
        <>
            <ProfileSummary username={profile?.user.nick_name || playerName} address={walletAddress} image={publicPlayer?.image_profile_url || profile?.user.image_profile_url} />
            <ProfileStats key={walletAddress} address={walletAddress}/>
            <div className="grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-2">
                {playerName && <FavoritesCarousel favorites={profile?.favorites_cards ?? []} loading={loading} error={Boolean(publicPlayer)} />}
                {walletAddress ? (
                    <CryptoChart key={walletAddress} address={walletAddress} />
                ) : (
                    <p role="status" className="rounded-2xl border border-border bg-panel p-4 text-muted">
                        {loading ? "Loading wallet…" : "No wallet connected."}
                    </p>
                )}
            </div>
        </>
    )
}
