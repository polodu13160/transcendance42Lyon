interface AuctionTimerProps {
    deadline: number;
    now: number;
}

export default function AuctionTimer({deadline, now}: AuctionTimerProps) {
    if (!Number.isFinite(deadline)) return null;

    const remainingSeconds = Math.max(0, Math.ceil((deadline - now) / 1000));
    const minutes = Math.floor(remainingSeconds / 60);
    const seconds = String(remainingSeconds % 60).padStart(2, "0");

    return (
        <span className="shrink-0 text-xs tabular-nums text-muted">
            {remainingSeconds === 0 ? "Auction ended" : `Ends in ${minutes}:${seconds}`}
        </span>
    );
}
