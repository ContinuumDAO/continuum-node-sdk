/**
 * Continuum MCP metadata for external agent hosts (e.g. mpc-auth) that auto-call tools
 * without an LLM activate_tool_group step. Keep in sync via dist/agent-host-catalog.json.
 */
import {getMcpToolDefinitions} from '@continuumdao/ctm-mpc-defi/agent';
import {
	classifyDefiToolPack,
	defiProtocolPackGroupId,
	GROUP_ACTIVATE_ALIASES,
	GROUP_DESCRIPTIONS,
	GROUP_SEARCH_TAGS,
	isChartFamilyGroupId,
	resolveToolGroupId,
	stripMcpToolServerPrefix,
	TOOL_GROUP_BY_NAME,
	TOOL_SEARCH_TAGS,
	type DefiProtocolPack,
} from './deferred/tool-group-map.js';

/** Catalog/chart tools with strict empty or non-OHLCV input — hosts must not inject toolResult. */
export const CONTINUUM_TOOLS_WITHOUT_OHLCV_SESSION_BIND = [
	'list_chart_analysis_options',
	'list_chart_customization_options',
	'list_ohlcv_sources',
	'list_trade_ideas',
] as const;

/** Destructive node_database tools that require interactive operator approval on the agent host. */
export const CONTINUUM_OPERATOR_APPROVAL_TOOL_NAMES = [
	'restore_database',
	'remove_bootstrap_key',
] as const;

export const CONTINUUM_BUILD_TRADE_TOOL_NAMES = [
	'build_trade_from_trade_idea',
	'build_trade_from_chart_pattern',
	'build_trade_from_candlestick',
	'build_trade_from_key_levels',
	'build_trade_from_momentum',
	'build_trade_from_divergence',
	'submit_trade_from_consensus',
] as const;

/** UI / build_trade protocolId → load_defi_protocol / activate_tool_group defi bundle id. */
export const TRADE_BUILD_PROTOCOL_TO_DEFI_PROTOCOL_ID: Record<string, string> = {
	hyperliquid: 'hyperliquid',
	arcus: 'arcus',
	gmx: 'gmx',
	uniswap: 'uniswap-v4',
	derive: 'derive',
	paradex: 'paradex',
};

export const TRADE_BUILD_PROTOCOL_IDS = ['hyperliquid', 'arcus', 'gmx', 'uniswap', 'derive', 'paradex'] as const;

/** UI trade-build protocolId → defi pack to auto-activate (default trading; Uniswap v4 uses swaps). */
export const TRADE_BUILD_PROTOCOL_TO_DEFI_PACK: Record<string, DefiProtocolPack> = {
	hyperliquid: 'orders',
	arcus: 'orders',
	gmx: 'perps',
	uniswap: 'swaps',
	derive: 'orders',
	paradex: 'orders',
};

/**
 * Host meta tools that only mutate visibility bookkeeping — do not treat these as
 * "unknown tool → auto-activate its catalog group" recovery targets.
 * load_defi_protocol is intentionally omitted: defi_discovery is no longer default-pinned,
 * so calling load_defi_protocol must be allowed to expand that group into the LLM filter.
 */
export const CONTINUUM_DISCOVERY_EXPANSION_TOOL_NAMES = [
	'activate_tool_group',
	'deactivate_tool_group',
] as const;

const withoutOhlcvBind = new Set<string>(CONTINUUM_TOOLS_WITHOUT_OHLCV_SESSION_BIND);
const buildTradeTools = new Set<string>(CONTINUUM_BUILD_TRADE_TOOL_NAMES);
const discoveryExpansion = new Set<string>(CONTINUUM_DISCOVERY_EXPANSION_TOOL_NAMES);

export function continuumBareToolName(llmOrBareName: string): string {
	return stripMcpToolServerPrefix(llmOrBareName.trim());
}

export function continuumToolGroupId(toolName: string): string {
	const bare = continuumBareToolName(toolName);
	if (TOOL_GROUP_BY_NAME[bare]) {
		return TOOL_GROUP_BY_NAME[bare];
	}
	if (bare.startsWith('ctm_')) {
		// Protocol id is encoded in tool names as ctm_<protocol>_… — prefer catalog map from build.
		return resolveToolGroupId(bare);
	}
	return resolveToolGroupId(bare);
}

