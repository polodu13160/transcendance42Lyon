
export default function ProfileStats() {

    return (
        <div className="grid grid-cols-4 gap-2 md:gap-4 w-full">
            <div className="w-full rounded-2xl border border-border bg-panel p-4 md:p-6">
                <h2 className="text-foreground text-4xl font-bold">#{12}</h2>
                <p className="text-muted text-base">Month Buyer</p>
            </div>
            <div className="w-full rounded-2xl border border-border bg-panel p-4 md:p-6 ">
                <h2 className="text-foreground text-4xl font-bold">#{12}</h2>
                <p className="text-muted text-base">Month Seller</p>
            </div>
            <div className="w-full rounded-2xl border border-border bg-panel p-4 md:p-6 ">
                <h2 className="text-foreground text-4xl font-bold">#{12}</h2>
                <p className="text-muted text-base">All-time Buyer</p>
            </div>
            <div className="w-full rounded-2xl border border-border bg-panel p-4 md:p-6 ">
                <h2 className="text-foreground text-4xl font-bold">#{12}</h2>
                <p className="text-muted text-base">All-time Seller</p>
            </div>
        </div>
    )
}