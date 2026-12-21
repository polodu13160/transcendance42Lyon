import PortraitCard from "@/features/cards/PortraitCard";
import type { CollectionEntry } from "@/types/card";

interface CollectionItemProps {
    cardInfo: CollectionEntry;
    onClick: () => void
}

export default function CollectionItem({ cardInfo, onClick }: CollectionItemProps) {
    const { card } = cardInfo;

    return (
        <div>
            <div className="w-full min-w-0">
                <button type="button" className="group relative block w-full cursor-pointer text-left" onClick={onClick}>
                    <PortraitCard card={card} />
                </button>
                <div className="flex flex-row justify-start">
                    <p className="mt-2 text-xs text-muted">{cardInfo.quantity} in collection</p>
                    {
                        cardInfo.isFavorite
                        ? <p className="ml-1 mt-2 text-xs text-muted">· Favorite</p>
                        : null
                    }
                </div>

            </div>
        </div>
    );
}
