import type {PackCards} from "@/types/pack";

export interface Profile {
    user: {
        nick_name: string
        address_wallet: string | null
    }
    favorites_cards: PackCards[]
}

export async function getProfile(token: string, username: string, signal: AbortSignal): Promise<Profile> {

    const response = await fetch(`/api/v1/profile/page/${encodeURIComponent(username)}`, {
        headers: {
            Authorization: `Bearer ${token}`,
        },
        signal,
    })

    if (!response.ok)
        throw new Error(response.statusText)

    return await response.json()
}
