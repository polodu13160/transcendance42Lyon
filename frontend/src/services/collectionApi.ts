import type {PackCards} from "@/types/pack.ts";
import type {CollectionFiltersParams} from "@/types/collection.ts";


export async function getCollectionData(token: string): Promise<number> {
    const response = await fetch("/api/v1/utils/me/total_cards", {
        method: "GET",

        headers: {
            Authorization: `Bearer ${token}`,
        },
    })
    if (!response.ok)
        throw new Error(response.statusText);

    return await response.json()
}

export async function getTotalData(token: string): Promise<number> {
    const response = await fetch("/api/v1/utils/all/total_cards", {
        method: "GET",

        headers: {
            Authorization: `Bearer ${token}`,
        },
    })
    if (!response.ok)
        throw new Error(response.statusText);

    return await response.json()
}

export async function getDuplicateCount(token: string): Promise<number> {

    const response = await fetch("/api/v1/utils/me/duplicate_count", {
        method: "GET",

        headers: {
            Authorization: `Bearer ${token}`,
        }
    })
    if(!response.ok)
        throw new Error(response.statusText);
    return await response.json()
}


export async function getColorsCount(token: string): Promise<number> {

    const response = await fetch("/api/v1/utils/me/color_and_shiny_count", {
        method: "GET",

        headers: {
            Authorization: `Bearer ${token}`,
        }
    })
    if(!response.ok)
        throw new Error(response.statusText);
    const data : { shiny: number} = await response.json()
    return data.shiny
}


export async function getCollectionFranchise(token: string): Promise<string[]> {

    const response = await fetch("/api/v1/utils/me/franchises" , {
        method: "GET",

        headers: {
            Authorization: `Bearer ${token}`
        },
    })
    if (!response.ok){
        throw new Error(`Response status : ${response.status}`)
    }
    return await response.json();
}

export async function getCollectionGenre(token: string): Promise<string[]> {

    const response = await fetch("/api/v1/utils/me/genres" , {
        method: "GET",

        headers: {
            Authorization: `Bearer ${token}`
        },
    })
    if (!response.ok){
        throw new Error(`Response status : ${response.status}`)
    }
    return await response.json();
}


export async function getCollection(token: string, filters: CollectionFiltersParams): Promise<PackCards[]> {

    const collectionParamsFormated = new URLSearchParams();

    if (filters.is_shiny !== undefined) {
        collectionParamsFormated.append("is_shiny", String(filters.is_shiny))
    }
    if (filters.colors !== undefined) {
        collectionParamsFormated.append("colors", String(filters.colors))
    }
    if (filters.franchise !== undefined) {
        collectionParamsFormated.append("franchise", filters.franchise)
    }
    if (filters.genre !== undefined) {
        collectionParamsFormated.append("genre", filters.genre)
    }
    if (filters.name !== undefined) {
        collectionParamsFormated.append("name", filters.name)
    }
    collectionParamsFormated.append("way", filters.way)
    collectionParamsFormated.append("limit", String(filters.limit))
    collectionParamsFormated.append("offset", String(filters.offset))

    const params = collectionParamsFormated.toString()

    const finalUrl = "/api/v1/collection/filter/me" + `${params.length > 0 ? "?" + params : ""}`

    const response = await fetch(finalUrl, {
        method: "GET",

        headers: {
            Authorization: `Bearer ${token}`
        },
    })
    if (!response.ok){
        throw new Error(`Response status : ${response.status}`)
    }
    return await response.json();
}

export async function toggleFavorite(token: string, id_getexchange: number): Promise<void> {
    const response = await fetch(`/api/v1/collection/add_or_remove_favorites/${id_getexchange}`, {
        method: "PUT",
        headers: {
            Authorization: `Bearer ${token}`,
        },
    });

    if (response.status === 412)
        throw new Error("You can have up to 10 favorites. Remove one first.");
    if (!response.ok)
        throw new Error("Unable to update this favorite. Refresh your collection.");
}
