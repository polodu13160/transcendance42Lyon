use alloy::primitives::{Address, U256, B256};
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TournamentScore {
	pub tournament_id : u64,
	pub player : Address,
	pub card_count : u64,
	pub timestamp : u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum BlockchainEvent {
	ScoreRecorded(TournamentScore),
}

#[derive(Deserialize)]
pub struct RecordScoreRequest {
	pub tournament_id: u64,
	pub player: Address,
	pub card_count: u32,
}

#[derive(Deserialize)]
pub struct MintRequest {
	pub player: Address,
	pub amount: U256,
}

#[derive(Deserialize)]
pub struct BurnRequest {
	pub tx_hash: B256,
	pub player: Address,
	pub amount: U256,
}

#[derive(Deserialize)]
pub struct TransferRequest {
	pub from_key: Option<String>,
	pub to: Address,
	pub amount: U256,
}

#[derive(Serialize)]
pub struct RankedScore {
	pub rank: usize,
	pub tournament_id : u64,
	pub player : Address,
	pub card_count : u64,
	pub timestamp : u64,
}

#[derive(Deserialize)]
pub struct RefillRequest {
	pub player: Address,
}

#[derive(Serialize)]
pub struct AllRanks {
	pub buy_rank: usize,
	pub sell_rank: usize,
	pub buy_rank_oot: usize,
	pub sell_rank_oot: usize,
}

#[derive(Serialize)]
pub struct TokenTransaction {
	pub tx_hash: B256,
	pub tx_type: u64,
	pub amount: String,
	pub timestamp: u64,
}

#[derive(Deserialize)]
pub struct RoutescanResponse{
	pub result: Vec<DataTransaction>,
	pub status: String,
	pub message: String
}

#[derive(Deserialize)]
pub struct DataTransaction {
	pub hash: B256,
	pub from: Address,
	pub to: Address,
	pub value: String,
	#[serde(rename = "timeStamp")]
	pub timestamp: String,
}
