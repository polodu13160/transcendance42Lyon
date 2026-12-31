import type {PackAvailability, PackResponse} from "@/types/pack";

export async function checkPackAvailability(token: string): Promise<PackAvailability> {

    const response = await fetch("/api/v1/packs/", {
        method: "GET",

        headers: {
            Authorization: `Bearer ${token}`
        },
    })

    if (!response.ok) {
        throw new Error(`Response status : ${response.status}`)
    }

    return await response.json()
}

export async function openFreePack(token: string): Promise<PackResponse | {pack: null, get: PackAvailability}> {

    const response = await fetch("/api/v1/packs/free", {
        method: "GET",

        headers: {
            Authorization: `Bearer ${token}`
        },
    })

    // Another device may already have claimed the pack.
    if (response.status === 403) {
        const data = await response.json()
        if (data?.detail?.date_new_pack)
            return {pack: null, get: {get_free_pack: false, date_new_pack: data.detail.date_new_pack}}
    }

    if (!response.ok) {
        throw new Error(`Response status : ${response.status}`)
    }

    return await response.json();
}