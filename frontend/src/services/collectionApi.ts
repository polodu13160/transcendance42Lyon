import type {PackCards} from "@/types/pack.ts";
import type {CollectionFiltersParams} from "@/types/collection.ts";



export async function getCollection(token: string, filters: CollectionFiltersParams): Promise<PackCards[]> {

    if (filters.is_shiny === true) {
        const response = await fetch("/api/v1/collection/filter/me?way=asc&is_shiny=true", {
            method: "GET",

            headers: {
                Authorization: `Bearer ${token}`
            },
        })
        if (!response.ok){
            throw new Error(`cacaResponse status : ${response.status}`)
        }

        return await response.json();
    }
    else {
        const response = await fetch("/api/v1/collection/filter/me", {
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
}