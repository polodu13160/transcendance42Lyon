use crate::config::Config;
use crate::structs::{TournamentScore, BlockchainEvent, RecordScoreRequest, MintRequest, BurnRequest, TransferRequest, RankedScore};
use crate::leaderboard::{send_record_score, get_initial_scores};
use crate::token::{get_token_balance, send_mint, check_burn_transaction, send_transfer};
use crate::wallet::generate_wallet;
use alloy::primitives::{Address, utils::format_ether};
use axum::http::StatusCode;
use axum::extract::{State, ws::WebSocket, ws::WebSocketUpgrade, Path};
use axum::extract::ws::Message;
use axum::{Json, Router};
use axum::response::IntoResponse;
use axum::routing::{get, post};
use chrono::{Datelike, Utc};
use std::sync::Arc;
use std::collections::{HashSet, HashMap};
use tokio::sync::{broadcast, RwLock};
use tokio::net::TcpListener;
use tower_http::cors::CorsLayer;

#[derive(Clone)]
pub struct SharedScores {
	pub scores: Arc<RwLock<Vec<TournamentScore>>>,
	pub config: Arc<Config>,
	pub transmitter: broadcast::Sender<BlockchainEvent>,
	pub existing_tournaments: Arc<RwLock<HashSet<u64>>>,
}

fn get_real_tournament_id(tournament_type: u64) -> Option<u64> {
	if tournament_type != 1 && tournament_type != 2 {
		None
	}
	else {
		let now = Utc::now();
		Some((now.month() as u64 * 10000 + now.year() as u64) * 10 + tournament_type)
	}
}

async fn get_all_time_leaderboard(State(state): State<SharedScores>, Path(tournament_type): Path<u64>) -> impl IntoResponse {
	if tournament_type == 3 || tournament_type == 4 {
		let mut valid_tournament_ids: Vec<u64> = Vec::new();
		let mut year = 2026;
		let mut month = 11;
		let current_year = Utc::now().year();
		let current_month = Utc::now().month();
		while year < current_year || (year == current_year && month <= current_month) {
			let id = (month as u64 * 10000 + year as u64) * 10 + tournament_type as u64;
			match check_existing_score(&state, id).await {
				Ok(()) => {
					valid_tournament_ids.push(id);
					month += 1;
					if month > 12 {
						month = 1;
						year += 1;
					}
				}
				Err(e) => {
					return (StatusCode::INTERNAL_SERVER_ERROR, Json(serde_json::json!({"error": e.to_string() })));
				}
			}
		}
		let read_guard = state.scores.read().await;
		let mut total_amounts: HashMap<Address, TournamentScore> = HashMap::new();
		for s in read_guard.iter() {
			if valid_tournament_ids.contains(&s.tournament_id) {
				total_amounts.entry(s.player).and_modify(|existing| {
					existing.card_count += s.card_count;
					existing.timestamp = existing.timestamp.max(s.timestamp);
				}).or_insert_with(|| TournamentScore {
					tournament_id: s.tournament_id,
					player: s.player,
					card_count: s.card_count,
					timestamp: s.timestamp
				});
			}
		}
		let mut leaderboard: Vec<TournamentScore> = total_amounts.into_values().collect();
		leaderboard.sort_by(|a, b| {
			b.card_count.cmp(&a.card_count).then(a.timestamp.cmp(&b.timestamp))
		});
		let ranked_leaderboard: Vec<RankedScore> = leaderboard.into_iter().enumerate().map(|(index, s)| RankedScore {
			rank: index + 1,
			tournament_id: s.tournament_id,
			player: s.player,
			card_count: s.card_count,
			timestamp: s.timestamp,
		}).collect();
		(StatusCode::OK, Json(serde_json::json!(ranked_leaderboard)))
	}
	else {
		(StatusCode::BAD_REQUEST, Json(serde_json::json!({"error": "Bad tournament type" })))
	}
}

async fn new_wallet_handler(State(state): State<SharedScores>) -> impl IntoResponse {
	match generate_wallet(&state.config).await {
		Ok(wallet) => {
			(StatusCode::OK, Json(serde_json::json!({"address": format!("{:#x}", wallet.0), "private_key": wallet.1, "tx_hash": format!("{:#x}", wallet.2)})))
		}
		Err(e) => {
			(StatusCode::INTERNAL_SERVER_ERROR, Json(serde_json::json!({"error": e.to_string() })))
		}
	}
}

