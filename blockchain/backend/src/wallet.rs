use crate::config::Config;
use crate::server::SharedScores;
use alloy::providers::DynProvider;
use alloy::rpc::types::TransactionRequest;
use alloy::primitives::{B256, U256, Address};
use alloy::signers::local::PrivateKeySigner;
use alloy::providers::{ProviderBuilder, Provider};
use anyhow::{Context, Result};

pub async fn generate_wallet(config: &Config, backend_provider: &DynProvider) -> Result<(Address, String, B256)> {
	let new_account = PrivateKeySigner::random();
	let address = new_account.address();
	let private_key = format!("{:#x}", new_account.to_bytes());
	let tx_hash = refill_avax(&config, address, U256::from(50_000_000_000_000_000u64), backend_provider).await?;
	Ok((address, private_key, tx_hash))
}

pub async fn refill_avax(config: &Config, to: Address, value: U256, backend_provider: &DynProvider) -> Result<B256> {
	let provider = backend_provider.clone();
	let transaction = TransactionRequest::default().to(to).value(value);
	let pending_transac = provider.send_transaction(transaction).await?;
	let receipt = pending_transac.get_receipt().await?;
	Ok(receipt.transaction_hash)
}

pub async fn check_and_refill_avax(config: &Config, player: Address, backend_provider: &DynProvider) -> Result<Option<B256>> {
	let rpc_url = config.rpc_http_url.parse().context("Wrong http url format")?;
	let provider = ProviderBuilder::new().connect_http(rpc_url);
	let balance = provider.get_balance(player).await?;
	if balance < U256::from(5_000_000_000_000_000u64) {
		let tx_hash = refill_avax(&config, player, U256::from(20_000_000_000_000_000u64), backend_provider).await?;
				Ok(Some(tx_hash))
	}
	else {
		Ok(None)
	}
}

pub async fn send_wallet_status(state: &SharedScores, player: Address, is_connected: bool) {
	let backend_url = format!("{}/api/v1/profile/connected", state.config.python_backend_url);
	let player_addr = format!("{:#x}", player);
	match state.http_client.get(&backend_url).query(&[("wallet", player_addr.as_str()), ("is_connected", &is_connected.to_string())]).header("Shared-Backend-Key", &state.config.backend_shared_key).send().await {
		Ok(query) => {
			match query.error_for_status() {
				Ok(_) => {}
				Err(e) => {
					eprintln!("{e}");
				}
			}
		}
		Err(e) => {
			eprintln!("{e}");
		}
	}
}
