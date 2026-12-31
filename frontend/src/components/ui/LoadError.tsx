interface LoadErrorProps {
    message: string
    onRetry: () => void
}

export default function LoadError({message, onRetry}: LoadErrorProps) {
    return (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-action/40 bg-panel p-4">
            <p className="text-sm text-foreground">{message}</p>
            <button type="button" onClick={onRetry} className="button-primary min-h-11 cursor-pointer rounded-xl px-4 py-2 font-bold">
                Try again
            </button>
        </div>
    )
}
