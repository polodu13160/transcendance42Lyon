interface LeaderboardRowProps {
    rank: number,
    playerAddress: string,
    playerName?: string | null,
    score: number,
    isCurrentPlayer: boolean
}


export default function LeaderboardRow(props: LeaderboardRowProps) {

    return (
        <div className={ props.isCurrentPlayer ?
             "grid w-full grid-cols-[3rem_1fr_auto] items-center px-4 py-3  text-foreground border-b border-border bg-action-hover/20"
            : "grid w-full grid-cols-[3rem_1fr_auto] items-center px-4 py-3  text-foreground border-b border-border"}>  
            <p className="text-center font-bold text-muted">{props.rank}</p>
            <p className="min-w-0 truncate">{props.playerName ? props.playerName : props.playerAddress}</p>
            <p className="whitespace-nowrap text-right">{props.score} GGC</p>
        </div>
    )
}