import { getLeaderboard, getCurrentLeaderboard } from "@/services/blockchainApi"
import LeaderboardPanel from "./LeaderboardPageComponents/LeaderboardPanel"
import type {LeaderboardEntry} from "@/types/leaderboard"
import { useEffect, useState } from "react"

type LeaderboardPeriod = "current" | "allTime"

export default function LeaderboardPage() {

    const [buyersLeaderboard, setBuyersLeaderboard] = useState<LeaderboardEntry[]>([])
    const [sellersLeaderboard, setSellersLeaderboard] = useState<LeaderboardEntry[]>([])
    const [period, setPeriod] = useState<LeaderboardPeriod>("allTime")
    


    const currentPlayerAddress = "0x60e541ff5230f7756c660faaa361681ccdf2658e"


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
            <header className="mt-4 flex flex-col gap-5 rounded-2xl border border-border bg-panel p-4 md:flex-row md:items-end md:justify-between md:p-6">
                <div className="min-w-0">
                    <p className="text-sm font-semibold uppercase tracking-[0.2em] text-accent">
                        Hall of fame
                    </p>
                    <h1 className="mt-2 text-3xl font-bold text-foreground md:text-4xl">
                        Leaderboards
                    </h1>
                    <p className="mt-2 max-w-2xl text-sm text-muted md:text-base">
                        Compare the top buyers and sellers across GatchaGames.
                    </p>
                </div>

                <div
                    className="grid w-full grid-cols-2 gap-2 rounded-xl border border-border bg-surface p-1 md:w-auto"
                    role="group"
                    aria-label="Leaderboard period"
                >
                    <button
                        type="button"
                        aria-pressed={period === "current"}
                        onClick={() => setPeriod("current")}
                        className={`rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors ${
                            period === "current"
                                ? "bg-action text-background shadow-sm"
                                : "text-muted hover:bg-surface-raised hover:text-foreground"
                        }`}
                    >
                        This month
                    </button>
                    <button
                        type="button"
                        aria-pressed={period === "allTime"}
                        onClick={() => setPeriod("allTime")}
                        className={`rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors ${
                            period === "allTime"
                                ? "bg-action text-background shadow-sm"
                                : "text-muted hover:bg-surface-raised hover:text-foreground"
                        }`}
                    >
                        All time
                    </button>
                </div>
            </header>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <LeaderboardPanel title="Best Buyers" entries={buyersLeaderboard} currentPlayerAddress={currentPlayerAddress}/>
                <LeaderboardPanel title="Best Sellers" entries={sellersLeaderboard} currentPlayerAddress={currentPlayerAddress}/>
            </div>
        </main>
    )
}
