import {isEip712BodyForSign} from '../../core/mpc/eip712-sign-request.js';
import {
	isUniswapLimitOrderMultisignTool,
	UNISWAP_V4_BUILD_LIMIT_ORDER_MULTISIGN_TOOL_NAME,
} from './uniswap-limit-order-input.js';

export const HYPERLIQUID_STATIC_EIP712_MULTISIGN_TOOLS = new Set([
	'ctm_hyperliquid_build_update_leverage_multisign',
	'ctm_hyperliquid_build_bridge_withdraw_multisign',
	'ctm_hyperliquid_build_core_to_evm_usdc_multisign',
	'ctm_hyperliquid_build_core_to_evm_hype_multisign',
	'ctm_hyperliquid_build_lend_multisign',
	'ctm_hyperliquid_build_trailing_stop_multisign',
	'ctm_hyperliquid_outcome_build_order_multisign',
	'ctm_hyperliquid_outcome_build_cancel_multisign',
	'ctm_hyperliquid_outcome_build_split_multisign',
	'ctm_hyperliquid_outcome_build_merge_multisign',
	'ctm_hyperliquid_outcome_build_merge_question_multisign',
	'ctm_hyperliquid_outcome_build_negate_multisign',
]);

export const HYPERLIQUID_LIMIT_ORDER_MULTISIGN_TOOL =
	'ctm_hyperliquid_build_limit_order_multisign';

const RYSK_EIP712_MULTISIGN_TOOLS = new Set([
	'ctm_rysk_build_confirm_multisign',
	'ctm_rysk_build_maker_transfer_multisign',
	'ctm_rysk_build_quote_multisign',
]);

const DERIVE_EIP712_MULTISIGN_TOOLS = new Set([
	'ctm_derive_build_place_order_multisign',
	'ctm_derive_build_replace_order_multisign',
	'ctm_derive_build_close_perp_multisign',
	'ctm_derive_build_close_option_multisign',
	'ctm_derive_build_perp_bracket_multisign',
	'ctm_derive_build_perp_protection_multisign',
	'ctm_derive_build_transfer_spot_multisign',
	'ctm_derive_build_withdraw_multisign',
	'ctm_derive_build_set_session_key_multisign',
	'ctm_derive_build_hedge_book_multisign',
	'ctm_derive_build_send_quote_multisign',
	'ctm_derive_build_replace_quote_multisign',
	'ctm_derive_build_execute_quote_multisign',
	'ctm_derive_build_transfer_positions_multisign',
	'ctm_derive_build_block_trade_multisign',
]);

const DERIVE_OWNER_LOGIN_POST_TOOLS = new Set([
	'ctm_derive_build_transfer_spot_multisign',
	'ctm_derive_build_withdraw_multisign',
	'ctm_derive_build_set_session_key_multisign',
	'ctm_derive_build_transfer_positions_multisign',
]);

const PARADEX_STARK_MULTISIGN_TOOLS_PREFIX = 'ctm_paradex_build_';
const PARADEX_DEPOSIT_MULTISIGN_TOOL = 'ctm_paradex_build_deposit_multisign';

function isParadexStarkMultisignTool(toolName: string): boolean {
	return toolName.startsWith(PARADEX_STARK_MULTISIGN_TOOLS_PREFIX) && toolName !== PARADEX_DEPOSIT_MULTISIGN_TOOL;
}

const PARADEX_SNIP12_FOLLOW_UP =
	'Do not call this build tool again. SNIP-12 digest (not EVM tx, no gas): trigger_sign_result without txParams; broadcast_sign_result POSTs the stark signature to Paradex. JWT is cached after auth Execute. Do not store a trading session key.';

const DERIVE_EIP712_FOLLOW_UP =
	'Do not call this build tool again. EIP-712 digest (not EVM tx, no gas): trigger_sign_result without txParams; broadcast_sign_result POSTs the signature to Derive. Login headers are signed at POST time with the login session key. If Derive reports a stale nonce, rebuild. Do not retry the same signature.';

const DERIVE_OWNER_LOGIN_FOLLOW_UP =
	'Do not call this build tool again. EIP-712 digest (not EVM tx, no gas): trigger_sign_result without txParams; broadcast_sign_result POSTs the signature to Derive with a fresh owner login. That login lasts 30 minutes. If it is missing or expired, broadcast ctm_derive_build_owner_login_multisign first, then deliver this request. If Derive reports a stale nonce, rebuild. Do not retry the same signature.';

