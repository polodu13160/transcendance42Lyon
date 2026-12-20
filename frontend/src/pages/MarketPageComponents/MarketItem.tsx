import PortraitCard from "@/features/cards/PortraitCard";
import {mapPackCards} from "@/lib/mapPackCards.ts";
import type {PackCards} from "@/types/pack.ts";
import AuctionTimer from "./AuctionTimer";

interface MarketItemProps {
    entry: PackCards;
    now: number;
    onClick: () => void;
}

export default function MarketItem({entry, now, onClick}: MarketItemProps) {
    return (
        <div className="w-full min-w-0">
            <button type="button" className="group relative block w-full cursor-pointer text-left" onClick={onClick}>
                <PortraitCard card={mapPackCards(entry)} />
            </button>
            <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
                {entry.card_user.auction_bet !== null && (
                    <p className="text-sm font-bold text-foreground">{entry.card_user.auction_bet} GC</p>
                )}
                <AuctionTimer deadline={Date.parse(entry.card_user.time_limit_auction ?? "")} now={now} />
            </div>
        </div>
    );
}
