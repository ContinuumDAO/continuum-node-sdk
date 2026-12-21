import type {NodeSdkConfig} from '../../config/schema.js';
import {fetchKeyGenResult} from '../../core/keygen.js';
import {parseKeyGenRequestId} from '../../core/keygen-id.js';
import type {SdkResult} from '../../core/result.js';

const PARADEX_ACCOUNT_TOOLS = new Set([
	'ctm_paradex_fetch_account',
	'ctm_paradex_fetch_balances',
	'ctm_paradex_fetch_positions',
	'ctm_paradex_fetch_open_orders',
	'ctm_paradex_fetch_fills',
	'ctm_paradex_fetch_open_context',
	'ctm_paradex_fetch_orders_history',
	'ctm_paradex_fetch_order',
	'ctm_paradex_fetch_transfers',
	'ctm_paradex_fetch_transactions',
	'ctm_paradex_fetch_funding_payments',
	'ctm_paradex_fetch_liquidations',
	'ctm_paradex_fetch_account_history',
	'ctm_paradex_fetch_account_margin',
	'ctm_paradex_fetch_tradebusts',
	'ctm_paradex_cancel_order',
	'ctm_paradex_cancel_all',
	'ctm_paradex_resolve_account',
]);

export function isParadexAccountTool(toolName: string): boolean {
	return PARADEX_ACCOUNT_TOOLS.has(toolName);
}

/** Fill starkPubKey from a stark KeyGen when the agent passed keyGenId. */
export async function adaptParadexAccountMcpInput(
	config: NodeSdkConfig,
	toolName: string,
	input: Record<string, unknown>,
): Promise<SdkResult<Record<string, unknown>>> {
	if (!isParadexAccountTool(toolName)) {
		return {ok: true, data: input};
	}
	const adapted: Record<string, unknown> = {...input};
	if (typeof adapted.starkPubKey === 'string' && adapted.starkPubKey.trim()) {
		return {ok: true, data: adapted};
	}
	const keyGenIdRaw = typeof adapted.keyGenId === 'string' ? adapted.keyGenId.trim() : '';
	if (!keyGenIdRaw) {
		return {ok: true, data: adapted};
	}
	const keyGenIdParsed = parseKeyGenRequestId(keyGenIdRaw);
	if (!keyGenIdParsed.ok) return keyGenIdParsed;
	const kg = await fetchKeyGenResult(config, keyGenIdParsed.data);
	if (!kg.ok) return kg;
	const pubkeyhex = String(kg.data.pubkeyhex ?? '').trim();
	if (!pubkeyhex) {
		return {ok: false, reason: 'stark KeyGen result missing pubkeyhex.'};
	}
	adapted.starkPubKey = pubkeyhex;
	return {ok: true, data: adapted};
}