async fn transfer_handler(State(state): State<SharedScores>, Json(data): Json<TransferRequest>) -> impl IntoResponse {
	match send_transfer(&state.config, data.from_key, data.to, data.amount).await {
		Ok(transaction_hash) => {
			(StatusCode::OK, Json(serde_json::json!({ "status": "success", "transaction_hash": format!("{:#x}", transaction_hash) })))
		}
		Err(e) => {
			(StatusCode::BAD_REQUEST, Json(serde_json::json!({ "error": e.to_string() })))
		}
	}
}

async fn check_existing_score(state: &SharedScores, tournament_id: u64) -> anyhow::Result<()> {
	let read_guard = state.existing_tournaments.read().await;
	if read_guard.contains(&tournament_id) {
		return Ok(());
	}
	drop(read_guard);
	let initial_scores = get_initial_scores(&state.config, tournament_id).await?;
	let mut scores_vec = state.scores.write().await;
	for i in initial_scores {
		if let Some(existing_score) = scores_vec.iter_mut().find(|u| u.player == i.player && u.tournament_id == i.tournament_id) {
			existing_score.card_count = i.card_count;
			existing_score.timestamp = i.timestamp;
		}
		else {
			scores_vec.push(i.clone());
		}
	}
	drop(scores_vec);
	let mut scores_set = state.existing_tournaments.write().await;
	scores_set.insert(tournament_id);
	Ok(())
}

pub async fn record_score_handler(State(state): State<SharedScores>, Json(data): Json<RecordScoreRequest>) -> impl IntoResponse {
	match get_real_tournament_id(data.tournament_type) {
		Some(real_id) => {
			match check_existing_score(&state, real_id).await {
				Ok(()) => {
					let new_total = {
						let read_guard = state.scores.read().await;
						if let Some(existing_score) = read_guard.iter().find(|u| u.player == data.player && u.tournament_id == real_id) {
							data.card_count + existing_score.card_count as u32
							}
						else {
							data.card_count
							}
					};
					match send_record_score(&state.config, real_id, data.player, new_total).await {
						Ok(transaction_hash) => {
							(StatusCode::OK, Json(serde_json::json!({ "status": "success", "transaction_hash": format!("{:#x}", transaction_hash) })))
						}
						Err(e) => {
							(StatusCode::INTERNAL_SERVER_ERROR, Json(serde_json::json!({ "error": e.to_string() })))
						}
					}
				}
				Err(e) => {
					(StatusCode::INTERNAL_SERVER_ERROR, Json(serde_json::json!({"error": e.to_string() })))
				}
			}
		}
		None => {
			(StatusCode::BAD_REQUEST, Json(serde_json::json!({ "error": "Bad tournament type" })))
		}
	}
}

pub async fn get_current_leaderboard(State(state): State<SharedScores>, Path(tournament_type): Path<u64>) -> impl IntoResponse{
	match get_real_tournament_id(tournament_type) {
		Some(real_id) => {
			match check_existing_score(&state, real_id).await {
				Ok(()) => {
					let mut leaderboard: Vec<TournamentScore> = {
						let read_guard = state.scores.read().await;
						read_guard.iter().filter(|s| s.tournament_id == real_id).cloned().collect()
					};
					leaderboard.sort_by(|a, b| {
						b.card_count.cmp(&a.card_count).then(a.timestamp.cmp(&b.timestamp))
					});
					let ranked_leaderboard: Vec<RankedScore> = leaderboard.into_iter().enumerate().map(|(index, s)| RankedScore {
					rank: index + 1,
					tournament_id: s.tournament_id,
					player: s.player,
					card_count: s.card_count,
					timestamp: s.timestamp,
						}).collect();
					(StatusCode::OK, Json(serde_json::json!(ranked_leaderboard)))
				}
				Err(e) => {
					(StatusCode::INTERNAL_SERVER_ERROR, Json(serde_json::json!({"error": e.to_string() })))
				}
			}

		}
		None => {
			(StatusCode::BAD_REQUEST, Json(serde_json::json!({ "error": "Bad tournament type id" })))
		}
	}
}

