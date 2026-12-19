import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { GameCardProps } from "@/types/card";
import Modal from "@/components/ui/Modal.tsx";
import GameCard from "@/features/cards/GameCard.tsx";
import { cardThemes } from "./cardThemes";

interface CardModalProps {
    card: GameCardProps;
    variant: "collection" | "market";
    onClose: () => void;
    actions?: ReactNode;
    detail : CardDetails;
}

interface CardDetails {
    genres: string[],
    franchise: string | null,
    companies: string[],
}

export default function CardModal({ card, onClose, actions, detail }: CardModalProps) {
    const theme = cardThemes[card.rarity];

    const [expanded, setExpanded] = useState(false);
    const [truncated, setTruncated] = useState(false);
    const summary = useRef<HTMLParagraphElement>(null);
    const summaryId = useId();

    useLayoutEffect(() => {
        const text = summary.current;
        if (!text) return;
        if (!expanded) text.scrollTop = 0;

        const measure = () => setTruncated(text.scrollHeight > text.clientHeight + 1);
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(text);
        return () => observer.disconnect();
    }, [card.resume, expanded]);

    return (
        <Modal onClose={onClose} maxWidth={card.isShiny ? "max-w-xl" : "max-w-3xl"}>
            <div className={card.isShiny ? "mt-5 space-y-4" : "grid gap-5 sm:grid-cols-[42%_minmax(0,1fr)] sm:gap-6"}>
                <div className={card.isShiny ? "" : "mx-auto w-full max-w-[min(70%,15rem)] sm:max-w-none"}>
                    <GameCard {...card} className="w-full" responsive />
                </div>

                <div className={card.isShiny ? "" : "relative min-w-0"}>
                    <div className={`flex flex-col gap-4 wrap-anywhere ${card.isShiny ? "" : "sm:absolute sm:inset-0 sm:overflow-y-auto"}`}>
                        <header className={card.isShiny ? "" : "sm:pr-6"}>
                            {!card.isShiny && (
                                <>
                                    <span className={`inline-block rounded-lg border bg-background/50 px-2 py-0.5 text-xs font-bold ${theme.badge}`}>
                                        {theme.rarityName}
                                    </span>
                                    <h2 className="mt-2 text-xl leading-tight font-bold text-balance sm:text-2xl md:text-3xl">
                                        {card.name}
                                    </h2>
                                </>
                            )}
                            <p className="mt-1.5 text-sm text-muted">
                                {card.isGame === 1 ? "DLC" : "Game"}
                                {detail.genres.length > 0 && ` · ${detail.genres.join(", ")}`}
                            </p>
                        </header>

                        {card.resume && (
                            <div className="flex shrink-0 flex-col">
                                <p
                                    id={summaryId}
                                    ref={summary}
                                    tabIndex={expanded ? 0 : undefined}
                                    className={`max-h-[5lh] text-sm leading-relaxed ${expanded
                                        ? "overflow-y-auto overscroll-contain [scrollbar-width:thin]"
                                        : "line-clamp-5"}`}
                                >
                                    {card.resume}
                                </p>
                                {(truncated || expanded) && (
                                    <button
                                        type="button"
                                        aria-expanded={expanded}
                                        aria-controls={summaryId}
                                        className="mt-1.5 cursor-pointer self-start text-sm font-semibold text-accent hover:underline"
                                        onClick={() => setExpanded(!expanded)}
                                    >
                                        {expanded ? "Voir moins" : "Voir plus"}
                                    </button>
                                )}
                            </div>
                        )}

                        {(detail.franchise || detail.companies.length > 0) && (
                            <dl className="mt-auto flex flex-wrap gap-x-5 gap-y-3 rounded-xl border border-border bg-panel/70 p-3 text-sm">
                                {detail.franchise && (
                                    <div className="min-w-0">
                                        <dt className="text-xs text-muted">Franchise</dt>
                                        <dd className="mt-0.5">{detail.franchise}</dd>
                                    </div>
                                )}
                                {detail.companies.length > 0 && (
                                    <div className="min-w-0">
                                        <dt className="text-xs text-muted">Companies</dt>
                                        <dd className="mt-0.5">{detail.companies.join(", ")}</dd>
                                    </div>
                                )}
                            </dl>
                        )}
                    </div>
                </div>
            </div>

            {actions && (
                <div className="mt-5 flex flex-wrap justify-end gap-2 border-t border-border pt-4">
                    {actions}
                </div>
            )}
        </Modal>
    )
}
