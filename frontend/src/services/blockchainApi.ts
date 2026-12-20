import type { LeaderboardEntry } from "@/types/leaderboard"

export async function getLeaderboard(tournamentType : number): Promise<LeaderboardEntry[]> {
    
    const response = await fetch(`http://localhost:4242/api/leaderboard/alltime/${tournamentType}`)

    if (!response.ok) {
        throw new Error("Error leaderboard API")
    }

    const data : LeaderboardEntry[] = await response.json()
    return data
}

export async function getCurrentLeaderboard(tournamentType : number): Promise<LeaderboardEntry[]> {
    
    const response = await fetch(`http://localhost:4242/api/leaderboard/current/${tournamentType}`)

    if (!response.ok) {
        throw new Error("Error leaderboard API")
    }

    const data : LeaderboardEntry[] = await response.json()
    return data
}


export async function getCurrentWalletApi(adress: string) {

    const response = await fetch(`http://localhost:4242/api/token/balance/` + adress)

    if (!response.ok) {
        throw new Error("Error leaderboard API")
    }

    return await response.json()
}