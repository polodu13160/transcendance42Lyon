import PlayerRow from "@/components/players/PlayerRow";

interface LeaderboardRowProps {
    rank: number,
    playerAddress: string,
    playerName?: string | null,
    score: number,
    isCurrentPlayer: boolean
}


export default function LeaderboardRow(props: LeaderboardRowProps) {

    const rankClass = [
        "bg-action text-background",
        "bg-slate-200 text-background",
        "bg-orange-300 text-background",
    ]

    const rankColor = rankClass[props.rank - 1] ?? "text-muted"

    return (
        <PlayerRow username={props.playerName} address={props.playerAddress} isCurrentPlayer={props.isCurrentPlayer}
                   leading={
                       <span className={`grid size-9 shrink-0 place-items-center rounded-xl font-bold tabular-nums ${rankColor}`}>
                           {props.rank}
                       </span>
                   }>
            <span className="shrink-0 font-bold tabular-nums">
                {props.score.toLocaleString("en-US")} <span className="text-xs text-accent">GGC</span>
            </span>
        </PlayerRow>
    )
}
