import type {ReactNode} from "react";
import {Link} from "react-router";

interface PlayerRowProps {
    username?: string | null
    address: string
    image?: string | null
    isCurrentPlayer?: boolean
    leading?: ReactNode
    children?: ReactNode
    onSelect?: () => void
}

export default function PlayerRow({username, address, image, isCurrentPlayer, leading, children, onSelect}: PlayerRowProps) {

    const shortAddress = address.length > 16 ? address.slice(0, 6) + "…" + address.slice(-4) : address
    const rowClass = `flex min-w-0 items-center gap-3 border-b border-border/50 px-3 py-3 text-sm text-foreground last:border-0 sm:px-5 sm:text-base ${isCurrentPlayer ? "bg-action/10" : ""}`

    const content = (
        <>
            {leading ?? <img src={image || "/avatar-default.png"} alt="" className="size-9 shrink-0 rounded-full object-cover" />}
            <div className="flex min-w-0 flex-1 items-center gap-2">
                <span title={username || address} className="truncate font-semibold">
                    {username || shortAddress}
                </span>
                {isCurrentPlayer && (
                    <span className="shrink-0 rounded-md bg-action px-1.5 py-0.5 text-xs font-bold text-background">You</span>
                )}
            </div>
            {children}
        </>
    )

    if (!username)
        return <div className={rowClass}>{content}</div>

    return (
        <Link to={`/profil/${encodeURIComponent(username)}`} onClick={onSelect}
              className={`${rowClass} transition-colors hover:bg-accent-surface focus-visible:bg-accent-surface`}>
            {content}
        </Link>
    )
}
