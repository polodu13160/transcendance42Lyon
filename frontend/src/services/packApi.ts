import type { PackAvailability } from "@/types/pack";

export async function checkPackAvailability(token: string): Promise<PackAvailability> {

    const response = await fetch("/api/v1/packs/", {
        method: "GET",

        headers: {
            Authorization: `Bearer ${token}`
        },
    })

    if (!response.ok) {
        throw new Error(`Reponse status : ${response.status}`)
    }

    const data : PackAvailability = await response.json()

    return data

}