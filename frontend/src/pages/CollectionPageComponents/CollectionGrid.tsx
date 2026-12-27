import CollectionItem from "./CollectionItem";
import type { CollectionEntry} from "@/types/card"


interface gridProps {
    cardPage: CollectionEntry[]
    onFavorite: (id: number) => Promise<void>
    onSelect : (entry: CollectionEntry) => void
}

export default function CollectionGrid({cardPage, onSelect, onFavorite}: gridProps) {
    return (
        <div className="grid w-full grid-cols-2 gap-x-3 gap-y-5 md:grid-cols-3 md:gap-4 xl:grid-cols-4">
            {cardPage.map((entry) => (
                <CollectionItem
                    key={entry.id}
                    cardInfo={entry}
                    onClick={() => onSelect(entry)}
                    onFavorite={() => onFavorite(entry.id)}
                />
            ))}
        </div>
    )
}
