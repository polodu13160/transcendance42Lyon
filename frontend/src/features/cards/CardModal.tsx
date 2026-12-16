import type { ReactNode } from "react";
import type { GameCardProps } from "@/types/card";
import Modal from "@/components/ui/Modal.tsx";
import GameCard from "@/features/cards/GameCard.tsx";
import Button from "@/components/ui/Button.tsx";
import FilterButton from "@/components/ui/FilterButton.tsx";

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

export default function CardModal({ card, onClose, variant, actions, detail }: CardModalProps ) {
    return (
        <Modal onClose={onClose}>
            <div className="grid grid-cols-[6rem_minmax(0,1fr)] items-start gap-x-4 gap-y-3 md:grid-cols-[11rem_minmax(0,1fr)] md:grid-rows-[auto_1fr] md:gap-x-6">
                <div className="min-w-0 md:row-span-2">
                    <GameCard {...card} className="w-full" responsive />
                </div>
                <div className="min-w-0 self-center pr-8 md:self-start">
                    <div>
                        <span>{card.rarity.toUpperCase()}</span>
                        {card.isShiny && <span> | Shiny </span>}
                    </div>
                    <span>{card.name}</span>
                    <div className="flex items-center">
                        {card.isGame === 0 ?
                            <span className="text-base text-muted">DLC</span>
                            : <span className="text-base text-muted">Game</span>
                        }
                        <span>-</span>
                        {detail && detail.genres.length !== 0 &&
                            <p className="text-base text-muted">{detail.genres.join(", ")}</p>
                        }
                    </div>
                    <div>
                        <p>{card.resume}</p>
                    </div>
                    <div>
                        {
                            detail.franchise && <p className="text-sm text-muted">Franchise : {detail.franchise}</p>
                        }
                        {
                            detail.companies && <p className="text-sm text-muted">Companies : {detail.companies.join(", ")}</p>
                        }
                    </div>
                    {/*<FilterButton></FilterButton>*/}
                    {/*<FilterButton></FilterButton>*/}
                </div>
            </div>
        </Modal>
    )
}