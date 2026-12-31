import {useState} from "react";

interface ProfileSummaryProps {
    image?: string | null
    username?: string
    address?: string | null
}

export default function ProfileSummary({username, address, image}: ProfileSummaryProps) {

    const [copyLabel, setCopyLabel] = useState("Copy")

    async function copyAddress() {
        if (!address)
            return

        try {
            await navigator.clipboard.writeText(address)
            setCopyLabel("Copied!")
        } catch {
            setCopyLabel("Copy failed")
        }
    }

    return (
        <div className="mt-4 flex w-full flex-col gap-5 rounded-2xl border border-border bg-panel p-4 md:flex-row md:items-center md:justify-between md:p-6">

            <div className="flex min-w-0 items-center gap-4">
                <img
                    src={image || "/avatar-default.png"}
                    alt="Player avatar"
                    className="size-24 shrink-0 rounded-full object-cover md:size-36"
                />

                <div className="min-w-0">
                    <h1 className="truncate text-2xl font-bold text-foreground md:text-3xl">
                        {username}
                    </h1>

                    <div className="mt-1 flex items-center gap-2 text-sm text-muted">
                        <span className="truncate select-text" title={address || undefined}>{address || "—"}</span>
                        <button type="button" disabled={!address} onClick={copyAddress} className="shrink-0 cursor-pointer text-accent disabled:opacity-40">
                            {copyLabel}
                        </button>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-2 divide-x divide-border border-t border-border pt-4 text-center md:shrink-0 md:border-t-0 md:pt-0">
                <div className="px-4">
                    <p className="text-xl font-bold text-foreground">7232323263</p>
                    <p className="text-sm text-muted">Followers</p>
                </div>
                <div className="px-4">
                    <p className="text-xl font-bold text-foreground">1</p>
                    <p className="text-sm text-muted">Following</p>
                </div>
            </div>

        </div>

    )
}
