import type {ApiCard, ApiCardUser} from "@/types/card.ts";

export interface PackAvailability {

    get_free_pack: boolean;
    date_new_pack: string;
}

export interface PackCards {
    card: ApiCard
    card_user: ApiCardUser;
}

export interface PackResponse {
    pack: PackCards[];
    get: PackAvailability;
}