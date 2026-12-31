import LoadError from "@/components/ui/LoadError"
import {FiAward, FiShoppingBag, FiTag} from "react-icons/fi";
import { getLeaderboard, getCurrentLeaderboard } from "@/services/blockchainApi"
import LeaderboardPanel from "./LeaderboardPageComponents/LeaderboardPanel"
import type {LeaderboardEntry} from "@/types/leaderboard"
import { useEffect, useState } from "react"
import {getLeaderboardNameList} from "@/services/leaderboardApi.ts";

type LeaderboardPeriod = "current" | "allTime"

export default function LeaderboardPage() {

    const [buyersLeaderboard, setBuyersLeaderboard] = useState<LeaderboardEntry[]>([])
    const [sellersLeaderboard, setSellersLeaderboard] = useState<LeaderboardEntry[]>([])
    const [period, setPeriod] = useState<LeaderboardPeriod>("allTime")
    const [error, setError] = useState(false)
    const [retry, setRetry] = useState(0)
    const [isLoading, setIsLoading] = useState(true)
    const currentPlayerAddress = localStorage.getItem("address_wallet")

    useEffect(() => {
        let ignore = false

        async function loadLeaderboard() {
            const leaderFunction = period === "current" ? getCurrentLeaderboard : getLeaderboard
            const token = localStorage.getItem("access_token")

            async function withNames(entries: LeaderboardEntry[]) {
                if (!token || entries.length === 0)
                    return entries

                try {
                    const names = await getLeaderboardNameList(token, entries.map((entry) => entry.player))
                    if (names.length !== entries.length)
                        return entries

                    return entries.map((entry, index) => ({...entry, name: names[index]}))
                } catch {
                    return entries
                }
            }

            try {
                const [buyers, sellers] = await Promise.all([leaderFunction(1), leaderFunction(2)])
                if (ignore)
                    return

                const [buyersWithNames, sellersWithNames] = await Promise.all([withNames(buyers), withNames(sellers)])
                if (!ignore) {
                    setBuyersLeaderboard(buyersWithNames)
                    setSellersLeaderboard(sellersWithNames)
                    setError(false)
                }
            } catch {
                if (!ignore)
                    setError(true)
            } finally {
                if (!ignore)
                    setIsLoading(false)
            }
        }

        void loadLeaderboard()
        return () => { ignore = true }
    }, [period, retry])

    function changePeriod(next: LeaderboardPeriod) {
        if (next === period)
            return
        setIsLoading(true)
        setPeriod(next)
    }

    return (
        <main className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-3 pt-6 pb-[calc(env(safe-area-inset-bottom)+6rem)] sm:gap-6 sm:px-6 md:p-8">
            <header className="flex flex-col gap-4 py-2 md:flex-row md:items-end md:justify-between">
                <div className="min-w-0">
                    <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-action">
                        <FiAward className="size-4" /> Hall of fame
                    </p>
                    <h1 className="mt-2 text-3xl font-bold text-foreground md:text-4xl">
                        Leaderboards
                    </h1>
                    <p className="mt-2 max-w-2xl text-sm text-muted md:text-base">
                        Compare the top buyers and sellers across GatchaGames.
                    </p>
                </div>

                <div
                    className="grid w-full grid-cols-2 gap-2 rounded-xl border border-border bg-surface p-1 md:w-64 md:shrink-0"
                    role="group"
                    aria-label="Leaderboard period"
                >
                    <button
                        type="button"
                        aria-pressed={period === "current"}
                        onClick={() => changePeriod("current")}
                        className={`cursor-pointer rounded-lg px-2 py-3 text-sm font-semibold transition-colors ${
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
                        onClick={() => changePeriod("allTime")}
                        className={`cursor-pointer rounded-lg px-2 py-3 text-sm font-semibold transition-colors ${
                            period === "allTime"
                                ? "bg-action text-background shadow-sm"
                                : "text-muted hover:bg-surface-raised hover:text-foreground"
                        }`}
                    >
                        All time
                    </button>
                </div>
            </header>
            {isLoading ? (
                <p role="status" className="text-center text-muted">Loading leaderboards…</p>
            ) : error ? (
                <LoadError message="Unable to load leaderboards." onRetry={() => {
                    setIsLoading(true)
                    setRetry(previous => previous + 1)
                }} />
            ) : (
                <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
                    <LeaderboardPanel title="Best Buyers" icon={<FiShoppingBag />} entries={buyersLeaderboard} currentPlayerAddress={currentPlayerAddress}/>
                    <LeaderboardPanel title="Best Sellers" icon={<FiTag />} entries={sellersLeaderboard} currentPlayerAddress={currentPlayerAddress}/>
                </div>
            )}
        </main>
    )
}
