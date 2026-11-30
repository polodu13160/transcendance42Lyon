import LeaderboardRow from "./LeaderboardRow";
import type { LeaderboardEntry } from "@/types/leaderboard";


interface LeaderboardPanelProps {
    title: string
    entries: LeaderboardEntry[]
}

export default function LeaderboardPanel(props: LeaderboardPanelProps) {


    return (
        <div className="bg-panel border border-border rounded-xl overflow-hidden p-4">
            <h2 className="text-center">{props.title}</h2>
            {
                props.entries.map((player, index) => (
                    <LeaderboardRow key={player.player} rank={index + 1} playerAddress={player.player} score={player.card_count}/>
            ))}
        </div>
    )
}