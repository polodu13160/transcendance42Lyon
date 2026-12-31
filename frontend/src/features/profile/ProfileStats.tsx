import {useEffect, useState} from "react";
import {getProfilLeaderboard} from "@/services/profileApi.ts";
import type {ProfileRank} from "@/types/profile.ts";

interface StatsProps {
    address: string | undefined | null
}



export default function ProfileStats({address}: StatsProps) {

    const [stats, setStats] = useState<ProfileRank | null>(null)

    const [error, setError] = useState(false)
    const [retry, setRetry] = useState(0)

    useEffect(() => {
        if (!address)
            return

        let ignore = false

        async function loadStats(wallet: string) {
            try {
                const data = await getProfilLeaderboard(wallet)
                if (!ignore)
                    setStats(data)
            } catch {
                if (!ignore)
                    setError(true)
            }
        }

        void loadStats(address)
        return () => { ignore = true; }
    }, [address, retry])

    if (error)
        return (
            <p role="alert" className="rounded-2xl border border-border bg-panel p-4 text-foreground">
                Unable to load player rankings.
                <button type="button" className="ml-3 cursor-pointer font-bold text-accent" onClick={() => {
                    setError(false)
                    setRetry((count) => count + 1)
                }}>
                    Retry
                </button>
            </p>
        )

    function formatRank(rank?: number) {
        if (rank === undefined)
            return "—"
        return rank === 0 ? "Unranked" : "#" + rank
    }

    return (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 md:gap-4 w-full">
            <div className="w-full rounded-2xl border border-border bg-panel p-4 md:p-6">
                <h2 className="text-foreground text-xl md:text-2xl font-bold">{formatRank(stats?.buy_rank)}</h2>
                <p className="text-muted text-base">Month Buyer</p>
            </div>
            <div className="w-full rounded-2xl border border-border bg-panel p-4 md:p-6 ">
                <h2 className="text-foreground text-xl md:text-2xl font-bold">{formatRank(stats?.sell_rank)}</h2>
                <p className="text-muted text-base">Month Seller</p>
            </div>
            <div className="w-full rounded-2xl border border-border bg-panel p-4 md:p-6 ">
                <h2 className="text-foreground text-xl md:text-2xl font-bold">{formatRank(stats?.buy_rank_oot)}</h2>
                <p className="text-muted text-base">All-time Buyer</p>
            </div>
            <div className="w-full rounded-2xl border border-border bg-panel p-4 md:p-6 ">
                <h2 className="text-foreground text-xl md:text-2xl font-bold">{formatRank(stats?.sell_rank_oot)}</h2>
                <p className="text-muted text-base">All-time Seller</p>
            </div>
        </div>
    )
}