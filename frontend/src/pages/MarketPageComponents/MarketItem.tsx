import PortraitCard from "@/features/cards/PortraitCard";
import {mapPackCards} from "@/lib/mapPackCards.ts";
import type {PackCards} from "@/types/pack.ts";

interface MarketItemProps {
    entry: PackCards;
    onClick: () => void;
}

export default function MarketItem({entry, onClick}: MarketItemProps) {
    return (
        <div className="w-full min-w-0">
            <button type="button" className="group relative block w-full cursor-pointer text-left" onClick={onClick}>
                <PortraitCard card={mapPackCards(entry)} />
            </button>
            {entry.card_user.auction_bet !== null && (
                <p className="mt-2 text-sm font-bold text-foreground">{entry.card_user.auction_bet} GC</p>
            )}
        </div>
    );
}
