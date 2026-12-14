import type {PackCards} from "@/types/pack.ts";



export async function getCollection(token: string): Promise<PackCards[]> {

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