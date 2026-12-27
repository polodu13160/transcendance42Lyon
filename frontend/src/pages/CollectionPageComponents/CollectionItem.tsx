import LikeButton from "./LikeButton";
import PortraitCard from "@/features/cards/PortraitCard";
import type { CollectionEntry } from "@/types/card";

interface CollectionItemProps {
    cardInfo: CollectionEntry;
    onClick: () => void;
    onFavorite: () => Promise<void>;
}

export default function CollectionItem({ cardInfo, onClick, onFavorite }: CollectionItemProps) {
    const { card } = cardInfo;

    return (
        <div className="w-full min-w-0">
            <div className="relative">
                <button type="button" className="group relative block w-full cursor-pointer text-left" onClick={onClick}>
                    <PortraitCard card={card} />
                </button>
                <LikeButton cardName={card.name} isFavorite={cardInfo.isFavorite} onFavorite={onFavorite} />
            </div>
            <p className="mt-2 text-xs text-muted">{cardInfo.quantity} in collection</p>
        </div>
    );
}
