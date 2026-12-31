import GameCard from "@/features/cards/GameCard";
import type { CollectionCard } from "@/types/card";

interface CollectionItemProps {
    cardInfo: CollectionCard;
}

export default function BrowseItem({ cardInfo }: CollectionItemProps) {
    return (
        <div>
            <div className="w-full min-w-0">
                <GameCard {...cardInfo} className="w-full" responsive />
            </div>
        </div>
    );
}
