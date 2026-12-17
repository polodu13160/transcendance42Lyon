import type { ReactNode } from "react";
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

    return (
        <Modal onClose={onClose}>
            <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] items-start gap-x-4 gap-y-4 sm:grid-cols-[11rem_minmax(0,1fr)] sm:grid-rows-[auto_1fr] sm:gap-x-6">
                <div className="min-w-0 rounded-2xl border border-border bg-linear-to-br p-1.5 sm:row-span-2 sm:p-2">
                    <GameCard {...card} className="w-full" responsive />
                </div>
                <header className="min-w-0 self-center pr-5 sm:self-start">
                    <div className="flex flex-wrap gap-1.5 text-xs font-bold">
                        <span className={`rounded-lg border bg-background/50 px-2 py-0.5 ${theme.badge}`}>
                            {theme.rarityName}
                        </span>
                        {card.isShiny && (
                            <span className="rounded-lg border border-action/40 bg-action/10 px-2 py-0.5 text-action">
                                Shiny
                            </span>
                        )}
                    </div>
                    <h2 className="mt-2 text-xl leading-tight font-bold wrap-break-word sm:text-3xl">
                        {card.name}
                    </h2>
                    <p className="mt-1.5 text-sm wrap-break-word text-muted">
                        {card.isGame === 1 ? "DLC" : "Game"}
                        {detail.genres.length > 0 && ` · ${detail.genres.join(", ")}`}
                    </p>
                </header>

                <div className="col-span-2 min-w-0 space-y-4 wrap-break-word sm:col-span-1 sm:col-start-2">
                    {card.resume && <p className="text-sm leading-relaxed text-foreground">{card.resume}</p>}

                    {(detail.franchise || detail.companies.length > 0) && (
                        <dl className="flex flex-wrap gap-x-5 gap-y-3 rounded-xl border border-border bg-panel/70 p-3 text-sm">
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

                {actions && (
                    <div className="col-span-2 flex flex-wrap justify-end gap-2 border-t border-border pt-4">
                        {actions}
                    </div>
                )}
            </div>
        </Modal>
    )
}
