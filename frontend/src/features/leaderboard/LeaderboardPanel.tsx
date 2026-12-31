import type {ReactNode} from "react";
import LeaderboardRow from "./LeaderboardRow";
import type { LeaderboardEntry } from "@/types/leaderboard";


interface LeaderboardPanelProps {
    title: string
    icon: ReactNode
    entries: LeaderboardEntry[]
    currentPlayerAddress: string | null
}

export default function LeaderboardPanel(props: LeaderboardPanelProps) {

    const topPlayers = props.entries.slice(0, 10)
    const currentPlayerEntry = props.entries.find((entry) => entry.player === props.currentPlayerAddress)


    return (
        <section className="min-w-0 overflow-hidden rounded-2xl border border-border bg-panel shadow-lg">
            <h2 className="flex items-center gap-3 p-4 text-xl font-bold text-foreground sm:p-5">
                <span className="grid size-10 place-items-center rounded-xl bg-accent-surface text-accent">
                    {props.icon}
                </span>
                {props.title}
            </h2>

            {props.entries.length === 0 ? (
                <p className="text-center text-muted mt-4 py-6">
                    No players ranked yet
                </p>
            ) : (
                <>
                    <div className="flex items-center gap-3 bg-background/40 px-3 py-2 text-xs font-bold uppercase tracking-wider text-muted sm:px-5">
                        <span className="w-9 text-center">Rank</span>
                        <span className="flex-1">Player</span>
                        <span>Score</span>
                    </div>
                    {topPlayers.map((player) => {
                        const isCurrentPlayer =
                            props.currentPlayerAddress === player.player;

                        return (
                            <LeaderboardRow
                                key={player.player}
                                rank={player.rank}
                                playerAddress={player.player}
                                score={player.card_count}
                                isCurrentPlayer={isCurrentPlayer}
                                playerName={player.name}
                            />
                        );
                    })}

                    {currentPlayerEntry && currentPlayerEntry.rank > 10 && (
                        <LeaderboardRow
                            key={currentPlayerEntry.player}
                            rank={currentPlayerEntry.rank}
                            playerAddress={currentPlayerEntry.player}
                            score={currentPlayerEntry.card_count}
                            isCurrentPlayer={true}
                            playerName={currentPlayerEntry.name}
                        />
                    )}
                </>
            )}
        </section>
    )
}