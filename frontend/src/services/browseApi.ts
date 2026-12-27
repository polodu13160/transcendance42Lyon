import type {ApiCard} from "@/types/card.ts";
import type {BrowseFilterParams} from "@/types/browse.ts";

export async function getBrowseCardsFranchise(token: string) {

    const response = await fetch("/api/v1/utils/all/franchises", {
        method: "GET",

        headers: {
            Authorization: `Bearer ${token}`,
        }
    })
    if (!response.ok){
        throw new Error(`Response status : ${response.status}`)
    }
    return await response.json();
}

export async function getBrowseCardsGenre(token: string) {

    const response = await fetch("/api/v1/utils/all/genres", {
        method: "GET",

        headers: {
            Authorization: `Bearer ${token}`,
        }
    })
    if (!response.ok){
        throw new Error(`Response status : ${response.status}`)
    }
    return await response.json();
}


export async function getBrowseCards(token: string, filters: BrowseFilterParams) : Promise<{cards: ApiCard[], total?: number}> {

    const browseParamsFormated = new URLSearchParams();

    if (filters.colors !== undefined) {
        browseParamsFormated.append("colors", String(filters.colors))
    }
    if (filters.franchise !== undefined) {
        browseParamsFormated.append("franchise", filters.franchise)
    }
    if (filters.genre !== undefined) {
        browseParamsFormated.append("genre", filters.genre)
    }
    if (filters.name !== undefined) {
        browseParamsFormated.append("name", filters.name)
    }

    browseParamsFormated.append("way", filters.way)
    browseParamsFormated.append("limit", String(filters.limit))
    browseParamsFormated.append("offset", String(filters.offset))

    const params = browseParamsFormated.toString();

    const finalUrl = "/api/v1/collection/filter/all" + `${params.length > 0 ? "?" + params : ""}`


    const response = await fetch(finalUrl, {
        method: "GET",
        headers: {
            Authorization: `Bearer ${token}`
        }
    });

    if (!response.ok) {
        throw new Error(response.statusText);
    }

    const data = await response.json();
    if (Array.isArray(data))
        return {cards: data};

    if (!Array.isArray(data?.cards))
        throw new Error("Invalid browse response");

    return {cards: data.cards, total: data.total};
}
