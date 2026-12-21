export type CardRarity =
    | "common"
    | "uncommon"
    | "rare"
    | "epic"
    | "legendary";

export interface GameCardProps {
    atk: number,
    def_: number,
    rarity: CardRarity,
    name: string,
    resume: string | null,
    image: string,
    isShiny: boolean,
    isGame: number
}

export type CollectionCard = GameCardProps & {
    id: string;
};

export interface CollectionEntry {
    card: CollectionCard;
    valueExchange: number;
    detail: {
        genres: string[];
        franchise: string | null;
        companies: string[];
    };
    quantity: number;
    isFavorite: boolean;
    id: number;
}


export interface ApiCard {
    id_card: number;
    atk: number;
    def_: number;
    value_exchange: number
    covers_urls: string[]
    description: string | null
    urlExtern: string[] | null
    urlIgdb: string | null
    name: string
    name_franchise:string | null
    game_type:number
    colors: number | null
    parent_game_id: number | null
    genre: string[] | null
    company_game: string[] | null
}

export interface ApiCardUser {
    id_getexchanges: number | null
    id_card: number
    collection_name: string | null
    is_auction: boolean | null
    is_favorite: boolean | null
    id_user_auction: number | null
    auction_bet: number | null
    time_limit_auction: string | null
    time_created_auction: string | null
    time_acquisition: string | null
    is_finish_auction: boolean | null
    is_shiny: boolean
}
