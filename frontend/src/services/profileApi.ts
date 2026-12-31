import type {User} from "@/types/auth";
import type {PackCards} from "@/types/pack";
import type {ProfileRank} from "@/types/profile.ts"

export interface PublicPlayer {
    nick_name: string
    address_wallet: string
    image_profile_url: string | null
}

export async function searchPlayers(token: string, search: string): Promise<PublicPlayer[]> {

    const response = await fetch(`/api/v1/utils/search/all/username/${encodeURIComponent(search)}`, {
        headers: {
            Authorization: `Bearer ${token}`,
        },
    })

    if (!response.ok)
        throw new Error(response.statusText)

    return await response.json()
}

export interface Profile {
    user: (User | Pick<User, "nick_name" | "address_wallet">) & {
        image_profile_url: string | null
    }
    is_your_profile: boolean
    is_not_passwd: boolean
    favorites_cards: PackCards[]
}

export class ProfileUnavailableError extends Error {}
export class ProfileNotFoundError extends Error {}

export async function getProfile(token: string, username: string): Promise<Profile> {

    const response = await fetch(`/api/v1/profile/page/${encodeURIComponent(username)}`, {
        headers: {
            Authorization: `Bearer ${token}`,
        }
    })

    if (response.status === 500)
        throw new ProfileUnavailableError("Profile unavailable.")

    if (response.status === 404)
        throw new ProfileNotFoundError("Player not found.")

    if (!response.ok)
        throw new Error(response.statusText)

    return await response.json()
}

export async function getProfilLeaderboard(address: string): Promise<ProfileRank> {

    const response = await fetch(`/api/leaderboard/rank/${address}`)

    if (!response.ok)
        throw new Error(response.statusText)
    return await response.json()
}
