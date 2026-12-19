use crate::config::Config;
use crate::structs::TokenTransaction;
use crate::wallet::refill_avax;
use anyhow::{Context, Result};
use alloy::primitives::{Address, B256, U256};
use alloy::signers::local::PrivateKeySigner;
use alloy::network::EthereumWallet;
use alloy::providers::{ProviderBuilder, Provider};
use alloy::rpc::types::eth::{Filter, Log};
use alloy::sol;
use chrono::Utc;
use std::collections::HashSet;
use std::collections::HashMap;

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
	let current_time = Utc::now().timestamp().max(0) as u64;
	let time_limit = current_time.saturating_sub(nb_days * 86400);
	let rpc_url = config.rpc_http_url.parse().context("Wrong http url format")?;
	let provider = ProviderBuilder::new().connect_http(rpc_url);
	let mut to_block = provider.get_block_number().await?;
	let mut from_block = to_block.saturating_sub(1999).max(config.tkn_first_blk);

	let mut vec: Vec<Log> = Vec::new();
	let mut set: HashSet<(u64, u64)> = HashSet::new();
	let mut timestamps: HashMap<u64, u64> = HashMap::new();
	while from_block >= config.tkn_first_blk {
		let from_filter = Filter::new().address(config.token_contract_address).event("Transfer(address,address,uint256)").from_block(from_block).to_block(to_block).topic1(player.into_word());
		let to_filter = Filter::new().address(config.token_contract_address).event("Transfer(address,address,uint256)").from_block(from_block).to_block(to_block).topic2(player.into_word());
		let (get_log_from, mut get_log_to) = tokio::try_join!(provider.get_logs(&from_filter), provider.get_logs(&to_filter))?;
		let mut logs = get_log_from;
		let mut limit_reached: bool = false;
		logs.append(&mut get_log_to);
		logs.sort_by(|a, b| b.block_number.cmp(&a.block_number).then(b.log_index.cmp(&a.log_index)));
		for log in logs {
			if let (Some(blk_nb), Some(log_idx)) = (log.block_number, log.log_index){
				if set.insert((blk_nb, log_idx)) {
					let block_timestamp = {
						if let Some(block_timestamp) = log.block_timestamp {
							timestamps.insert(blk_nb, block_timestamp);
							block_timestamp
						}
						else if let Some(block_timestamp) = timestamps.get(&blk_nb){
							*block_timestamp
						}
						else {
							let block = provider.get_block_by_number(blk_nb.into()).await?.context("Block not found")?;
							let block_timestamp = block.header.timestamp;
							timestamps.insert(blk_nb, block_timestamp);
							block_timestamp
						}
					};
					if block_timestamp < time_limit {
						limit_reached = true;
						break;
					}
					vec.push(log);
				}
			}
		}
		if limit_reached == true{
			break;
		}
		if from_block <= config.tkn_first_blk {
			break;
		}
		if let Some(current_from_block) = provider.get_block_by_number(from_block.into()).await? {
			let timestamp_from_block = current_from_block.header.timestamp;
			if timestamp_from_block < time_limit {
				break;
			}
		}
		to_block = from_block - 1;
		from_block = to_block.saturating_sub(1999).max(config.tkn_first_blk);
	}
	let mut tkn_vec: Vec<TokenTransaction> = Vec::new();
	for log in vec {
		let tx_hash = log.transaction_hash.context("Tx hash not found")?;
		let blk_nb = log.block_number.context("Block number not found")?;
		let timestamp = *timestamps.get(&blk_nb).context("Timestamp not found")?;
		if let Ok(decoded) = log.log_decode::<MyTokenContract::Transfer>() {
			let data_log = decoded.inner.data;
			let amount = data_log.value;
			let tx_type = {
				if data_log.from == player {
					1
				}
				else {
					2
				}
			};
			let transaction = TokenTransaction {
				tx_hash: tx_hash,
				tx_type: tx_type,
				amount: amount,
				timestamp: timestamp,
			};
			tkn_vec.push(transaction);
		}
	}
	Ok(tkn_vec)
}
