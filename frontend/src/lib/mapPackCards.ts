import type {ApiCard, CardRarity, CollectionCard} from "@/types/card.ts";
import type { PackCards} from "@/types/pack.ts";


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

export function mapBrowseCard(card: ApiCard): CollectionCard {

    return {
        atk: card.atk,
        def_: card.def_,
        name: card.name,
        resume: card.description ?? "",
        image: card.covers_urls?.[0] ?? "",
        isShiny: false,
        isGame: card.game_type,
        rarity: handleCardRarity(card.colors),
        id: String(card.id_card)
    }
}

export function mapPackCards(entry: PackCards): CollectionCard {

    return {
        ...mapBrowseCard(entry.card),
        isShiny: entry.card_user.is_shiny,
    }
}
