use crate::config::Config;
use crate::structs::{TournamentScore, BlockchainEvent, RecordScoreRequest, MintRequest, BurnRequest, TransferRequest, RankedScore, RefillRequest, AllRanks};
use crate::leaderboard::{send_record_score, get_initial_scores};
use crate::token::{get_token_balance, send_mint, check_burn_transaction, send_transfer, get_token_transactions};
use crate::wallet::{generate_wallet, check_and_refill_avax, send_wallet_status};
use alloy::providers::DynProvider;
use alloy::primitives::{Address, utils::format_ether, utils::parse_ether};
use alloy::signers::local::PrivateKeySigner;
use anyhow::Context;
use axum::http::StatusCode;
use axum::extract::{State, ws::WebSocket, ws::WebSocketUpgrade, Path};
use axum::extract::ws::Message;
use axum::{Json, Router};
use axum::response::IntoResponse;
use axum::routing::{get, post};
use chrono::{Datelike, Utc};
use std::sync::Arc;
use std::collections::{HashSet, HashMap};
use std::time::Duration;
use tokio::sync::{broadcast, RwLock};
use tokio::net::TcpListener;
use tower_http::cors::CorsLayer;

#[derive(Clone)]
pub struct SharedScores {
	pub scores: Arc<RwLock<Vec<TournamentScore>>>,
	pub config: Arc<Config>,
	pub transmitter: broadcast::Sender<BlockchainEvent>,
	pub existing_tournaments: Arc<RwLock<HashSet<u64>>>,
	pub http_client: reqwest::Client,
	pub connected_wallets: Arc<RwLock<HashMap<Address, usize>>>,
	pub backend_provider: DynProvider,
}

fn sort_and_rank_leaderboard(mut leaderboard: Vec<TournamentScore>) -> Vec<RankedScore> {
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
	ranked_leaderboard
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

fn get_player_rank(leaderboard: Vec<RankedScore>, player: Address) -> usize {
	for i in leaderboard.iter() {
		if i.player == player {
			return i.rank;
		}
	}
	0
}

async fn get_transactions_handler(State(state): State<SharedScores>, Path(data): Path<(Address, u64)>) -> impl IntoResponse {
	match get_token_transactions(&state.config, data.0, data.1).await {
		Ok(transac_vec) => {
			(StatusCode::OK, Json(serde_json::json!(transac_vec)))
		}
		Err(e) => {
			(StatusCode::INTERNAL_SERVER_ERROR, Json(serde_json::json!({"error": e.to_string() })))
		}
	}
}

async fn rank_handler(State(state): State<SharedScores>, Path(player): Path<Address>) -> impl IntoResponse {
	if let Ok(buy_lb) = create_current_leaderboard(&state, 1).await {
		let buy_rank = get_player_rank(buy_lb, player);
		if let Ok(sell_lb) = create_current_leaderboard(&state, 2).await {
			let sell_rank = get_player_rank(sell_lb, player);
			if let Ok(buy_lb_oot) = create_all_time_leaderboard(&state, 1).await {
				let buy_rank_oot = get_player_rank(buy_lb_oot, player);
				if let Ok(sell_lb_oot) = create_all_time_leaderboard(&state, 2).await {
					let sell_rank_oot = get_player_rank(sell_lb_oot, player);
					let rank_struct = AllRanks {
						buy_rank,
						sell_rank,
						buy_rank_oot,
						sell_rank_oot,
					};
					return (StatusCode::OK, Json(serde_json::json!(rank_struct)));
				}
			}
		}
	}
	(StatusCode::INTERNAL_SERVER_ERROR, Json(serde_json::json!({"error": "Failed to get leaderboards"})))
}

async fn ping_handler(State(state): State<SharedScores>) -> impl IntoResponse {
	if let Ok(signer) = state.config.backend_private_key.parse::<PrivateKeySigner>().context("Invalid backend private key") {
		let back_addr = signer.address();
		let min_amount = parse_ether("10000").expect("valid ether amount");
		let refill_amount = parse_ether("100000").expect("valid ether amount");
		match get_token_balance(&state.config, back_addr).await {
			Ok(balance) => {
				if balance < min_amount {
					let config = state.config.clone();
					tokio::spawn(async move {
						if let Err(e) = send_mint(&config, back_addr, refill_amount, &state.backend_provider).await{
							eprintln!("Mint for back addr failed: {e}");
						}
					});
				}
				(StatusCode::OK, Json(serde_json::json!({"status": "ok"})))
			}
			Err(e) => {
				return (StatusCode::INTERNAL_SERVER_ERROR, Json(serde_json::json!({ "error": e.to_string() })));
			}
		}

	}
	else {
		return (StatusCode::INTERNAL_SERVER_ERROR, Json(serde_json::json!({ "error": "Invalid backend private key" })));
	}
}

async fn refill_handler(State(state): State<SharedScores>, Json(data): Json<RefillRequest>) -> impl IntoResponse {
	match check_and_refill_avax(&state.config, data.player, &state.backend_provider).await {
		Ok(Some(tx_hash)) => {
			(StatusCode::OK, Json(serde_json::json!({"refilled": true, "tx_hash": tx_hash})))
		}
		Ok(None) => {
			(StatusCode::OK, Json(serde_json::json!({"refilled": false})))
		}
		Err(e) => {
			(StatusCode::INTERNAL_SERVER_ERROR, Json(serde_json::json!({"error": e.to_string()})))
		}
	}
}

async fn create_all_time_leaderboard(state: &SharedScores, tournament_type: u64) -> anyhow::Result<Vec<RankedScore>> {
	let mut valid_tournament_ids: Vec<u64> = Vec::new();
	let mut year = 2026;
	let mut month = 11;
	let current_year = Utc::now().year();
	let current_month = Utc::now().month();
	while year < current_year || (year == current_year && month <= current_month) {
		let id = (month as u64 * 10000 + year as u64) * 10 + tournament_type;
		match check_existing_score(state, id).await {
			Ok(()) => {
				valid_tournament_ids.push(id);
				month += 1;
				if month > 12 {
					month = 1;
					year += 1;
				}
			}
			Err(e) => {
				return Err(e);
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
				timestamp: s.timestamp,
			});
		}
	}
	Ok(sort_and_rank_leaderboard(total_amounts.into_values().collect()))
}

