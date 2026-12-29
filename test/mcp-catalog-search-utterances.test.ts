import assert from 'node:assert/strict';
import {test} from 'node:test';
import {
	GROUP_DESCRIPTIONS,
	GROUP_SEARCH_TAGS,
	TOOL_GROUP_BY_NAME,
	TOOL_SEARCH_TAGS,
} from '../dist/mcp/deferred/tool-group-map.js';
import {searchToolCatalog} from '../dist/mcp/deferred/session.js';

type CatalogRow = {
	name: string;
	description: string;
	groupId: string;
	tags: string[];
};

function buildCatalogFromMap(): CatalogRow[] {
	return Object.entries(TOOL_GROUP_BY_NAME).map(([name, groupId]) => ({
		name,
		description: GROUP_DESCRIPTIONS[groupId] ?? groupId,
		groupId,
		tags: [
			groupId,
			...(GROUP_SEARCH_TAGS[groupId] ?? []),
			...(TOOL_SEARCH_TAGS[name] ?? []),
			...name.split('_'),
		],
	}));
}

function topGroups(utterance: string, limit = 8): string[] {
	const hits = searchToolCatalog(buildCatalogFromMap(), utterance, undefined, 24);
	const seen = new Set<string>();
	const groups: string[] = [];
	for (const h of hits) {
		if (seen.has(h.group)) continue;
		seen.add(h.group);
		groups.push(h.group);
		if (groups.length >= limit) break;
	}
	return groups;
}

function assertGroupInTopN(utterance: string, expectedGroup: string, n = 4): void {
	const groups = topGroups(utterance, n);
	assert.ok(
		groups.includes(expectedGroup),
		`expected group ${expectedGroup} in top ${n} for "${utterance}", got [${groups.join(', ')}]`,
	);
}

function topToolNames(utterance: string, limit = 8): string[] {
	const hits = searchToolCatalog(buildCatalogFromMap(), utterance, undefined, 24);
	return hits.slice(0, limit).map(h => h.name);
}

function assertToolInTopN(utterance: string, expectedTool: string, n = 6): void {
	const tools = topToolNames(utterance, n);
	assert.ok(
		tools.includes(expectedTool),
		`expected tool ${expectedTool} in top ${n} for "${utterance}", got [${tools.join(', ')}]`,
	);
}

test('utterance → contacts / address book', () => {
	assertGroupInTopN('show me my saved contacts', 'registry_address_book');
});

test('utterance → chain registry', () => {
	assertGroupInTopN('add a new evm chain rpc', 'registry_chains');
});

test('utterance → token registry', () => {
	assertGroupInTopN('save an erc20 token to the registry', 'registry_tokens');
});

test('utterance → chart / ohlcv → chart:core', () => {
	assertGroupInTopN('plot ETH candlestick chart with bollinger', 'chart:core');
});

test('utterance → mpc groups', () => {
	assertGroupInTopN('create an mpc group with peers', 'group');
});

test('utterance → list my groups', () => {
	assertGroupInTopN('list my groups', 'group');
});

test('utterance → ichimoku overlay → chart:analyze or chart:drawings', () => {
	const groups = topGroups('add ichimoku overlay', 6);
	assert.ok(
		groups.includes('chart:analyze') || groups.includes('chart:drawings'),
		`expected chart:analyze or chart:drawings in top 6 for ichimoku overlay, got [${groups.join(', ')}]`,
	);
});

test('utterance → keygen', () => {
	assertGroupInTopN('what is my preferred keygen', 'keygen');
});

test('utterance → compose / transfer', () => {
	assertGroupInTopN('compose a native gas transfer multisign', 'compose:transfer');
});

test('utterance → foundry compose import → compose:forge + import tool', () => {
	assertGroupInTopN('import foundry script into compose', 'compose:forge');
	assertGroupInTopN('foundry compose import', 'compose:forge');
	assertToolInTopN('import foundry script into compose', 'import_forge_dry_run_multi_sign_request');
	assertToolInTopN('foundry compose import', 'import_forge_dry_run_multi_sign_request');
});

