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
    


    const currentPlayerAddress = localStorage.getItem("address_wallet")




    useEffect(() => {

        async function loadLeaderboard() {

            const leaderFunction = period === "current" ? getCurrentLeaderboard : getLeaderboard
            const buyersData = await leaderFunction(1);
            const sellersData = await leaderFunction(2);

            const token = localStorage.getItem("access_token");

            async function withNames(entries: LeaderboardEntry[]) {
                if (!token || entries.length === 0)
                    return entries;

                const names = await getLeaderboardNameList(token, entries.map((entry) => entry.player));
                console.log("Leaderboard nicknames", names, { requested: entries.length, received: names.length });
                if (names.length !== entries.length)
                    return entries;

                return entries.map((entry, index) => ({ ...entry, name: names[index] }));
            }

            setBuyersLeaderboard(await withNames(buyersData));
            setSellersLeaderboard(await withNames(sellersData));
        }

        loadLeaderboard()
    }, [period])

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
                        onClick={() => setPeriod("current")}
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
                        onClick={() => setPeriod("allTime")}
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
            <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
                <LeaderboardPanel title="Best Buyers" icon={<FiShoppingBag />} entries={buyersLeaderboard} currentPlayerAddress={currentPlayerAddress}/>
                <LeaderboardPanel title="Best Sellers" icon={<FiTag />} entries={sellersLeaderboard} currentPlayerAddress={currentPlayerAddress}/>
            </div>
        </main>
    )
}