function deriveEip712FollowUp(toolName: string): string {
	return DERIVE_OWNER_LOGIN_POST_TOOLS.has(toolName) ? DERIVE_OWNER_LOGIN_FOLLOW_UP : DERIVE_EIP712_FOLLOW_UP;
}

const RYSK_EIP712_FOLLOW_UP =
	'Do not call this build tool again. EIP-712 digest (not EVM tx, no gas): trigger_sign_result without txParams; broadcast_sign_result sends the signature to Rysk over the V12 websocket. If Rysk rejects a stale nonce or expiry, rebuild. Do not retry the same signature.';

const HYPERLIQUID_EXCHANGE_EIP712_FOLLOW_UP =
	'Do not call this build tool again. EIP-712 digest (not EVM tx, no gas): trigger_sign_result without txParams; broadcast_sign_result POSTs signature to Hyperliquid /exchange.';

const UNISWAP_LIMIT_ORDER_EIP712_FOLLOW_UP =
	'Do not call this build tool again. EIP-712 digest (not EVM tx, no gas): trigger_sign_result without txParams; broadcast_sign_result POSTs the signed order to Uniswap Trade API /v1/order. If limitPrice or orderDeadline changed, re-quote before building again.';

const HYPERLIQUID_BRACKET_EIP712_FOLLOW_UP =
	`${HYPERLIQUID_EXCHANGE_EIP712_FOLLOW_UP} Bracket uses normalTpsl grouping — if entry price/size or TP/SL triggers change, build a fresh request (do not reuse stale params).`;

const AAVE_V4_PREPARE_ORDER_TOOL = 'ctm_aave_v4_build_prepare_order_multisign';

const AAVE_V4_ORDER_EIP712_FOLLOW_UP =
	'Do not call this build tool again. EIP-712 digest (not EVM tx, no gas): trigger_sign_result without txParams. Then pass the returned quoteId to ctm_aave_v4_build_submit_order_multisign. Do not POST the signature to Hyperliquid.';

export function hyperliquidLimitOrderUsesEip712(input: Record<string, unknown>): boolean {
	const tp = String(input.takeProfitTriggerPxHuman ?? '').trim();
	const sl = String(input.stopLossTriggerPxHuman ?? '').trim();
	const trail = String(input.trailingOffsetHuman ?? '').trim();
	return Boolean(tp || sl || trail);
}

/** True when multisign build must not attach useCustomGas / customGasChainDetails. */
export function shouldStripCustomGasForMultisignBuild(
	toolName: string,
	input: Record<string, unknown> = {},
): boolean {
	if (isUniswapLimitOrderMultisignTool(toolName)) {
		return true;
	}
	if (toolName === AAVE_V4_PREPARE_ORDER_TOOL) {
		return true;
	}
	if (HYPERLIQUID_STATIC_EIP712_MULTISIGN_TOOLS.has(toolName)) {
		return true;
	}
	if (DERIVE_EIP712_MULTISIGN_TOOLS.has(toolName)) {
		return true;
	}
	if (RYSK_EIP712_MULTISIGN_TOOLS.has(toolName)) {
		return true;
	}
	if (isParadexStarkMultisignTool(toolName)) {
		return true;
	}
	if (toolName === HYPERLIQUID_LIMIT_ORDER_MULTISIGN_TOOL) {
		return hyperliquidLimitOrderUsesEip712(input);
	}
	return false;
}

/** EIP-712 sign requests do not use EVM gas at trigger/broadcast. */
export function eip712MultisignEnrichedFields(enriched: {
	keyGen: unknown;
	executorAddress: string;
	chainId: number;
	rpcUrl: string;
	chainDetail: Record<string, unknown>;
}): {
	keyGen: unknown;
	executorAddress: string;
	chainId: number;
	rpcUrl: string;
	chainDetail: Record<string, unknown>;
	useCustomGas: false;
} {
	return {
		keyGen: enriched.keyGen,
		executorAddress: enriched.executorAddress,
		chainId: enriched.chainId,
		rpcUrl: enriched.rpcUrl,
		chainDetail: enriched.chainDetail,
		useCustomGas: false,
	};
}

