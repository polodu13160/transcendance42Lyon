export default function BrowseSummary({totalCards, unavailable}: {totalCards: number, unavailable: boolean}) {
    return (
        <div>
            <header className="mt-4">
                <h1 className="text-4xl text-foreground font-bold">Browse All Cards</h1>
                <p className="text-foreground text-base mt-2">Each card tells an adventure.</p>
            </header>

            {!unavailable && (
                <div className="w-full rounded-2xl border border-border bg-panel p-4 md:p-6 mt-4">
                    <p className="text-xl text-foreground font-bold">Statistics</p>
                    <h2 className="text-3xl text-foreground mt-3">{totalCards} unique games.</h2>
                    <div className="mt-4 h-2 overflow-hidden rounded-full bg-accent-surface">
                        <div className="h-full rounded-full bg-accent" ></div>
                    </div>
                </div>
            )}
        </div>
    )
}