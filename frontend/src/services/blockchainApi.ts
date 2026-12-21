import type { LeaderboardEntry } from "@/types/leaderboard"

export async function getLeaderboard(tournamentType : number): Promise<LeaderboardEntry[]> {
    
    const response = await fetch(`/api/leaderboard/alltime/${tournamentType}`)

    if (!response.ok) {
        throw new Error("Error leaderboard API")
    }

    const data : LeaderboardEntry[] = await response.json()
    return data
}

export async function getCurrentLeaderboard(tournamentType : number): Promise<LeaderboardEntry[]> {

    const response = await fetch(`/api/leaderboard/current/${tournamentType}`)

    if (!response.ok) {
        throw new Error("Error leaderboard API")
    }

    const data : LeaderboardEntry[] = await response.json()
    return data
}


export async function getCurrentWalletApi(adress: string) {

    const response = await fetch(`/api/token/balance/` + adress)

    if (!response.ok) {
        throw new Error("Error leaderboard API")
    }

    return await response.json()
}

export function connectWallet(address: string): WebSocket {
    const url = new URL(
        `/api/token/wallet/ws/${encodeURIComponent(address)}`,
        window.location.origin
    );
    url.protocol = url.protocol === "https:" ? "wss:" : "ws:";

    return new WebSocket(url);
}