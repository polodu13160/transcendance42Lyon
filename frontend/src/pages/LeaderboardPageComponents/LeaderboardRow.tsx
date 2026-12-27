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
    const address = props.playerAddress
    const shortAddress = address.length > 16 ? address.slice(0, 6) + "…" + address.slice(-4) : address

    return (
        <div className={`flex items-center gap-3 border-b border-border/50 px-3 py-3 text-sm text-foreground last:border-0 sm:px-5 sm:text-base ${props.isCurrentPlayer ? "bg-action/10" : ""}`}>
            <span className={`grid size-9 shrink-0 place-items-center rounded-xl font-bold tabular-nums ${rankColor}`}>
                {props.rank}
            </span>
            <div className="flex min-w-0 flex-1 items-center gap-2">
                <span title={props.playerName || address} className="truncate font-semibold">
                    {props.playerName || shortAddress}
                </span>
                {props.isCurrentPlayer && (
                    <span className="shrink-0 rounded-md bg-action px-1.5 py-0.5 text-xs font-bold text-background">You</span>
                )}
            </div>
            <span className="shrink-0 font-bold tabular-nums">
                {props.score.toLocaleString("en-US")} <span className="text-xs text-accent">GGC</span>
            </span>
        </div>
    )
}
