use crate::config::Config;
use crate::structs::{TokenTransaction, RoutescanResponse};
use crate::wallet::refill_avax;
use anyhow::{Context, Result};
use alloy::primitives::{Address, B256, U256};
use alloy::primitives::utils::format_ether;
use alloy::signers::local::PrivateKeySigner;
use alloy::network::EthereumWallet;
use alloy::providers::{ProviderBuilder, Provider};
use alloy::sol;
use chrono::{Utc, Duration};
use chrono_tz::Europe::Paris;

sol! {
	#[sol(rpc)]
	contract MyTokenContract {
		function balanceOf(address account) external view returns (uint256);
		function mint(address to, uint256 amount) external;
		event Transfer(address indexed from, address indexed to, uint256 value);
		function transfer(address to, uint256 amount) external returns (bool);
	}
}

pub async fn send_transfer(config: &Config, from_key: Option<String>, to: Address, amount: U256) -> Result<B256> {
	let private_key = match &from_key {
		Some(key) => key.as_str(),
		None => &config.backend_private_key,
	};
	let signer = private_key.parse::<PrivateKeySigner>().context("Invalid private key")?;
	let from_addr = signer.address();
	let wallet = EthereumWallet::new(signer);
	let rpc_url = config.rpc_http_url.parse().context("Wrong http url format")?;
	let provider = ProviderBuilder::new().wallet(wallet).connect_http(rpc_url);
	if private_key != &config.backend_private_key {
		let avax_balance = provider.get_balance(from_addr).await?;
		let critical_avax_amount = U256::from(2_000_000_000_000_000u64);
		let warning_avax_amount = U256::from(5_000_000_000_000_000u64);
		if avax_balance < critical_avax_amount {
			refill_avax(&config, from_addr, U256::from(20_000_000_000_000_000u64)).await?;
		}
		else if avax_balance < warning_avax_amount {
			let config_clone = config.clone();
			tokio::spawn(async move {
				if let Err(e) = refill_avax(&config_clone, from_addr, U256::from(20_000_000_000_000_000u64)).await {
					eprintln!("AVAX refill failed for {from_addr}: {e}");
				}
			});
		}
	}
	let contract = MyTokenContract::new(config.token_contract_address, provider);
	let pending_tx = contract.transfer(to, amount).send().await.context("Failed to send mint transaction")?;
	let receipt = pending_tx.get_receipt().await.context("Failed to get mint transaction receipt")?;
	Ok(receipt.transaction_hash)
}

pub async fn check_burn_transaction(config: &Config, tx_hash: B256,player: Address, amount: U256) -> Result<bool> {
	let rpc_url = config.rpc_http_url.parse().context("Wrong http url format")?;
	let provider = ProviderBuilder::new().connect_http(rpc_url);
	match provider.get_transaction_receipt(tx_hash).await? {
		Some(receipt) => {
			if receipt.status() {
				for logs in receipt.inner.logs() {
					if logs.address() == config.token_contract_address {
						if let Ok(decoded) = logs.log_decode::<MyTokenContract::Transfer>() {
							let event = decoded.data();
							if event.from == player && event.to == Address::ZERO && event.value == amount {
								return Ok(true);
							}
						}
					}
				}
			}
			return Ok(false);
		}
		None => {
			return Ok(false);
		}
	}
}

pub async fn get_token_balance(config: &Config, player: Address) -> Result<U256> {
	let rpc_url = config.rpc_http_url.parse().context("Wrong http url format")?;
	let provider = ProviderBuilder::new().connect_http(rpc_url);
	let contract = MyTokenContract::new(config.token_contract_address, provider);
	let balance = contract.balanceOf(player).call().await.context("Failed to get player balance")?;
	Ok(balance)
}

pub async fn send_mint(config: &Config, player: Address, amount: U256) -> Result<B256> {
	let signer = config.backend_private_key.parse::<PrivateKeySigner>().context("Invalid backend private key")?;
	let wallet = EthereumWallet::new(signer);
	let rpc_url = config.rpc_http_url.parse().context("Wrong http url format")?;
	let provider = ProviderBuilder::new().wallet(wallet).connect_http(rpc_url);
	let contract = MyTokenContract::new(config.token_contract_address, provider);
	let pending_tx = contract.mint(player, amount).send().await.context("Failed to send mint transaction")?;
	let receipt = pending_tx.get_receipt().await.context("Failed to get mint transaction receipt")?;
	Ok(receipt.transaction_hash)
}

pub async fn get_token_transactions(config: &Config, player: Address, nb_days: u64) -> Result<Vec<TokenTransaction>> {
	let today = Utc::now().with_timezone(&Paris).date_naive();
	let start_date = today - Duration::days(nb_days.saturating_sub(1) as i64);
	let start_date_time = start_date
	.and_hms_opt(0, 0, 0)
	.context("Invalid time")?
	.and_local_timezone(Paris)
	.single()
	.context("Invalid timezone")?;
	let time_limit = start_date_time.timestamp().max(0) as u64;
	let mut tkn_vec: Vec<TokenTransaction> = Vec::new();
	let mut page: u64 = 1;
	loop {
		let routescan_url = format!("https://api.routescan.io/v2/network/testnet/evm/43113/etherscan/api?module=account&action=tokentx&contractaddress={:#x}&address={:#x}&sort=desc&page={}&offset=1000", config.token_contract_address, player, page);
		let response = reqwest::get(&routescan_url).await.context("Failed to call Routescan")?.error_for_status()?;
		let data = response.json::<RoutescanResponse>().await.context("Failed to parse Routescan repsonse")?;
		let nb_results = data.result.len();
		let mut reached_limit = false;
		for tx in data.result {
			let timestamp = tx.timestamp.parse::<u64>().context("Invalid timestamp")?;
			if timestamp < time_limit {
				reached_limit = true;
				break;
			}
			let amount = tx.value.parse::<U256>().context("Invalid value")?;
			let tmp_amount = format_ether(amount);
			let mut real_amount = tmp_amount.trim_end_matches('0').trim_end_matches('.');
			if real_amount.is_empty() {
				real_amount = "0";
			}
			let tx_type = {
				if tx.from == player {
					1
				}
				else {
					2
				}
			};
			let transaction = TokenTransaction {
				tx_hash: tx.hash,
				tx_type: tx_type,
				amount: real_amount.to_string(),
				timestamp: timestamp,
			};
			tkn_vec.push(transaction);
		}
		if reached_limit == true || nb_results < 1000 {
			break;
		}
		page += 1;
	}
	Ok(tkn_vec)
}
