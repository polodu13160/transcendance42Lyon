import LeaderboardRow from "./LeaderboardRow";
import type { LeaderboardEntry } from "@/types/leaderboard";


interface LeaderboardPanelProps {
    title: string
    entries: LeaderboardEntry[]
    currentPlayerAddress: string | null
}

export default function LeaderboardPanel(props: LeaderboardPanelProps) {

    const topPlayers = props.entries.slice(0, 10)
    const currentPlayerEntry = props.entries.find((entry) => entry.player === props.currentPlayerAddress)


    return (
        <div className="bg-panel border border-border rounded-xl overflow-hidden p-4">
            <h2 className="text-center">{props.title}</h2>

            {props.entries.length === 0 ? (
                <p className="text-center text-muted mt-4 py-6">
                    No players ranked yet
                </p>
            ) : (
                <>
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
        </div>
    )
}