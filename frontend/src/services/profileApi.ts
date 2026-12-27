import type {PackCards} from "@/types/pack";

export async function getFavorites(token: string, username: string, signal: AbortSignal): Promise<PackCards[]> {

    const response = await fetch(`/api/v1/profile/page/${encodeURIComponent(username)}`, {
        headers: {
            Authorization: `Bearer ${token}`,
        },
        signal,
    })

    if (!response.ok)
        throw new Error(response.statusText)

    const profile = await response.json()
    return profile.favorites_cards
}