export function continuumToolNeedsOhlcvSessionBind(toolName: string): boolean {
	const bare = continuumBareToolName(toolName);
	if (withoutOhlcvBind.has(bare)) {
		return false;
	}
	return isChartFamilyGroupId(continuumToolGroupId(bare));
}

export function continuumToolNeedsDeferredAutoActivate(toolName: string): boolean {
	const bare = continuumBareToolName(toolName);
	if (discoveryExpansion.has(bare)) {
		return false;
	}
	return isChartFamilyGroupId(continuumToolGroupId(bare));
}

export function tradeBuildProtocolToDefiProtocolId(protocolId: string): string {
	const key = protocolId.trim().toLowerCase();
	return TRADE_BUILD_PROTOCOL_TO_DEFI_PROTOCOL_ID[key] ?? key;
}

/** Trade-build auto-activate pack: Uniswap v4 uses swaps; other protocols use trading. */
export function tradeBuildDefiPack(protocolId: string): DefiProtocolPack {
	const key = protocolId.trim().toLowerCase();
	return TRADE_BUILD_PROTOCOL_TO_DEFI_PACK[key] ?? 'trading';
}

export function activateGroupIdsForContinuumTool(
	toolName: string,
	options?: {tradeBuildProtocolId?: string},
): string[] {
	const bare = continuumBareToolName(toolName);
	const out: string[] = [];
	const group = continuumToolGroupId(bare);
	if (group && group !== 'unknown' && group !== 'discovery') {
		out.push(group);
	}
	if (buildTradeTools.has(bare) && options?.tradeBuildProtocolId?.trim()) {
		const defiId = tradeBuildProtocolToDefiProtocolId(options.tradeBuildProtocolId);
		if (defiId) {
			out.push(
				defiProtocolPackGroupId(
					defiId,
					tradeBuildDefiPack(options.tradeBuildProtocolId.trim()),
				),
			);
			out.push(defiProtocolPackGroupId(defiId, 'market-data'));
		}
	}
	return [...new Set(out)];
}

/** Build static + DeFi ctm_* tool → pack group map for host filtering. */
export function buildToolGroupByNameWithDefi(): Record<string, string> {
	const out: Record<string, string> = {...TOOL_GROUP_BY_NAME};
	for (const tool of getMcpToolDefinitions()) {
		if (tool.protocolId === 'prediction-markets') {
			out[tool.name] = TOOL_GROUP_BY_NAME[tool.name] ?? 'prediction_markets';
			continue;
		}
		out[tool.name] = defiProtocolPackGroupId(
			tool.protocolId,
			classifyDefiToolPack(tool.name),
		);
	}
	return out;
}

export type AgentHostCatalogJson = {
	version: number;
	toolGroupByName: Record<string, string>;
	toolsWithoutOhlcvSessionBind: string[];
	buildTradeToolNames: string[];
	tradeBuildProtocolIds: string[];
	tradeBuildProtocolToDefiProtocolId: Record<string, string>;
	/** Trade-build UI protocol → defi pack id segment (e.g. uniswap → swaps). */
	tradeBuildProtocolToDefiPack: Record<string, string>;
	discoveryExpansionToolNames: string[];
	/** Per-group keyword tags for host-side (non-LLM) catalog search — mirrors DeferredToolSession.searchTools. */
	groupSearchTags: Record<string, string[]>;
	/** Per-tool keyword tags layered on top of groupSearchTags for host-side catalog search. */
	toolSearchTags: Record<string, string[]>;
	/** activate_tool_group aliases (e.g. chart → chart:core). */
	groupActivateAliases: Record<string, string[]>;
	/** Bare tool names requiring interactive operator approval before host executes (e.g. restore_database). */
	operatorApprovalToolNames: string[];
	/** Pack descriptions used by host catalog search haystacks (mirrors GROUP_DESCRIPTIONS). */
	groupDescriptions: Record<string, string>;
};

