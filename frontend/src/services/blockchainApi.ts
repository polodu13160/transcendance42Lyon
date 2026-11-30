import type { LeaderboardEntry } from "@/types/leaderboard"

export async function getLeaderboard(tournamentId : number): Promise<LeaderboardEntry[]> {
    
    const response = await fetch(`http://localhost:4242/api/leaderboard/${tournamentId}`)

    if (!response.ok) {
        throw new Error("Error leaderboard API")
    }

    const data : LeaderboardEntry[] = await response.json()
    return data
}