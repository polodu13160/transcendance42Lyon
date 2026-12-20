import type {ReactNode} from "react";

interface FilterButtonProps {
    children: ReactNode
    active: boolean
    onClick?: () => void
    disabled?: boolean
}


export default function FilterButton({children, active, onClick, disabled}: FilterButtonProps) {

    const baseClass = "inline-flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-[13px] md:text-sm font-medium select-none transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-40 disabled:cursor-not-allowed"

    const activeClass = "bg-accent border-panel text-background hover:bg-accent-soft";

    const inactiveClass = "bg-panel border-input-border text-muted hover:border-accent/50 hover:text-foreground"

    return (
        <>
            <button
                className={`${baseClass} ${active ? activeClass : inactiveClass}`}
                onClick={onClick}
                disabled={disabled}
            >
                {children}
            </button>
        </>
    )

}