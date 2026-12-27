import {useEffect, useState} from "react";
import {getProfilLeaderboard} from "@/services/profileApi.ts";
import type {ProfileRank} from "@/types/profil.ts";

interface StatsProps {
    address: string | undefined | null
}



export default function ProfileStats({address}: StatsProps) {

    const [stats, setStats] = useState<ProfileRank | null>(null)

    useEffect(() => {
        if (!address)
            return

        async function loadStats(wallet: string) {
            try {
                const data = await getProfilLeaderboard(wallet)
                setStats(data)
            } catch {
                console.log("Error loading profile stats")
            }
        }

        void loadStats(address)
    }, [address])

    return (
        <div className="grid grid-cols-4 gap-2 md:gap-4 w-full">
            <div className="w-full rounded-2xl border border-border bg-panel p-4 md:p-6">
                <h2 className="text-foreground text-4xl font-bold">#{stats?.buy_rank}</h2>
                <p className="text-muted text-base">Month Buyer</p>
            </div>
            <div className="w-full rounded-2xl border border-border bg-panel p-4 md:p-6 ">
                <h2 className="text-foreground text-4xl font-bold">#{stats?.sell_rank}</h2>
                <p className="text-muted text-base">Month Seller</p>
            </div>
            <div className="w-full rounded-2xl border border-border bg-panel p-4 md:p-6 ">
                <h2 className="text-foreground text-4xl font-bold">#{stats?.buy_rank_oot}</h2>
                <p className="text-muted text-base">All-time Buyer</p>
            </div>
            <div className="w-full rounded-2xl border border-border bg-panel p-4 md:p-6 ">
                <h2 className="text-foreground text-4xl font-bold">#{stats?.sell_rank_oot}</h2>
                <p className="text-muted text-base">All-time Seller</p>
            </div>
        </div>
    )
}