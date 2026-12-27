import {useEffect, useRef, useState} from "react";
import {FiChevronLeft, FiChevronRight, FiHeart} from "react-icons/fi";
import PortraitCard from "@/features/cards/PortraitCard";
import {mapPackCards} from "@/lib/mapPackCards";
import {getFavorites} from "@/services/profileApi";
import type {PackCards} from "@/types/pack";

export default function FavoritesCarousel({username}: {username: string}) {

    const [favorites, setFavorites] = useState<PackCards[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(false)
    const [atStart, setAtStart] = useState(true)
    const [atEnd, setAtEnd] = useState(true)
    const carousel = useRef<HTMLDivElement>(null)
    const token = localStorage.getItem("access_token")
    const buttonClass = "grid size-10 place-items-center rounded-xl border border-border bg-panel text-xl text-accent enabled:cursor-pointer enabled:hover:border-accent disabled:opacity-35"

    useEffect(() => {
        if (!token) return

        const controller = new AbortController()

        async function loadFavorites(token: string) {
            setLoading(true)
            setError(false)
            try {
                const cards = await getFavorites(token, username, controller.signal)
                if (!controller.signal.aborted)
                    setFavorites(cards)
            } catch {
                if (!controller.signal.aborted)
                    setError(true)
            } finally {
                if (!controller.signal.aborted)
                    setLoading(false)
            }
        }

        void loadFavorites(token)
        return () => controller.abort()
    }, [token, username])

    function updateButtons() {
        const list = carousel.current
        if (!list) return

        setAtStart(list.scrollLeft <= 1)
        setAtEnd(list.scrollLeft + list.clientWidth >= list.scrollWidth - 1)
    }

    useEffect(() => {
        const list = carousel.current
        if (!list) return

        const observer = new ResizeObserver(updateButtons)
        observer.observe(list)
        return () => observer.disconnect()
    }, [favorites])

    function moveCarousel(direction: number) {
        const list = carousel.current
        if (!list || list.children.length < 2) return

        const step = list.children[1].getBoundingClientRect().left - list.children[0].getBoundingClientRect().left
        list.scrollBy({left: direction * step})
    }

    if (!token) return null

    return (
        <section aria-label="My favorites" className="min-w-0 rounded-2xl border border-border bg-panel p-4 md:p-6">
            <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-xl font-bold text-foreground">
                    <FiHeart className="text-action" fill="currentColor" /> My favorites
                </h2>
                {(!atStart || !atEnd) && (
                    <div className="flex gap-2">
                        <button type="button" className={buttonClass} aria-label="Previous favorite"
                                disabled={atStart} onClick={() => moveCarousel(-1)}>
                            <FiChevronLeft />
                        </button>
                        <button type="button" className={buttonClass} aria-label="Next favorite"
                                disabled={atEnd} onClick={() => moveCarousel(1)}>
                            <FiChevronRight />
                        </button>
                    </div>
                )}
            </div>

            {loading && <p role="status" className="mt-4 text-muted">Loading favorites…</p>}
            {error && <p role="alert" className="mt-4 text-muted">Unable to load favorites.</p>}
            {!loading && !error && favorites.length === 0 && (
                <p className="mt-4 text-muted">Tap a heart in Collection to add a favorite.</p>
            )}
            <div ref={carousel} onScroll={updateButtons}
                 className="flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth motion-reduce:scroll-auto">
                {favorites.map((entry) => (
                    <div key={entry.card_user.id_getexchanges} className="w-4/5 shrink-0 snap-start py-4 [@media(pointer:coarse)]:[&_.t-tilt]:pointer-events-none sm:w-[calc((100%-1rem)/2)] md:w-[calc((100%-2rem)/3)] xl:w-[calc((100%-3rem)/4)]">
                        <PortraitCard card={mapPackCards(entry)} />
                    </div>
                ))}
            </div>
        </section>
    )
}