async fn get_all_time_leaderboard(State(state): State<SharedScores>, Path(tournament_type): Path<u64>) -> impl IntoResponse {
	if tournament_type != 1 && tournament_type != 2 {
		return (StatusCode::BAD_REQUEST, Json(serde_json::json!({"error": "Bad tournament type" })));
	}
	match create_all_time_leaderboard(&state, tournament_type).await {
		Ok(leaderboard) => {
			(StatusCode::OK, Json(serde_json::json!(leaderboard)))
		}
		Err(e) => {
			(StatusCode::INTERNAL_SERVER_ERROR, Json(serde_json::json!({"error": e.to_string() })))
		}
	}
}

async fn new_wallet_handler(State(state): State<SharedScores>) -> impl IntoResponse {
	match generate_wallet(&state.config, &state.backend_provider).await {
		Ok(wallet) => {
			(StatusCode::OK, Json(serde_json::json!({"address": format!("{:#x}", wallet.0), "private_key": wallet.1, "tx_hash": format!("{:#x}", wallet.2)})))
		}
		Err(e) => {
			(StatusCode::INTERNAL_SERVER_ERROR, Json(serde_json::json!({"error": e.to_string() })))
		}
	}
}

async fn transfer_handler(State(state): State<SharedScores>, Json(data): Json<TransferRequest>) -> impl IntoResponse {
	match send_transfer(&state.config, data.from_key, data.to, data.amount, &state.backend_provider).await {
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
	match check_existing_score(&state, data.tournament_id).await {
		Ok(()) => {
			let new_total = {
				let read_guard = state.scores.read().await;
				if let Some(existing_score) = read_guard.iter().find(|u| u.player == data.player && u.tournament_id == data.tournament_id) {
					data.card_count + existing_score.card_count as u32
					}
				else {
					data.card_count
					}
			};
			match send_record_score(&state.config, data.tournament_id, data.player, new_total, &state.backend_provider).await {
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

async fn create_current_leaderboard(state: &SharedScores, tournament_type: u64) -> anyhow::Result<Vec<RankedScore>> {
	let real_id = get_real_tournament_id(tournament_type).context("Bad tournament type")?;
	check_existing_score(state, real_id).await?;
	let leaderboard: Vec<TournamentScore> = {
		let read_guard = state.scores.read().await;
		read_guard.iter().filter(|s| s.tournament_id == real_id).cloned().collect()
	};
	Ok(sort_and_rank_leaderboard(leaderboard))
}

pub async fn get_current_leaderboard(State(state): State<SharedScores>, Path(tournament_type): Path<u64>) -> impl IntoResponse{
	if tournament_type != 1 && tournament_type != 2 {
		return (StatusCode::BAD_REQUEST, Json(serde_json::json!({"error": "Bad tournament type" })));
	}
	match create_current_leaderboard(&state, tournament_type).await {
		Ok(leaderboard) => {
			(StatusCode::OK, Json(serde_json::json!(leaderboard)))
		}
		Err(e) => {
			(StatusCode::INTERNAL_SERVER_ERROR, Json(serde_json::json!({ "error": e.to_string() })))
		}
	}
}

pub async fn get_leaderboard(State(state): State<SharedScores>, Path(tournament_id): Path<u64>) -> impl IntoResponse {
	match check_existing_score(&state, tournament_id).await {
		Ok(()) => {
			let leaderboard: Vec<TournamentScore> = {
				let read_guard = state.scores.read().await;
				read_guard.iter().filter(|s| s.tournament_id == tournament_id).cloned().collect()
			};
			let ranked_leaderboard = sort_and_rank_leaderboard(leaderboard);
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
	match send_mint(&state.config, data.player, data.amount, &state.backend_provider).await {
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

pub async fn leaderboard_ws_handler(ws: WebSocketUpgrade, State(scores): State<SharedScores>) -> impl IntoResponse {
	ws.on_upgrade(|socket| handle_leaderboard_socket(socket, scores))
}

pub async fn wallet_ws_handler(ws: WebSocketUpgrade, State(state): State<SharedScores>, Path(player): Path<Address>) -> impl IntoResponse {
	ws.on_upgrade(move |socket| handle_wallet_socket(socket, state, player))
}

pub async fn wallet_ws_handler_loop(mut socket: WebSocket, state: &SharedScores, player: Address) {
	let mut ping_delay = tokio::time::interval(Duration::from_secs(30));
	let mut receiver = state.transmitter.subscribe();
	match get_token_balance(&state.config, player).await {
		Ok(balance) => {
			let tmp_balance = format_ether(balance);
			let real_balance = tmp_balance.trim_end_matches('0').trim_end_matches('.');
			let msg_tmp = serde_json::json!({"player": format!("{:#x}", player), "balance": real_balance.to_string() }).to_string();
			let msg = Message::Text((msg_tmp).into());
			if socket.send(msg).await.is_err() {
				return;
			}
		}
		Err(e) => {
			let msg_tmp = serde_json::json!({"error": e.to_string() }).to_string();
			let msg = Message::Text((msg_tmp).into());
			if socket.send(msg).await.is_err() {
				return;
			}
		}
	}
	ping_delay.tick().await;
	loop {
		tokio::select! {
			res = receiver.recv() => {
				match res {
					Ok(BlockchainEvent::WalletTransactions{from, to}) => {
						if from == player || to == player {
							match get_token_balance(&state.config, player).await {
								Ok(balance) => {
									let tmp_balance = format_ether(balance);
									let real_balance = tmp_balance.trim_end_matches('0').trim_end_matches('.');
									let msg_tmp = serde_json::json!({"player": format!("{:#x}", player), "balance": real_balance.to_string() }).to_string();
									let msg = Message::Text((msg_tmp).into());
									if socket.send(msg).await.is_err() {
										break;
									}
								}
								Err(e) => {
									let msg_tmp = serde_json::json!({"error": e.to_string() }).to_string();
									let msg = Message::Text((msg_tmp).into());
									if socket.send(msg).await.is_err() {
										break;
									}
								}
							}
						}
					}
					Ok(BlockchainEvent::ScoreRecorded(_)) => {}
					Err(tokio::sync::broadcast::error::RecvError::Lagged(_)) => {
						match get_token_balance(&state.config, player).await {
							Ok(balance) => {
								let tmp_balance = format_ether(balance);
								let real_balance = tmp_balance.trim_end_matches('0').trim_end_matches('.');
								let msg_tmp = serde_json::json!({"player": format!("{:#x}", player), "balance": real_balance.to_string() }).to_string();
								let msg = Message::Text((msg_tmp).into());
								if socket.send(msg).await.is_err() {
									break;
								}
							}
							Err(e) => {
								let msg_tmp = serde_json::json!({"error": e.to_string() }).to_string();
								let msg = Message::Text((msg_tmp).into());
								if socket.send(msg).await.is_err() {
									break;
								}
							}
						}
					}
					Err(tokio::sync::broadcast::error::RecvError::Closed) => {
							break;
					}
				}
			}
			msg = socket.recv() => {
				match msg {
					None | Some(Err(_)) | Some(Ok(Message::Close(_))) => {
						break;
					}
					Some(Ok(_)) => {}
				}
			}
			_ = ping_delay.tick() => {
				if socket.send(Message::Ping(Vec::new().into())).await.is_err() {
					break;
				}
			}
		}
	}
}

pub async fn handle_wallet_socket(socket: WebSocket, state: SharedScores, player: Address) {
	let mut write_guard = state.connected_wallets.write().await;
	let count = *write_guard.entry(player).and_modify(|c| *c += 1).or_insert(1);
	drop(write_guard);
	if count == 1 {
		send_wallet_status(&state, player, true).await;
	}
	wallet_ws_handler_loop(socket, &state, player).await;
	let mut write_guard = state.connected_wallets.write().await;
	let mut is_connected = true;
	if let Some(c) = write_guard.get_mut(&player) {
		*c = c.saturating_sub(1);
		if *c == 0 {
			write_guard.remove(&player);
			is_connected = false;
		}
	}
	drop(write_guard);
	if is_connected == false {
		send_wallet_status(&state, player, false).await;
	}
}

pub async fn handle_leaderboard_socket(mut socket: WebSocket, scores: SharedScores) {
	let mut receiver = scores.transmitter.subscribe();
	while let Ok(event) = receiver.recv().await {
		if let BlockchainEvent::ScoreRecorded(_) = &event {
			if let Ok(event_str) = serde_json::to_string(&event) {
				let msg = Message::Text((event_str).into());
				if socket.send(msg).await.is_err() {
					break;
				}
			}
		}
	}
	// eprintln!("Failed to connect receiver to transmitter in Event's WebSocket");
}

pub async fn start_server(config: &Config, scores: SharedScores) -> anyhow::Result<()> {
	let app = Router::new()
	.route("/api/leaderboard/{tournament_id}", get(get_leaderboard))
	.route("/api/leaderboard/current/{tournament_type}", get(get_current_leaderboard))
	.route("/api/leaderboard/alltime/{tournament_type}", get(get_all_time_leaderboard))
	.route("/api/leaderboard/ws", get(leaderboard_ws_handler))
	.route("/api/leaderboard/rank/{player}", get(rank_handler))
	.route("/api/scores/record", post(record_score_handler))
	.route("/api/token/balance/{player}", get(get_balance_handler))
	.route("/api/token/mint", post(mint_handler))
	.route("/api/token/burn", post(burn_handler))
	.route("/api/token/transfer", post(transfer_handler))
	.route("/api/token/createwallet", post(new_wallet_handler))
	.route("/api/token/avaxcheck", post(refill_handler))
	.route("/api/token/transactions/{player}/{nb_days}", get(get_transactions_handler))
	.route("/api/token/wallet/ws/{player}", get(wallet_ws_handler))
	.route("/api/blockchain/backend/ping", get(ping_handler))
	.layer(CorsLayer::permissive())
	.with_state(scores);
	let addr = format!("0.0.0.0:{}", config.server_port);
	let listener = TcpListener::bind(&addr).await?;
	println!("HTTP serv and wsocket launched on {}", addr);
	axum::serve(listener, app).await?;
	Ok(())
}
