export interface userTransactions {
    tx_hash: string,
    tx_type: string,
    amount: string,
    timestamp: string
}

export interface ProfileRank {
    buy_rank: number,
    sell_rank: number,
    buy_rank_oot: number,
    sell_rank_oot: number
}