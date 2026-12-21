export interface LeaderboardEntry {
    tournament_id: number,
    rank: number,
    player: string,
    card_count: number,
    timestamp: number
    name?: string | null
}