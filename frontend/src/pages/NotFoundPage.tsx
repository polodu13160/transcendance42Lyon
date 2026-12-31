import {Link} from "react-router"
import {FiArrowLeft, FiHelpCircle} from "react-icons/fi"

export default function NotFoundPage() {
    return (
        <section aria-labelledby="not-found-title" className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col items-center justify-center gap-6 px-5 pt-10 pb-[calc(env(safe-area-inset-bottom)+7rem)] text-center md:py-12">
            <div aria-hidden="true" className="flex items-center gap-3 text-8xl font-black text-foreground sm:gap-6 sm:text-9xl">
                4
                <div className="relative my-5 h-32 w-24 sm:h-44 sm:w-32">
                    <div className="absolute inset-0 -rotate-12 rounded-2xl border-2 border-accent/50 bg-accent-surface" />
                    <div className="absolute inset-0 flex rotate-6 items-center justify-center rounded-2xl border-4 border-action bg-panel shadow-xl">
                        <div className="absolute inset-1.5 rounded-xl border border-action/40" />
                        <FiHelpCircle className="size-12 text-action sm:size-16" />
                    </div>
                </div>
                4
            </div>

            <div>
                <h1 id="not-found-title" className="text-3xl font-bold text-foreground sm:text-4xl">
                    <span className="sr-only">404 – </span>Page not found
                </h1>
                <p className="mt-3 text-muted">This link may be out of date. Check the address or head back to open a pack.</p>
            </div>

            <Link to="/" replace className="button-primary flex min-h-11 items-center gap-2 rounded-xl px-6 py-3 font-bold">
                <FiArrowLeft aria-hidden="true" /> Back to Open Pack
            </Link>
        </section>
    )
}