export function eip712MultisignKeyGenHint(toolName: string): string | undefined {
	if (isUniswapLimitOrderMultisignTool(toolName)) {
		return 'keyGenId is required. Pass keyGenId + chainId 1 + purposeText + fullLimitQuote from a fresh ctm_uniswap_v4_limit_order_quote (re-quote when limitPrice or orderDeadline changes). EIP-712 only — do not pass useCustomGas.';
	}
	if (toolName === AAVE_V4_PREPARE_ORDER_TOOL) {
		return 'keyGenId is required. Pass quoteId from the Aave quote (orderQuoteId). EIP-712 only — do not pass useCustomGas. After signing, pass the new quoteId to ctm_aave_v4_build_submit_order_multisign.';
	}
	if (HYPERLIQUID_STATIC_EIP712_MULTISIGN_TOOLS.has(toolName)) {
		return 'keyGenId is required. EIP-712 only — do not pass useCustomGas or call get_multi_sign_gas_options. trigger_sign_result without txParams; broadcast_sign_result POSTs to Hyperliquid /exchange.';
	}
	if (DERIVE_OWNER_LOGIN_POST_TOOLS.has(toolName)) {
		return 'keyGenId is required. EIP-712 only — do not pass useCustomGas. trigger_sign_result without txParams; broadcast_sign_result POSTs to Derive with a fresh owner login.';
	}
	if (DERIVE_EIP712_MULTISIGN_TOOLS.has(toolName)) {
		return 'keyGenId is required. EIP-712 only — do not pass useCustomGas. trigger_sign_result without txParams; broadcast_sign_result POSTs to Derive. The login session key does not sign the order.';
	}
	if (RYSK_EIP712_MULTISIGN_TOOLS.has(toolName)) {
		return 'keyGenId is required. EIP-712 only — do not pass useCustomGas. trigger_sign_result without txParams; broadcast_sign_result sends the signature to Rysk V12.';
	}
	if (toolName === HYPERLIQUID_LIMIT_ORDER_MULTISIGN_TOOL) {
		return 'keyGenId is required. Plain limit (no TP/SL/trailing): CoreWriter EVM — pass useCustomGas. With takeProfitTriggerPxHuman, stopLossTriggerPxHuman, and/or trailingOffsetHuman: EIP-712 — do not pass useCustomGas.';
	}
	return undefined;
}

export function eip712MultisignFollowUp(
	toolName: string,
	bodyForSign: Record<string, unknown>,
): string | null {
	if (isUniswapLimitOrderMultisignTool(toolName)) {
		return UNISWAP_LIMIT_ORDER_EIP712_FOLLOW_UP;
	}
	if (toolName === AAVE_V4_PREPARE_ORDER_TOOL) {
		return AAVE_V4_ORDER_EIP712_FOLLOW_UP;
	}
	if (HYPERLIQUID_STATIC_EIP712_MULTISIGN_TOOLS.has(toolName)) {
		return HYPERLIQUID_EXCHANGE_EIP712_FOLLOW_UP;
	}
	if (DERIVE_EIP712_MULTISIGN_TOOLS.has(toolName)) {
		return deriveEip712FollowUp(toolName);
	}
	if (RYSK_EIP712_MULTISIGN_TOOLS.has(toolName)) {
		return RYSK_EIP712_FOLLOW_UP;
	}
	if (
		toolName === HYPERLIQUID_LIMIT_ORDER_MULTISIGN_TOOL &&
		isEip712BodyForSign(bodyForSign)
	) {
		return HYPERLIQUID_BRACKET_EIP712_FOLLOW_UP;
	}
	if (toolName.includes('derive') && isEip712BodyForSign(bodyForSign)) {
		return deriveEip712FollowUp(toolName);
	}
	if (isParadexStarkMultisignTool(toolName)) {
		return PARADEX_SNIP12_FOLLOW_UP;
	}
	if (isEip712BodyForSign(bodyForSign)) {
		return HYPERLIQUID_EXCHANGE_EIP712_FOLLOW_UP;
	}
	return null;
}

export function isKnownEip712MultisignTool(toolName: string): boolean {
	return (
		isUniswapLimitOrderMultisignTool(toolName) ||
		toolName === AAVE_V4_PREPARE_ORDER_TOOL ||
		HYPERLIQUID_STATIC_EIP712_MULTISIGN_TOOLS.has(toolName) ||
		DERIVE_EIP712_MULTISIGN_TOOLS.has(toolName) ||
		RYSK_EIP712_MULTISIGN_TOOLS.has(toolName) ||
		isParadexStarkMultisignTool(toolName) ||
		toolName === HYPERLIQUID_LIMIT_ORDER_MULTISIGN_TOOL
	);
}

export {UNISWAP_V4_BUILD_LIMIT_ORDER_MULTISIGN_TOOL_NAME};
