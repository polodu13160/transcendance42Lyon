import { getLeaderboard } from "@/services/blockchainApi"
import LeaderboardPanel from "./LeaderboardPageComponents/LeaderboardPanel"
import type {LeaderboardEntry} from "@/types/leaderboard"
import { useEffect, useState } from "react"

export default function LeaderboardPage() {

    const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([])

    useEffect(() => {

        async function loadLeaderboard() {
            const data = await getLeaderboard(1);
            setLeaderboard(data)
        }

        loadLeaderboard()
    }, [])

    return (
        <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 pb-[calc(env(safe-area-inset-bottom)+6rem)] md:p-8">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <LeaderboardPanel title="Best Buyers" entries={leaderboard}/>
                <LeaderboardPanel title="Best Sellers" entries={[]} />
            </div>
        </main>
    )
}