interface LeaderboardRowProps {
    rank: number,
    playerAddress: string,
    score: number
}


export default function LeaderboardRow(props: LeaderboardRowProps) {

    return (
        <div className="grid w-full grid-cols-[3rem_1fr_auto] items-center px-4 py-3  text-foreground border-b border-border">  
            <p className="text-center font-bold text-muted">{props.rank}</p>
            <p className="min-w-0 truncate">{props.playerAddress}</p>
            <p className="whitespace-nowrap text-right">{props.score} GGC</p>
        </div>
    )
}