interface MarketSummaryProps {
    walletBalance?: string | null;
}

export default function MarketSummary({walletBalance}: MarketSummaryProps) {
    return (
        <header className="mt-4">
            <h1 className="text-4xl text-foreground font-bold">Market Place</h1>
            <p className="text-foreground text-base mt-2">Complete your album by finding the card you’re missing.</p>
            <div className="mt-4 rounded-2xl border border-border bg-panel p-4 md:p-6">
                <h2 className="text-xl font-bold text-foreground">Your GatchaCoins</h2>
                <p className="mt-2 break-all text-2xl font-bold tabular-nums text-foreground sm:text-3xl">
                    {walletBalance == null ? "—" : `${walletBalance} GC`}
                </p>
            </div>
        </header>
    )
}