pub async fn get_leaderboard(State(state): State<SharedScores>, Path(tournament_id): Path<u64>) -> impl IntoResponse {
	match check_existing_score(&state, tournament_id).await {
		Ok(()) => {
			let mut leaderboard: Vec<TournamentScore> = {
				let read_guard = state.scores.read().await;
				read_guard.iter().filter(|s| s.tournament_id == tournament_id).cloned().collect()
			};
			leaderboard.sort_by(|a, b| {
				b.card_count.cmp(&a.card_count).then(a.timestamp.cmp(&b.timestamp))
			});
			let ranked_leaderboard: Vec<RankedScore> = leaderboard.into_iter().enumerate().map(|(index, s)| RankedScore {
					rank: index + 1,
					tournament_id: s.tournament_id,
					player: s.player,
					card_count: s.card_count,
					timestamp: s.timestamp,
				}).collect();
			(StatusCode::OK, Json(serde_json::json!(ranked_leaderboard)))
		}
		Err(e) => {
			(StatusCode::INTERNAL_SERVER_ERROR, Json(serde_json::json!({"error": e.to_string() })))
		}
	}
}

pub async fn get_balance_handler(State(state): State<SharedScores>, Path(player): Path<Address>) -> impl IntoResponse {
	match get_token_balance(&state.config, player).await {
		Ok(balance) => {
			let tmp_balance = format_ether(balance);
			let real_balance = tmp_balance.trim_end_matches('0').trim_end_matches('.');
			(StatusCode::OK, Json(serde_json::json!({"player": format!("{:#x}", player), "balance": real_balance.to_string() })))
		}
		Err(e) => {
			(StatusCode::INTERNAL_SERVER_ERROR, Json(serde_json::json!({"error": e.to_string() })))
		}
	}
}

pub async fn mint_handler(State(state): State<SharedScores>, Json(data): Json<MintRequest>) -> impl IntoResponse {
	match send_mint(&state.config, data.player, data.amount).await {
		Ok(transaction_hash) => {
			(StatusCode::OK, Json(serde_json::json!({ "status": "success", "transaction_hash": format!("{:#x}", transaction_hash) })))
		}
		Err(e) => {
			(StatusCode::INTERNAL_SERVER_ERROR, Json(serde_json::json!({ "error": e.to_string() })))
		}
	}
}

pub async fn burn_handler(State(state): State<SharedScores>, Json(data): Json<BurnRequest>) -> impl IntoResponse {
	match check_burn_transaction(&state.config, data.tx_hash, data.player, data.amount).await {
		Ok(true) => {
			(StatusCode::OK, Json(serde_json::json!({ "check": "true" })))
		}
		Ok(false) => {
			(StatusCode::BAD_REQUEST, Json(serde_json::json!({ "check": "false" })))
		}
		Err(e) => {
			(StatusCode::INTERNAL_SERVER_ERROR, Json(serde_json::json!({ "error": e.to_string() })))
		}
	}
}

pub async fn ws_handler(ws: WebSocketUpgrade, State(scores): State<SharedScores>) -> impl IntoResponse {
	ws.on_upgrade(|socket| handle_socket(socket, scores))
}

pub async fn handle_socket(mut socket: WebSocket, scores: SharedScores) {
	let mut receiver = scores.transmitter.subscribe();
	while let Ok(event) = receiver.recv().await {
		if let Ok(event_str) = serde_json::to_string(&event) {
			let msg = Message::Text((event_str).into());
			if socket.send(msg).await.is_err() {
				break;
			}
		}
	}
	eprintln!("Failed to connect receiver to transmitter in Event's WebSocket");
}

pub async fn start_server(config: &Config, scores: SharedScores) -> anyhow::Result<()> {
	let app = Router::new()
	.route("/api/leaderboard/{tournament_id}", get(get_leaderboard))
	.route("/api/leaderboard/current/{tournament_type}", get(get_current_leaderboard))
	.route("/api/leaderboard/alltime/{tournament_type}", get(get_all_time_leaderboard))
	.route("/ws/leaderboard", get(ws_handler))
	.route("/api/scores/record", post(record_score_handler))
	.route("/api/token/balance/{player}", get(get_balance_handler))
	.route("/api/token/mint", post(mint_handler))
	.route("/api/token/burn", post(burn_handler))
	.route("/api/token/transfer", post(transfer_handler))
	.route("/api/token/createwallet", post(new_wallet_handler))
	.layer(CorsLayer::permissive())
	.with_state(scores);
	let addr = format!("0.0.0.0:{}", config.server_port);
	let listener = TcpListener::bind(&addr).await?;
	println!("HTTP serv and wsocket launched on {}", addr);
	axum::serve(listener, app).await?;
	Ok(())
}
