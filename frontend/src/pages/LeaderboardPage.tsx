import { getLeaderboard, getCurrentLeaderboard } from "@/services/blockchainApi"
import LeaderboardPanel from "./LeaderboardPageComponents/LeaderboardPanel"
import type {LeaderboardEntry} from "@/types/leaderboard"
import { useEffect, useState } from "react"

type LeaderboardPeriod = "current" | "allTime"

export default function LeaderboardPage() {

    const [buyersLeaderboard, setBuyersLeaderboard] = useState<LeaderboardEntry[]>([])
    const [sellersLeaderboard, setSellersLeaderboard] = useState<LeaderboardEntry[]>([])
    const [period, setPeriod] = useState<LeaderboardPeriod>("allTime")

    useEffect(() => {

        async function loadLeaderboard() {

            const leaderFunction = period === "current" ? getCurrentLeaderboard : getLeaderboard
            const buyersData = await leaderFunction(1);
            const sellersData = await leaderFunction(2);
            setBuyersLeaderboard(buyersData)
            setSellersLeaderboard(sellersData)
        }

        loadLeaderboard()
    }, [period])

    return (
        <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 pb-[calc(env(safe-area-inset-bottom)+6rem)] md:p-8">
            <div>
                <button onClick={() => setPeriod("current")} className="border border-1 " > Current </button>
                <button onClick={() => setPeriod("allTime")} className="border border-1 " > All time </button>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <LeaderboardPanel title="Best Buyers" entries={buyersLeaderboard}/>
                <LeaderboardPanel title="Best Sellers" entries={sellersLeaderboard} />
            </div>
        </main>
    )
}