test('utterance → defi discovery', () => {
	assertGroupInTopN('load uniswap defi protocol tools', 'defi_discovery');
});

test('utterance → load Uniswap protocol', () => {
	assertGroupInTopN('load Uniswap protocol', 'defi_discovery');
});

test('utterance → load Compound III protocol', () => {
	assertGroupInTopN('load Compound III protocol', 'defi_discovery');
	assertToolInTopN('load Compound III protocol', 'load_defi_protocol');
});

test('utterance → add Hyperliquid chain prefers registry_chains over defi', () => {
	const groups = topGroups('add Hyperliquid chain to my node', 4);
	assert.ok(
		groups.includes('registry_chains'),
		`expected registry_chains in top 4 for add Hyperliquid chain, got [${groups.join(', ')}]`,
	);
	assert.notEqual(
		groups[0],
		'defi_discovery',
		`defi_discovery must not rank first for chain-add phrasing, got [${groups.join(', ')}]`,
	);
});

test('utterance → agent cron', () => {
	assertGroupInTopN('schedule a cron job for the agent', 'agent_cron');
});

test('utterance → send telegram notify', () => {
	assertGroupInTopN('notify me on telegram', 'agent_telegram');
	assertToolInTopN('send telegram message', 'send_telegram_message');
});

test('utterance → telegram channel search', () => {
	assertGroupInTopN('search telegram channels for hyperliquid', 'social:telegram');
	assertToolInTopN('search telegram for ticker mentions', 'search_telegram_tickers');
});

test('utterance → etherscan catalog mcp', () => {
	assertGroupInTopN('load etherscan mcp for a transaction hash', 'agent_mcp_servers');
	assertToolInTopN('add etherscan from catalog', 'add_mcp_server_from_catalog');
});

test('utterance → agent skills', () => {
	assertGroupInTopN('list agent skills markdown guidance', 'agent_skills');
});

test('utterance → sign request → mpc_read', () => {
	assertGroupInTopN('list my sign requests', 'mpc_read');
});

test('utterance → agree to a sign request → sign_request_agree', () => {
	assertToolInTopN('agree to a sign request', 'sign_request_agree');
	assertGroupInTopN('agree to a sign request', 'mpc_agree');
});

test('utterance → keygen request → keygen', () => {
	assertGroupInTopN('list keygen requests', 'keygen');
});

test('utterance → agree to a keygen request → accept_key_gen_request', () => {
	assertToolInTopN('agree to a keygen request', 'accept_key_gen_request');
	assertGroupInTopN('agree to a keygen request', 'keygen');
});

test('utterance → group request → group', () => {
	assertGroupInTopN('list group requests', 'group');
});

test('utterance → agree to a group request → accept_group_request', () => {
	assertToolInTopN('agree to a group request', 'accept_group_request');
	assertGroupInTopN('agree to a group request', 'group');
});

test('utterance → send eth → transfer_native_gas', () => {
	assertToolInTopN('send eth native transfer', 'transfer_native_gas');
});

test('utterance → get sig → trigger_sign_result', () => {
	assertToolInTopN('trigger get sig', 'trigger_sign_result');
});

test('utterance → node health', () => {
	assertToolInTopN('node health check', 'get_health');
});

test('utterance → set relay peer ips → node_config', () => {
	assertGroupInTopN('set relay and peer ip list', 'node_config');
	assertToolInTopN('set mqtt tls ca cert', 'set_mqtt_tls_key');
});

test('utterance → set mqtt login → set_mqtt_login', () => {
	assertToolInTopN('set mqtt login password', 'set_mqtt_login');
});

test('utterance → rotate relay mqtt key → rotate_relay_mqtt_key', () => {
	assertToolInTopN('rotate relay mqtt key', 'rotate_relay_mqtt_key');
});

test('utterance → install catalog skill → add_skill_from_catalog', () => {
	assertGroupInTopN('add skill from catalog', 'agent_skills');
	assertToolInTopN('install skill from catalog', 'add_skill_from_catalog');
});

test('utterance → build trade → chart:trade', () => {
	assertGroupInTopN('build trade from trade idea multisign', 'chart:trade');
});
