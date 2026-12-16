export default function BrowseSummary() {
    return (
        <div>
            <header className="mt-4">
                <h1 className="text-4xl text-foreground font-bold">Browse All Cards</h1>
                <p className="text-foreground text-base mt-2">Each card tells an adventure.</p>
            </header>

            <div className="w-full rounded-2xl border border-border bg-panel p-4 md:p-6 mt-4">
                <p className="text-xl text-foreground font-bold">Statistics</p>
                <h2 className="text-3xl text-foreground mt-3">14809 cards available.</h2>

                <div className="mt-4 h-2 overflow-hidden rounded-full bg-accent-surface">
                    <div className="h-full rounded-full bg-accent" style={{ width: `${(14809 / 14809) * 100}%`}}></div>
                </div>
            </div>

        </div>
    )
}