import type {CardRarity, CollectionCard} from "@/types/card.ts";
import type { PackCards} from "@/types/pack.ts";


export function mapPackCards(entry: PackCards): CollectionCard {

    function handleCardRarity(rarity: number | null): CardRarity {
        switch (rarity) {
            case 1:
                return "uncommon"
            case 2:
                return "rare"
            case 3:
                return "epic"
            case 4:
                return "legendary"
            default:
                return "common"
        }
    }

    return {
        atk: entry.card.atk,
        def_: entry.card.def_,
        name: entry.card.name,
        rating: 5,
        resume: entry.card.description,
        image: entry.card.covers_urls[1],
        isShiny: entry.card_user.is_shiny,
        isGame: entry.card.game_type,
        rarity: handleCardRarity(entry.card.colors),
        id: entry.card.id_card.toLocaleString()
    }
}





// export interface GameCardProps {
//     atk: number;
//     def_: number;
//     rarity: CardRarity;
//     name: string,
//     resume: string,
//     image: string,
//     isShiny: boolean,
//     isGame: boolean
//     rating: number,
// }
