import MarketItem from "./MarketItem";
import type {PackCards} from "@/types/pack.ts";

interface GridProps {
    cardPage: PackCards[];
    now: number;
    onSelect: (id: number) => void;
}

export default function MarketGrid({cardPage, now, onSelect}: GridProps) {
    return (
        <div className="grid w-full grid-cols-2 gap-x-3 gap-y-5 md:grid-cols-3 md:gap-4 xl:grid-cols-4">
            {cardPage.map((entry) => {
                const id = entry.card_user.id_getexchanges;
                if (id === null) return null;

                return <MarketItem key={id} entry={entry} now={now} onClick={() => onSelect(id)} />;
            })}
        </div>
    )
}