export function buildAgentHostCatalogJson(): AgentHostCatalogJson {
	const toolGroupByName = buildToolGroupByNameWithDefi();
	const toolSearchTags: Record<string, string[]> = Object.fromEntries(
		Object.entries(TOOL_SEARCH_TAGS).map(([name, tags]) => [name, [...tags]]),
	);
	// OHLCV / perp synonyms on market-data fetch tools for host catalog search.
	for (const [name, group] of Object.entries(toolGroupByName)) {
		if (!group.endsWith(':market-data')) continue;
		const extra = ['defi', 'protocol', 'market data'];
		if (group.includes(':trueo:')) {
			extra.push('trueo', 'prediction market', 'yes no');
			if (name.includes('chance_series')) extra.push('chance', 'chance series', 'chance history');
		} else if (group.includes(':hyperliquidOutcome:')) {
			extra.push('hyperliquid outcome', 'hip-4', 'prediction market', 'yes no');
		} else {
			extra.push('ohlcv', 'perp');
			if (name.includes('fetch_ohlcv')) {
				extra.push('fetch ohlcv', 'candles', 'chart data', '4 hour', '4h');
			}
			if (name.includes('fetch_markets') || name.includes('search_markets')) {
				extra.push('markets', 'perp markets');
			}
		}
		if (name.includes('compound_v3')) {
			extra.push(
				'compound',
				'compound iii',
				'compound v3',
				'comet',
				'collateral',
				'borrow',
				'borrow against',
			);
		}
		if (name.includes('aave_v4')) {
			extra.push(
				'aave',
				'aave v4',
				'lend',
				'lending',
				'supply',
				'borrow',
				'apr',
				'apy',
				'reserves',
				'hub',
			);
		}
		if (name.includes('maple')) {
			extra.push('maple', 'syrup', 'lend', 'lending', 'apy', 'apr', 'pools');
		}
		toolSearchTags[name] = [...new Set([...(toolSearchTags[name] ?? []), ...extra])];
	}
	for (const [name, group] of Object.entries(toolGroupByName)) {
		if (group !== 'defi:trueo:trading') continue;
		const extra = [
			'trueo',
			'prediction market',
			'mint',
			'burn',
			'redeem',
			'limit',
			'limit order',
		];
		if (name.includes('mint')) extra.push('mint yes no', 'complete set', 'trueo mint');
		if (name.includes('burn')) extra.push('burn yes no', 'trueo burn');
		if (name.includes('redeem')) extra.push('redeem winner', 'trueo redeem', 'settle');
		if (name.includes('swap')) extra.push('buy yes', 'buy no', 'vote', 'bet');
		if (name.includes('create_order')) extra.push('trueo limit', 'trueo order');
		if (name.includes('cancel_order')) extra.push('cancel order', 'trueo cancel');
		toolSearchTags[name] = [...new Set([...(toolSearchTags[name] ?? []), ...extra])];
	}
	for (const [name, group] of Object.entries(toolGroupByName)) {
		if (group !== 'defi:hyperliquidOutcome:trading') continue;
		const extra = ['hyperliquid outcome', 'hip-4', 'prediction market', 'bet', 'yes', 'no'];
		if (name.includes('order')) extra.push('limit order', 'buy yes', 'buy no');
		if (name.includes('cancel')) extra.push('cancel order');
		if (name.includes('split')) extra.push('split', 'mint yes no');
		if (name.includes('merge')) extra.push('merge', 'redeem');
		if (name.includes('negate')) extra.push('negate');
		toolSearchTags[name] = [...new Set([...(toolSearchTags[name] ?? []), ...extra])];
	}
	return {
		version: 4,
		toolGroupByName,
		toolsWithoutOhlcvSessionBind: [...CONTINUUM_TOOLS_WITHOUT_OHLCV_SESSION_BIND],
		buildTradeToolNames: [...CONTINUUM_BUILD_TRADE_TOOL_NAMES],
		tradeBuildProtocolIds: [...TRADE_BUILD_PROTOCOL_IDS],
		tradeBuildProtocolToDefiProtocolId: {...TRADE_BUILD_PROTOCOL_TO_DEFI_PROTOCOL_ID},
		tradeBuildProtocolToDefiPack: {...TRADE_BUILD_PROTOCOL_TO_DEFI_PACK},
		discoveryExpansionToolNames: [...CONTINUUM_DISCOVERY_EXPANSION_TOOL_NAMES],
		groupSearchTags: Object.fromEntries(
			Object.entries(GROUP_SEARCH_TAGS).map(([group, tags]) => [group, [...tags]]),
		),
		toolSearchTags,
		groupActivateAliases: Object.fromEntries(
			Object.entries(GROUP_ACTIVATE_ALIASES).map(([group, ids]) => [group, [...ids]]),
		),
		operatorApprovalToolNames: [...CONTINUUM_OPERATOR_APPROVAL_TOOL_NAMES],
		groupDescriptions: {...GROUP_DESCRIPTIONS},
	};
}
