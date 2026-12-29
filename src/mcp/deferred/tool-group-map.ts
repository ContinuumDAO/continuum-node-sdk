/**
 * Operator-aligned MCP tool group catalog for continuum main `/mcp` (see docs/mcp-deferred-tool-loading.md §6).
 * Optional HTTP endpoints (CMC, TA, VPN) live in optional-endpoint-groups.ts — not deferred on main server.
 */

export const DEFAULT_PINNED_GROUPS = [
	'discovery',
	'docs',
	'node_info',
	'management_signer',
	'keygen',
	'media:display',
] as const;

/** Bundles surfaced in list_tool_groups as easy chat entry points (not pinned at init). */
export const RECOMMENDED_CHAT_BUNDLES = [
	'chart:core',
	'media:display',
	'defi_discovery',
	'prediction_markets',
	'social:telegram',
	'social:discord',
	'social:reddit',
	'agent_telegram',
	'agent_llm_config',
] as const;

/**
 * Legacy / shorthand groupIds expanded by activate_tool_group and host LLM filter.
 * `chart` → plot/fetch only (not full analyze/drawings/trade).
 * `defi:<protocol>` (exactly two segments) → market-data pack only — handled in resolveActivateGroupIds.
 */
export const GROUP_ACTIVATE_ALIASES: Record<string, readonly string[]> = {
	chart: ['chart:core'],
	images: ['media:display'],
	image: ['media:display'],
	nft: ['media:display'],
	social: ['social:telegram', 'social:discord', 'social:reddit'],
	social_search: ['social:telegram', 'social:discord', 'social:reddit'],
	/** Router: MultiSign read/agree/execute packs. */
	signing: ['mpc_read', 'mpc_agree', 'mpc_execute'],
	/** Router: OHLCV + structured TA (not trade ideas). */
	chart_ta: ['chart:core', 'chart:patterns', 'chart:indicators', 'chart:structure'],
	/** Router: DeFi protocol load + OHLCV market data. */
	market_data: ['defi_discovery', 'chart:core'],
	/** Router: optional RSS / news MCP servers (load via agent_load_mcp_server). */
	rss: ['agent_mcp_servers'],
	/** Hyperliquid slices (default defi:hyperliquid still → market-data only). */
	'hyperliquid:perps-data': ['defi:hyperliquid:market-data'],
	'hyperliquid:orders': ['defi:hyperliquid:orders'],
	'hyperliquid:transfer': ['defi:hyperliquid:transfer'],
	'hyperliquid:staking': ['defi:hyperliquid:staking'],
	'hyperliquid:lend': ['defi:hyperliquid:lend'],
	/** Hyperliquid transactional umbrella (orders + transfer + staking; not market-data or lend). */
	'hyperliquid-outcome': ['defi:hyperliquidOutcome:market-data'],
	'hyperliquid-outcome:trading': ['defi:hyperliquidOutcome:trading'],
	'derive:orders': ['defi:derive:orders'],
	'derive:transfer': ['defi:derive:transfer'],
	'derive:options': ['defi:derive:options'],
	'derive:competition': ['defi:derive:competition'],
	'paradex:orders': ['defi:paradex:orders'],
	'paradex:transfer': ['defi:paradex:transfer'],
	'paradex:options': ['defi:paradex:options'],
	'hyperliquid:trading': [
		'defi:hyperliquid:orders',
		'defi:hyperliquid:transfer',
		'defi:hyperliquid:staking',
	],
	/** Continuum DAO governance slices (forum vs read vs multisign write). */
	'continuum-dao:forum': ['defi:continuum-dao:forum'],
	'continuum-dao:mpa-chat': ['defi:continuum-dao:forum'],
	'continuum-dao:governance': ['defi:continuum-dao:governance-read'],
	'continuum-dao:proposals': ['defi:continuum-dao:governance-read'],
	'continuum-dao:vote': ['defi:continuum-dao:governance-write'],
	/** Uniswap v4 slices (default defi:uniswap-v4 still → market-data only). */
	'uniswap:ohlcv': ['defi:uniswap-v4:market-data'],
	'uniswap:swap': ['defi:uniswap-v4:swaps'],
	'uniswap:lp': ['defi:uniswap-v4:lp'],
	'uniswap:rewards': ['defi:uniswap-v4:rewards'],
	'uniswap:trading': ['defi:uniswap-v4:swaps', 'defi:uniswap-v4:lp', 'defi:uniswap-v4:rewards'],
	/** Aero slices (protocol id aerodrome; default defi:aerodrome still → market-data only). */
	'aerodrome:market-data': ['defi:aerodrome:market-data'],
	'aerodrome:swap': ['defi:aerodrome:swaps'],
	'aerodrome:lp': ['defi:aerodrome:lp'],
	'aerodrome:rewards': ['defi:aerodrome:rewards'],
	'aerodrome:trading': ['defi:aerodrome:swaps', 'defi:aerodrome:lp', 'defi:aerodrome:rewards'],
	/** Pendle V2 slices (default defi:pendle still → market-data only). */
	'pendle:market-data': ['defi:pendle:market-data'],
	'pendle:mint': ['defi:pendle:mint-redeem'],
	'pendle:swap': ['defi:pendle:swaps'],
	'pendle:lp': ['defi:pendle:lp'],
	'pendle:rewards': ['defi:pendle:rewards'],
	'pendle:trading': [
		'defi:pendle:swaps',
		'defi:pendle:lp',
		'defi:pendle:mint-redeem',
		'defi:pendle:rewards',
	],
	'compound-v3:market-data': ['defi:compound-v3:market-data'],
	'compound-v3:lending': ['defi:compound-v3:trading'],
	'compound:market-data': ['defi:compound-v3:market-data'],
	'compound:lending': ['defi:compound-v3:trading'],
	'trueo:market-data': ['defi:trueo:market-data'],
	'trueo:trading': ['defi:trueo:trading'],
	trueo: ['defi:trueo:market-data'],
	'rysk:market-data': ['defi:rysk:market-data'],
	'rysk:trade': ['defi:rysk:trade'],
	'rysk:margin': ['defi:rysk:margin'],
	rysk: ['defi:rysk:market-data'],
	prediction: ['prediction_markets'],
	'prediction-markets': ['prediction_markets'],
	'aave-v4:market-data': ['defi:aave-v4:market-data'],
	'aave-v4:lending': ['defi:aave-v4:trading'],
	'aave-v4:rewards': ['defi:aave-v4:rewards'],
	'aave-v4:pro': ['defi:aave-v4:pro'],
	'aave:market-data': ['defi:aave-v4:market-data'],
	'aave:lending': ['defi:aave-v4:trading'],
	'aave:rewards': ['defi:aave-v4:rewards'],
	'maple-syrup:market-data': ['defi:maple-syrup:market-data'],
	'maple-syrup:lending': ['defi:maple-syrup:trading'],
	'maple:market-data': ['defi:maple-syrup:market-data'],
	'maple:lending': ['defi:maple-syrup:trading'],
	'lido:market-data': ['defi:lido:market-data'],
	'sky:market-data': ['defi:sky:market-data'],
	'ethena:market-data': ['defi:ethena:market-data'],
	'euler-v2:market-data': ['defi:euler-v2:market-data'],
	'euler-v2:rewards': ['defi:euler-v2:rewards'],
	'euler:rewards': ['defi:euler-v2:rewards'],
	'curve-dao:market-data': ['defi:curve-dao:market-data'],
	'curve:market-data': ['defi:curve-dao:market-data'],
	'curve-dao:lp': ['defi:curve-dao:trading'],
	'yield:compare': ['defi_discovery'],
	'yield-compare': ['defi_discovery'],
	/** Morpho product slices (default defi:morpho → market-data only). */
	'morpho:vault': ['defi:morpho:vault'],
	'morpho:lend': ['defi:morpho:lend'],
	'morpho:blue': ['defi:morpho:blue'],
	'morpho:midnight': ['defi:morpho:midnight'],
	'morpho:rewards': ['defi:morpho:rewards'],
	'morpho:trading': [
		'defi:morpho:vault',
		'defi:morpho:lend',
		'defi:morpho:blue',
		'defi:morpho:midnight',
		'defi:morpho:rewards',
	],
	/** Arcus perp + spot + funding slices. */
	'arcus:perps-data': ['defi:arcus:market-data'],
	'arcus:orders': ['defi:arcus:orders'],
	'arcus:transfer': ['defi:arcus:transfer'],
	'arcus:spot': ['defi:arcus:spot'],
	'arcus:trading': ['defi:arcus:orders', 'defi:arcus:transfer', 'defi:arcus:spot'],
	/** GMX perp + GM liquidity + staking slices. */
	'gmx:perps-data': ['defi:gmx:market-data'],
	'gmx:perps': ['defi:gmx:perps'],
	'gmx:liquidity': ['defi:gmx:liquidity'],
	'gmx:staking': ['defi:gmx:staking'],
	'gmx:trading': ['defi:gmx:perps', 'defi:gmx:liquidity', 'defi:gmx:staking'],
	/** Chart TA slices (legacy chart:analyze expands to all three). */
	'chart:analyze': ['chart:patterns', 'chart:indicators', 'chart:structure'],
	/** Compose / forge / transfer slices (legacy mpc_compose expands to all three). */
	mpc_compose: ['compose:forge', 'compose:transfer', 'compose:multisign'],
	compose: ['compose:forge', 'compose:transfer', 'compose:multisign'],
	/** Node database slices (legacy node_database expands to all three). */
	'node:db-backup': ['node_database:backup'],
	'node:bootstrap-key': ['node_database:bootstrap'],
	'node:added-keys': ['node_database:added-keys'],
	node_database: ['node_database:backup', 'node_database:bootstrap', 'node_database:added-keys'],
	/** Skills + cron + host YAML from mpc-config agent_llm_config.defaults (not env vars — see agent_config). */
	agent_llm_config: ['agent_skills', 'agent_cron', 'agent_host_yaml'],
};

/** Tags applied to all tools in a group for search_continuum_tools. */
export const GROUP_SEARCH_TAGS: Record<string, readonly string[]> = {
	discovery: [
		'search tools',
		'tool groups',
		'activate bundle',
		'load tools',
		'discover tools',
		'list bundles',
		'router rss',
		'router market-data',
		'router signing',
		'router chart-ta',
		'world affairs',
		'business latest',
		'rss feed',
		'headlines',
		'perp ohlcv',
		'multisign',
	],
	docs: [
		'continuumdao docs',
		'documentation',
		'official docs',
		'how to',
		'guide',
		'help',
		'white paper',
		'governance',
		'mpa wallet',
		'ai harness',
		'telegram',
		'mpc node',
		'join network',
		'keygen',
		'c3caller',
		'install node',
		'backup',
		'restore',
		'tokenomics',
		'white paper',
		'ctm',
		'vectm',
	],
	'chart:core': [
		'chart',
		'ohlcv',
		'plot',
		'graph',
		'candlestick',
		'candle',
		'prepare chart',
		'render chart',
		'perp',
	],
	'chart:analyze': [
		'analysis',
		'analyze',
		'trend',
		'momentum',
		'pattern',
		'elliott',
		'wave',
		'fibonacci',
		'levels',
		'indicator',
		'ichimoku',
		'bollinger',
		'macd',
		'obv',
		'rsi',
		'ema',
		'sma',
		'donchian',
		'supertrend',
		'router chart-ta',
	],
	'chart:patterns': [
		'pattern',
		'candlestick',
		'chart pattern',
		'divergence',
		'head shoulders',
		'double top',
	],
	'chart:indicators': [
		'indicator',
		'rsi',
		'macd',
		'bollinger',
		'ichimoku',
		'ema',
		'sma',
		'donchian',
		'supertrend',
		'momentum',
		'z score',
		'volatility',
	],
	'chart:structure': [
		'elliott',
		'wave',
		'key levels',
		'fibonacci',
		'trend structure',
		'liquidity depth',
		'support',
		'resistance',
		'time series',
	],
	'chart:drawings': [
		'drawings',
		'overlay',
		'apply drawings',
		'pattern overlay',
		'trend lines',
		'key levels',
	],
	'chart:trade': [
		'trade',
		'trade ideas',
		'build trade',
		'multisign',
		'consensus trade',
		'tpsl',
	],
	node_info: [
		'version',
		'health',
		'node health',
		'status',
		'connectivity',
		'uptime',
		'logs',
		'machine',
		'node id',
		'peers',
		'docker',
		'image update',
	],
	node_config: [
		'peers',
		'relay',
		'peer ip',
		'mqtt',
		'tls',
		'mqtt login',
		'rotate mqtt',
		'configured nodes',
		'restart',
		'mosquitto',
	],
	management_signer: ['management', 'signer', 'ed25519', 'preferred signer', 'not keygen'],
	group: [
		'group',
		'groups',
		'group request',
		'peers',
		'formation',
		'mpc group',
		'create group',
		'accept group',
		'list groups',
		'my groups',
	],
	keygen: [
		'keygen',
		'key gen',
		'keygen request',
		'key gen request',
		'mpc key',
		'generate key',
		'preferred keygen',
		'wallet key',
	],
	keygen_billing: [
		'billing',
		'linea',
		'mpa wallet',
		'vpn billing',
		'top up',
		'overage',
		'deposit',
		'pay month',
		'subscription',
		'sync billing',
		'activate month',
	],
	keygen_messaging: [
		'message',
		'messaging',
		'thread',
		'chat',
		'attachment',
		'inbox',
		'keygen message',
		'key gen message',
	],
	registry_chains: [
		'chain',
		'registry',
		'rpc',
		'gas config',
		'evm chain',
		'network',
		'add chain',
		'configure chain',
		'blockchain',
		// Brand names that are also EVM networks — prefer chain registry over DeFi load.
		'hyperliquid',
		'hyperevm',
		'hyperliquid chain',
		'hyperevm chain',
	],
	registry_address_book: ['address book', 'contact', 'contacts', 'saved address', 'known address', '0zk'],
	registry_tokens: [
		'token',
		'tokens',
		'token registry',
		'saved token',
		'erc20 registry',
		'erc721',
		'nft',
		'tokenuri',
		'symbolurl',
		'ctmrwa1',
	],
	'media:display': [
		'image',
		'images',
		'nft',
		'erc721',
		'tokenuri',
		'token uri',
		'ipfs',
		'thumbnail',
		'ctmrwa1',
		'symbol url',
		'show image',
	],
	mpc_read: [
		'multisign',
		'multisign request',
		'sign request',
		'sign requests',
		'status',
		'pending',
		'gas options',
		'ready',
		'sign transaction',
		'router signing',
	],
	// Keep agree phrases on sign_request_agree tool tags — not bare "agree" group-wide.
	mpc_agree: ['reject', 'shelve', 'sign request agree', 'multisign approve', 'join agree'],
	mpc_execute: [
		'broadcast',
		'execute',
		'trigger',
		'get sig',
		'bump',
		'cancel',
		'tx params',
		'gas',
	],
	mpc_compose: [
		'compose',
		'forge',
		'foundry import',
		'compose import',
		'import script',
		'run-latest',
		'transfer',
		'native gas',
		'erc20',
		'erc721',
		'joined multisign',
		'swap',
		'send',
		'transaction',
		'create sign request',
		'create multisign',
	],
	agent_config: ['environment variable', 'env var', 'agent config', 'secrets'],
	agent_mcp_servers: [
		'mcp server',
		'mcp catalog',
		'add mcp',
		'remove mcp',
		'load mcp server',
		'rss',
		'router rss',
		'headlines',
		'flags',
	],
	agent_llm_config: [
		'agent llm config',
		'repository defaults',
		'manage skills',
		'host yaml',
		'trade-desk',
		'protocol-trade',
		'orchestration-plan',
		'cron catalog',
		'upgrade skill',
		'agent_llm_config',
	],
	agent_skills: [
		'skill',
		'skills',
		'skill catalog',
		'markdown guidance',
		'agent skill',
		'agent guidance',
		'skill file',
		'markdown skill',
		'agent llm config',
	],
	agent_host_yaml: [
		'host yaml',
		'trade desk',
		'trade-desk',
		'protocol-trade',
		'venue trade',
		'orchestration plan',
		'intent rules',
		'vote policy',
		'cron-trade yaml',
		'agent yaml',
	],
	agent_workspace: [
		'workspace',
		'user folder',
		'user_folder',
		'upload file',
		'download file',
		'list files',
		'write file',
		'foundry evm',
		'agent workspace',
	],
	node_database: [
		'database',
		'backup',
		'restore',
		'bootstrap',
		'mongodb',
		'encrypted backup',
		'management key',
		'added key',
		'database backup',
	],
	'node_database:backup': [
		'database',
		'backup',
		'restore',
		'mongodb',
		'encrypted backup',
		'database backup',
		'list backups',
		'check database',
		'maintenance restart',
	],
	'node_database:bootstrap': [
		'bootstrap',
		'bootstrap key',
		'bootstrap seed',
		'node key',
		'ed25519 seed',
		'management signing',
	],
	'node_database:added-keys': [
		'added key',
		'added management key',
		'management key',
		'signer key',
		'added_keys',
	],
	agent_cron: [
		'cron',
		'schedule',
		'scheduled job',
		'cron job',
		'every n minutes',
		'cron catalog',
		'agent llm config',
		'instant hook',
		'auto sign',
	],
	agent_webhooks: ['webhook', 'inbound webhook', 'automation trigger', 'webhook catalog'],
	agent_telegram: [
		'telegram',
		'telegram notify',
		'notify telegram',
		'send telegram',
		'telegram message',
		'telegram dm',
	],
	agent_technocore: [
		'technocore',
		'technocore.chat',
		'discovery flare',
		'announce room',
		'mpa discovery',
		'did:key',
	],
	'social:telegram': [
		'social search',
		'telegram search',
		'search telegram',
		'telegram channel',
		'telegram ticker',
		'token mention',
		'public channel',
		'cashtag',
	],
	'social:discord': [
		'social search',
		'discord search',
		'search discord',
		'discord server',
		'discord guild',
		'discord ticker',
		'discord mention',
		'token mention',
		'cashtag',
	],
	'social:reddit': [
		'social search',
		'reddit search',
		'search reddit',
		'subreddit',
		'reddit ticker',
		'reddit thread',
		'token mention',
		'cashtag',
	],
	// No bare protocol brands here — they collide with chain names (e.g. Hyperliquid).
	// Brands live on list_defi_protocols / load_defi_protocol tool tags only.
	defi_discovery: [
		'defi',
		'protocol',
		'load protocol',
		'list protocols',
		'protocol tools',
		'best apy',
		'best yield',
		'yield compare',
		'lending rewards',
		'usdc yield',
		'eth staking',
	],
	prediction_markets: [
		'prediction markets',
		'prediction market',
		'my markets',
		'my bets',
		'hedge',
		'politics',
		'election',
		'trueo',
		'hyperliquid outcome',
		'hip-4',
		'yes/no',
		'yes no',
		'expiration',
		'volume',
		'what does the market think',
	],
	'defi:hyperliquidOutcome:market-data': [
		'hyperliquid outcome',
		'hip-4',
		'outcome market',
		'prediction market',
		'yes no',
	],
	'defi:hyperliquidOutcome:trading': [
		'hyperliquid outcome',
		'hip-4',
		'outcome bet',
		'split',
		'merge',
		'buy yes',
		'buy no',
	],
	'defi:trueo:market-data': [
		'trueo',
		'prediction market',
		'yes no',
		'politics',
		'trending',
		'categories',
		'chance',
		'chance series',
	],
	'defi:rysk:market-data': [
		'rysk',
		'covered call',
		'cash secured put',
		'option inventory',
		'expiries',
		'strikes',
	],
	'defi:rysk:trade': [
		'rysk',
		'sell call',
		'sell put',
		'covered call',
		'cash secured put',
		'quote',
		'confirm',
	],
	'defi:rysk:margin': [
		'rysk',
		'maker margin',
		'deposit margin',
		'withdraw margin',
		'mmarket',
	],
	'defi:trueo:trading': [
		'trueo',
		'buy yes',
		'buy no',
		'mint',
		'mint yes no',
		'burn',
		'burn yes no',
		'redeem',
		'redeem winner',
		'limit',
		'limit order',
		'cancel order',
		'trueo swap',
		'trueo order',
		'trueo mint',
		'trueo burn',
		'trueo redeem',
		'trueo limit',
	],
	// DeFi protocol pack search tags (group ids are defi:<protocolId>:<pack>).
	'defi:continuum-dao:forum': [
		'forum',
		'continuum dao forum',
		'discourse',
		'governance forum',
		'mpa wallet chat',
		'agent mail',
		'agent directory',
	],
	'defi:continuum-dao:governance-read': [
		'proposals',
		'delegates',
		'voting power',
		'governance read',
		'continuum dao',
		'who voted',
		'proposal votes',
		'voters',
	],
	'defi:continuum-dao:governance-write': [
		'vote',
		'cast vote',
		'propose',
		'simulate proposal',
		'draft proposal',
		'compose proposal',
		'forge script',
		'function abi',
		'vectm lock',
		'governance multisign',
		'continuum dao',
	],
	'defi:derive:market-data': [
		'derive markets',
		'derive perps',
		'rwa markets',
		'funding',
		'open context',
	],
	'defi:derive:orders': ['derive orders', 'close perp', 'close option', 'settle option', 'cancel order'],
	'defi:derive:transfer': ['derive transfer', 'transfer_spot', 'withdraw', 'subaccount'],
	'defi:derive:options': ['derive options', 'option chain', 'rwa options', 'greeks', 'option settlement'],
	'defi:derive:competition': ['derive competition', 'prize proof'],
	'defi:paradex:market-data': ['paradex markets', 'paradex perps', 'paradex ohlcv', 'funding'],
	'defi:paradex:orders': ['paradex orders', 'close perp', 'protect perp', 'cancel order'],
	'defi:paradex:transfer': ['paradex deposit', 'paradex auth', 'onboarding', 'starkgate'],
	'defi:paradex:options': ['paradex options', 'option chain'],
	'defi:hyperliquid:orders': [
		'perp orders',
		'hyperliquid',
		'limit order',
		'cancel order',
		'close position',
		'leverage',
		'trailing stop',
	],
	'defi:hyperliquid:transfer': [
		'bridge and transfer',
		'hyperliquid',
		'usd transfer',
		'bridge',
		'deposit',
		'withdraw',
		'hyperevm usdc',
		'hyperevm hype',
		'spot hype',
		'core spot',
	],
	'defi:hyperliquid:staking': [
		'staking and vaults',
		'hyperliquid',
		'stake',
		'delegate',
		'vault',
		'staking',
	],
	'defi:hyperliquid:lend': [
		'hyperliquid lend',
		'borrow',
		'lend',
		'supply',
		'repay',
		'utilization',
		'HYPE',
		'BTC',
		'USDC',
		'USDT',
	],
	'defi:hyperliquid:market-data': [
		'perp market data',
		'hyperliquid',
		'ohlcv',
		'perp',
		'markets',
		'positions',
		'stock',
		'HIP-3',
		'AAPL',
		'equity',
		'vault apr',
		'hlp',
		'apy',
	],
	'defi:uniswap-v4:market-data': ['uniswap ohlcv', 'uniswap', 'ohlcv', 'dex candles', 'pool chart'],
	'defi:uniswap-v4:swaps': [
		'uniswap swap',
		'dex swap',
		'quote',
		'limit order',
		'uniswapx',
		'trade api',
	],
	'defi:uniswap-v4:lp': [
		'liquidity provision',
		'uniswap lp',
		'lp position',
		'pool',
		'mint liquidity',
		'permissions',
	],
	'defi:uniswap-v4:rewards': ['uniswap fees', 'collect fees', 'lp rewards', 'claim fees', 'uniswap'],
	'defi:aerodrome:market-data': [
		'aerodrome',
		'aero',
		'base dex',
		'discover pools',
		'quote',
		'aaplc',
		'lp yield',
		'emissions apr',
		'b20',
	],
	'defi:aerodrome:swaps': ['aerodrome swap', 'aero swap', 'base swap', 'dex swap', 'aerodrome'],
	'defi:aerodrome:lp': [
		'aerodrome lp',
		'slipstream',
		'vamm',
		'samm',
		'gauge stake',
		'concentrated liquidity',
		'aerodrome',
	],
	'defi:aerodrome:rewards': [
		'aerodrome fees',
		'claim emissions',
		'aero rewards',
		'gauge claim',
		'aerodrome',
	],
	'defi:pendle:market-data': [
		'pendle',
		'pt',
		'yt',
		'sy',
		'implied apy',
		'points',
		'yield token',
	],
	'defi:pendle:mint-redeem': ['pendle mint', 'pendle redeem', 'pt+yt', 'sy wrap', 'pendle'],
	'defi:pendle:swaps': ['pendle swap', 'buy pt', 'buy yt', 'trade points', 'pendle'],
	'defi:pendle:lp': ['pendle lp', 'add liquidity', 'remove lp', 'your lp', 'zpi', 'keep yt', 'pendle'],
	'defi:pendle:rewards': ['pendle rewards', 'merkle', 'redeem interests', 'pendle'],
	'defi:morpho:vault': ['morpho vault', 'morpho earn', 'vault deposit', 'vault withdraw', 'morpho'],
	'defi:morpho:lend': [
		'morpho lend',
		'lend usdc',
		'blue supply',
		'stock-backed',
		'midnight lend',
		'lend offer',
		'morpho',
	],
	'defi:morpho:blue': ['morpho blue', 'collateral', 'borrow', 'repay', 'morpho'],
	'defi:morpho:midnight': [
		'morpho midnight',
		'borrow',
		'midnight market',
		'morpho',
	],
	'defi:morpho:rewards': ['morpho merkl', 'claim rewards', 'merkl', 'morpho'],
	'defi:arcus:orders': ['arcus perp', 'place order', 'cancel order', 'close position', 'leverage', 'arcus'],
	'defi:arcus:transfer': ['arcus deposit', 'arcus withdraw', 'fund arcus', 'arcus'],
	'defi:arcus:spot': ['arcus spot', 'rfq', 'spot order', 'arcus'],
	'defi:gmx:perps': ['gmx perp', 'increase position', 'decrease position', 'cancel order', 'gmx'],
	'defi:gmx:liquidity': ['gmx gm pool', 'gm liquidity', 'gm deposit', 'gm withdraw', 'gmx'],
	'defi:gmx:staking': ['gmx stake', 'gmx unstake', 'staking power', 'gmx'],
	'defi:compound-v3:market-data': [
		'compound',
		'compound iii',
		'compound v3',
		'comet',
		'collateral',
		'borrow',
		'borrow against',
		'lend',
		'supply',
		'markets',
	],
	'defi:compound-v3:trading': [
		'compound',
		'compound iii',
		'compound v3',
		'comet',
		'supply',
		'withdraw',
		'borrow',
		'repay',
		'claim rewards',
		'bulker',
	],
	'defi:aave-v4:market-data': [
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
		'markets',
		'bstocks',
		'tokenized stocks',
		'coinbase stocks',
	],
	'defi:aave-v4:rewards': ['aave merkl', 'claim rewards', 'merkl', 'aave'],
	'defi:aave-v4:trading': [
		'aave',
		'aave v4',
		'supply',
		'deposit',
		'withdraw',
		'borrow',
		'repay',
		'hub',
		'spoke',
	],
	'defi:aave-v4:pro': [
		'aave swap',
		'aave leverage',
		'liquidate',
		'position manager',
		'risk premium',
		'supply swap',
		'repay with supply',
	],
	'defi:maple-syrup:market-data': [
		'maple',
		'syrup',
		'maple syrup',
		'lend',
		'lending',
		'apy',
		'apr',
		'pools',
		'markets',
	],
	'defi:maple-syrup:trading': ['maple', 'syrup', 'deposit', 'redeem', 'withdraw'],
	'defi:lido:market-data': ['lido', 'steth', 'steth apr', 'eth staking', 'apr', 'apy'],
	'defi:thorchain:market-data': ['thorchain', 'rune', 'native bitcoin swap', 'btc swap', 'pools', 'quote'],
	'defi:thorchain:trading': ['thorchain', 'rune', 'native bitcoin swap', 'btc swap', 'swap'],
	'defi:sky:market-data': ['sky', 'susds', 'usds', 'ssr', 'savings rate', 'apy'],
	'defi:ethena:market-data': ['ethena', 'susde', 'usde', 'apy', 'cooldown'],
	'defi:euler-v2:market-data': ['euler', 'euler earn', 'earn vaults', 'apy', 'lending'],
	'defi:euler-v2:rewards': ['euler merkl', 'claim rewards', 'merkl', 'euler'],
	'defi:curve-dao:market-data': [
		'curve',
		'curve lp',
		'lp apy',
		'gauge',
		'crv',
		'important pools',
		'apy',
	],
	'defi:curve-dao:trading': ['curve', 'add liquidity', 'remove liquidity', 'gauge deposit', 'swap'],
	'compose:forge': ['forge', 'foundry', 'dry run', 'import script', 'compose import'],
	'compose:deploy': ['deploy contract', 'deploy later', 'multi-sign deploy'],
	'compose:transfer': [
		'transfer',
		'send token',
		'native gas',
		'erc20',
		'erc721',
		'bitcoin',
		'btc',
		'sats',
		'bitcoin core',
		'bitcoin node',
	],
	'compose:multisign': ['compose', 'multisign', 'eip712', 'joined batch', 'sign request'],
};

/** Tools visible at init when their group is pinned (subset of full group). */
export const PINNED_TOOL_NAMES: ReadonlySet<string> = new Set([
	// discovery
	'list_tool_groups',
	'search_continuum_tools',
	'find_library_function',
	'activate_tool_group',
	'deactivate_tool_group',
	'list_ohlcv_sources',
	'resolve_catalog_mcp_enablement',
	// node_info
	'version',
	'get_health',
	'get_connectivity_health',
	'node_id',
	'get_docker_update_status',
	// management_signer
	'get_preferred_management_signer',
	'get_management_signers',
	// keygen (preferred KeyGen only — not the Ed25519 management signer)
	'get_preferred_key_gen',
	'create_bitcoin_transfer',
	'get_bitcoin_core_status',
	'get_bitcoin_security_availability',
	'get_bitcoin_security_default',
	'set_bitcoin_security_default',
	// keygen_billing — always visible so the agent can pay/activate the month
	'get_mpa_wallet_status',
	'create_mpa_sync_billing_multi_sign_request',
	// defi_discovery
	'list_defi_protocols',
	'load_defi_protocol',
	'unload_defi_protocol',
	'get_defi_protocol_skill',
	'get_defi_protocol_supported_chains',
	'get_defi_protocol_supported_tokens',
	'get_tools_for_protocol',
	// docs
	'search_continuum_docs',
	'get_continuum_doc',
	// media:display
	'resolve_token_image',
]);

export const GROUP_DESCRIPTIONS: Record<string, string> = {
	discovery: 'Search Continuum tool bundles. Call Continuum tools directly; DeFi ctm_* needs load_defi_protocol',
	docs: 'Official ContinuumDAO product documentation (docs.continuumdao.org)',
	node_info: 'Node version, health, connectivity, logs, configured peers, Docker image update status',
	node_config:
		'Peer/relay IPs, MQTT TLS CA and login get/set, Relay MQTT key rotation, restart-gate (host compose restart)',
	management_signer: 'Ed25519 management signer lifecycle and preferred signer',
	group:
		'MPC group requests: create/list group requests and agree/accept pending group requests',
	keygen:
		'KeyGen requests: create/list keygen requests, agree/accept pending keygen, fetch results, preferred KeyGen',
	keygen_billing: 'Linea MPA wallet, KeyGen/VPN billing multisign builders',
	keygen_messaging: 'KeyGen message threads between nodes',
	registry_chains: 'EVM chain registry (RPC, gas config)',
	registry_address_book: 'Known address book',
	registry_tokens: 'Saved token registry (ERC20 / ERC721 / CTMERC20 / CTMRWA1, including tokenURI and symbolURL)',
	'media:display':
		'Display token images: resolve ERC721 tokenURI or registry symbolURL into continuum/image/v1',
	mpc_read: 'MultiSign / sign requests: list, get, status, gas options',
	mpc_agree: 'Agree to / reject / shelve a pending MultiSign (sign) request',
	mpc_execute: 'Get Sig trigger, broadcast, bump/cancel, tx params',
	mpc_compose: 'Legacy alias — expands to compose:forge + compose:transfer + compose:multisign',
	agent_config: 'Agent environment variables',
	agent_mcp_servers: 'Agent MCP server catalog and flags',
	agent_llm_config:
		'Bundled agent LLM config: skills, cron jobs, and host YAML from mpc-config defaults (activate_tool_group agent_llm_config)',
	agent_skills: 'Agent skills (markdown guidance) and repository catalog install',
	agent_host_yaml:
		'Host YAML runtime files (trade-desk, protocol-trade, orchestration-plan, intent rules, vote policy, cron-trade)',
	agent_workspace: 'User folder workspace: list, read, and write files on the node',
	node_database:
		'Legacy alias — expands to node_database:backup + bootstrap + added-keys (Mongo backup/restore and key files)',
	'node_database:backup':
		'Encrypted Mongo backup/restore, list/check DB, maintenance quiescence (list/backup/restore/fetch/post)',
	'node_database:bootstrap':
		'Bootstrap Ed25519 seed file under bootstrap_key/ (fetch/post/remove)',
	'node_database:added-keys':
		'Added management signer key files under added_keys/ (fetch/post/remove disk copies)',
	agent_cron: 'Scheduled agent cron jobs',
	agent_webhooks: 'Inbound webhooks for agent automation',
	agent_telegram: 'Telegram notify — send_telegram_message (activate via search; not pinned at init)',
	agent_technocore:
		'Technocore.chat — technocore_status / announce / sign / read_room (never returns the private key)',
	'social:telegram':
		'Public Telegram channel search via Telethon (search_telegram_messages, search_telegram_tickers)',
	'social:discord':
		'Discord guild channel search via bot REST API (search_discord_messages, search_discord_tickers)',
	'social:reddit':
		'Public Reddit subreddit search via PRAW (search_reddit_posts, search_reddit_tickers, get_reddit_thread)',
	defi_discovery:
		'List and load DeFi protocols — load_defi_protocol required before ctm_*. For best APY / USDC yield / ETH staking compare, load yield-compare via get_defi_protocol_skill({ protocolId: "yield-compare" }) then call per-protocol fetch tools.',
	'chart:core':
		'Plot/prepare OHLCV charts (prepare_chart*) — activate chart:core; alias groupId "chart" expands here only',
	'chart:analyze':
		'Legacy alias — expands to chart:patterns + chart:indicators + chart:structure (structured analyze_* JSON)',
	'chart:patterns': 'Pattern/divergence analyze_* (candlestick, chart patterns, divergence)',
	'chart:indicators': 'Indicator analyze_* (RSI, MACD, Bollinger, Ichimoku, momentum, …)',
	'chart:structure': 'Structure analyze_* (Elliott, key levels, Fib, trend, liquidity depth, time series)',
	'chart:drawings': 'calculate_* / apply_* drawing overlays on an existing chart',
	'chart:trade': 'Trade ideas, build_trade_from_*, submit_trade_from_consensus, Uniswap TPSL monitor',
	'compose:forge': 'Foundry dry-run import and forge multisign builders',
	'compose:deploy':
		'Deploy a built contract via multi-sign. Not in the forge bundle. Find it with search_continuum_tools, or call deploy_built_contract_multi_sign_request.',
	'compose:transfer':
		'Native, ERC-20, ERC-721, CTM, and Bitcoin transfer multisign helpers. Bitcoin sends ask whether to add the extra security check. Whether a KeyGen has a caught-up Bitcoin Core is get_bitcoin_security_availability. This node is get_bitcoin_core_status. Do not fetch peer addresses or port 8081.',
	'compose:multisign': 'Compose and joined-batch multisign request builders',
	'defi:continuum-dao:forum':
		'Continuum DAO forum + MPA Wallet Chat (ctm_continuum_dao_forum_* / mpa_*)',
	'defi:continuum-dao:governance-read':
		'Continuum DAO proposal/delegate/voting-power reads (fetch_*, explain_proposal, who voted)',
	'defi:continuum-dao:governance-write':
		'Continuum DAO governance multisign builders (vote, propose, compose/draft actions, simulate proposal, veCTM locks, …)',
	'defi:derive:market-data':
		'Derive perp and RWA market catalog, search, snapshot, funding, OHLCV, and open context',
	'defi:derive:orders': 'Derive place, replace, close, settle, protect, and cancel multisigns',
	'defi:derive:transfer': 'Derive deposits, transfer_spot between universes, withdraw, and subaccounts',
	'defi:derive:options': 'Derive crypto and RWA option chains, tickers, greeks, positions, and settlement quotes',
	'defi:derive:competition':
		'Caller-supplied Derive competition check and KeyGen proof signature. Not loaded with the protocol.',
	'defi:paradex:market-data':
		'Paradex perp and option market catalog, search, snapshot, funding, OHLCV, and open context',
	'defi:paradex:orders': 'Paradex place, modify, close, protect, and cancel',
	'defi:paradex:transfer': 'Paradex onboarding, JWT auth, Ethereum StarkGate deposit, and account reads',
	'defi:paradex:options': 'Paradex option chain',
	'defi:hyperliquid:orders': 'Hyperliquid perp order multisign (limit, trailing stop, cancel, close, leverage)',
	'defi:hyperliquid:transfer': 'Hyperliquid USD transfer, Arbitrum bridge, and Core spot ↔ HyperEVM USDC and HYPE multisign',
	'defi:hyperliquid:staking': 'Hyperliquid stake/delegate/vault multisign + staking reads',
	'defi:hyperliquid:lend':
		'Hyperliquid Core borrow/lend (supply, withdraw, borrow, repay) plus current supply/borrow APR reads',
	'defi:uniswap-v4:market-data': 'Uniswap v4 OHLCV / chart candles (fetch_ohlcv)',
	'defi:uniswap-v4:swaps': 'Uniswap v4 Trade API swaps and UniswapX limit orders',
	'defi:uniswap-v4:lp': 'Uniswap v4 LP positions (create, increase, decrease, permissions)',
	'defi:uniswap-v4:rewards': 'Uniswap v4 LP fee collection (lp_collect, collect_fees multisign)',
	'defi:aerodrome:market-data':
		'Aero pools, LP yields, quotes, and positions on Base, Ethereum, OP Mainnet, Arbitrum, Robinhood Chain, Arc, and Ink. B20 stock LP yields are Base only. Sugar APR is the Base index.',
	'defi:aerodrome:swaps': 'Aero swap multisign (Metarouter / Slipstream) on an Aero launch chain',
	'defi:aerodrome:lp': 'Aero basic LP, Slipstream CL, and gauge stake/unstake on an Aero launch chain',
	'defi:aerodrome:rewards': 'Aero fee and emission claims on an Aero launch chain',
	'defi:pendle:market-data':
		'Pendle V2 live (unexpired) TVL-ranked markets, prices, and search (points campaigns on rows). load_defi_protocol pendle activates this pack only.',
	'defi:pendle:mint-redeem': 'Pendle V2 mint/redeem PT+YT and SY via Hosted SDK Convert',
	'defi:pendle:swaps': 'Pendle V2 PT/YT swaps (including point-campaign markets)',
	'defi:pendle:lp':
		'Pendle V2 AMM add/remove LP plus this wallet’s LP holdings (including matured)',
	'defi:pendle:rewards':
		'Pendle V2 on-chain SY/YT/LP interest and incentive redeem (not merkle airdrop claims)',
	'defi:morpho:vault': 'Morpho earn vault deposit/withdraw multisign + vault catalog reads',
	'defi:morpho:lend':
		'Morpho Blue USDC supply/withdraw, Midnight lend/lend-offer, and Coinbase stock-backed market reads',
	'defi:morpho:blue': 'Morpho Blue collateral/borrow/repay multisign + market reads',
	'defi:morpho:midnight':
		'Morpho Midnight borrow/repay and quote/position reads (lend tools live in defi:morpho:lend)',
	'defi:morpho:rewards':
		'Morpho wallet-wide Merkl reads + Distributor.claim (fetch_merkl_rewards then build_merkl_claim_multisign)',
	'defi:arcus:orders': 'Arcus perp order multisign (place, cancel, close, leverage)',
	'defi:arcus:transfer': 'Arcus deposit/withdraw multisign',
	'defi:arcus:spot': 'Arcus spot RFQ multisign',
	'defi:gmx:perps': 'GMX v2 position multisign (increase, decrease, cancel)',
	'defi:gmx:liquidity': 'GMX GM pool liquidity multisign + GM market reads',
	'defi:gmx:staking': 'GMX stake/unstake multisign + staking reads',
	'defi:compound-v3:market-data':
		'Compound III Comet markets: collateral list, borrow-against an asset, APRs, account position',
	'defi:compound-v3:trading':
		'Compound III supply / withdraw-borrow / repay / claim COMP / Bulker multisign',
	'defi:aave-v4:market-data':
		'Aave v4 spokes and reserves: supply/borrow APY, liquidity, collateral factor — use fetch_spokes and fetch_markets (not web search)',
	'defi:aave-v4:trading':
		'Aave v4 Spoke deposit / withdraw / borrow / repay / set-collateral multisign. Pass spoke address.',
	'defi:aave-v4:pro':
		'Aave v4 swaps, leverage, liquidation, position managers, and risk-premium refresh',
	'defi:aave-v4:rewards':
		'Aave v4 wallet-wide Merkl reads + Distributor.claim (fetch_merkl_rewards then build_merkl_claim_multisign)',
	'defi:maple-syrup:market-data':
		'Maple Syrup pools: weekly/monthly APY and TVL — use fetch_markets (not web search)',
	'defi:maple-syrup:trading':
		'Maple Syrup deposit / request-redeem multisign',
	'defi:lido:market-data':
		'Lido stETH staking APR — use ctm_lido_fetch_steth_apr (not web search)',
	'defi:sky:market-data':
		'Sky sUSDS Savings Rate — use ctm_sky_fetch_susds_rate (not web search)',
	'defi:ethena:market-data':
		'Ethena sUSDe APY — use ctm_ethena_fetch_susde_apy (not web search)',
	'defi:euler-v2:market-data':
		'Euler isolated lend + Earn vault APYs — use fetch_lend_vaults / fetch_earn_vaults (not web search)',
	'defi:euler-v2:rewards':
		'Euler wallet-wide Merkl reads + Distributor.claim (fetch_merkl_rewards then build_merkl_claim_multisign). rEUL omitted.',
	'defi:curve-dao:market-data':
		'Curve ~100 important pools and LP yields — use fetch_important_pools (not a factory dump)',
	'defi:curve-dao:trading':
		'Curve Router NG swap and important-pool add/remove liquidity + gauge stake',
	prediction_markets:
		'Venue-agnostic prediction market search (Trueo and Hyperliquid). Omit venues to search both; venues ["trueo"] or ["hyperliquid"] restricts. No load_defi_protocol. Trueo writes: load_defi_protocol trueo. Hyperliquid bets: load_defi_protocol hyperliquidOutcome.',
	'defi:hyperliquidOutcome:market-data':
		'Hyperliquid HIP-4 outcome markets, books, balances, and open orders. After load_defi_protocol hyperliquidOutcome.',
	'defi:hyperliquidOutcome:trading':
		'Hyperliquid outcome limit orders, cancels, split, merge, and negate. EIP-712 /exchange. After load_defi_protocol hyperliquidOutcome.',
	'defi:rysk:market-data':
		'Rysk V12 assets, expiries, strikes, positions, and maker balances on Ethereum and HyperEVM',
	'defi:rysk:trade':
		'Rysk V12 covered-call and cash-secured-put quotes, MarginPool approve, and EIP-712 confirmations',
	'defi:rysk:margin':
		'Rysk V12 maker margin: MMarket approve plus EIP-712 deposit and withdraw',
	'defi:trueo:market-data':
		'Trueo categories, trending, search, selected market, chance series, orderbook on Base',
	'defi:trueo:trading':
		'Trueo wrap/unwrap TYD, mint/burn/redeem YES+NO, Yes-No swap, create-cancel limit order multisign. Exposed after load_defi_protocol trueo — not on the opening chat catalog.',
};

/** Static tool name → groupId on continuum main `/mcp` (DeFi protocol tools use defi:<protocolId> via metadata). */
export const TOOL_GROUP_BY_NAME: Record<string, string> = {
	// node_info (pinned subset + extended)
	version: 'node_info',
	get_docker_update_status: 'node_info',
	get_health: 'node_info',
	get_connectivity_health: 'node_info',
	node_id: 'node_info',
	get_preferred_management_signer: 'management_signer',
	get_management_signers: 'management_signer',
	get_machine_info: 'node_info',
	get_success_rate: 'node_info',
	get_subscriptions: 'node_info',
	get_logs: 'node_info',
	get_configured_node_keys: 'node_info',
	get_mqtt_tls_public_key: 'node_config',
	set_mqtt_tls_key: 'node_config',
	get_mqtt_login: 'node_config',
	set_mqtt_login: 'node_config',
	rotate_relay_mqtt_key: 'node_config',
	set_configured_nodes: 'node_config',
	get_maintenance_restart_gate: 'node_config',
	// management_signer
	has_management_signer: 'management_signer',
	list_management_signers_detailed: 'management_signer',
	create_local_management_signer: 'management_signer',
	add_management_signer: 'management_signer',
	set_preferred_management_signer: 'management_signer',
	get_management_signer: 'management_signer',
	// group
	list_group_requests: 'group',
	list_group_results: 'group',
	create_group_request: 'group',
	accept_group_request: 'group',
	// keygen
	create_key_gen_request: 'keygen',
	accept_key_gen_request: 'keygen',
	list_key_gen_requests: 'keygen',
	get_key_gen_request_by_id: 'keygen',
	fetch_key_gen_result: 'keygen',
	get_key_gen_parent_group_id: 'keygen',
	fetch_global_nonce_by_key_gen_id: 'keygen',
	get_preferred_key_gen: 'keygen',
	post_preferred_key_gen: 'keygen',
	// keygen_billing
	register_key_gen_on_linea: 'keygen_billing',
	get_mpa_wallet_status: 'keygen_billing',
	create_mpa_top_up_multi_sign_request: 'keygen_billing',
	create_mpa_sync_billing_multi_sign_request: 'keygen_billing',
	create_mpa_overage_purchase_multi_sign_request: 'keygen_billing',
	get_node_privilege_status: 'keygen_billing',
	claim_node_withdraw_authority: 'keygen_billing',
	unregister_key_gen_on_linea: 'keygen_billing',
	create_mpa_withdraw_multi_sign_request: 'keygen_billing',
	get_ve_ctm_attach_status: 'keygen_billing',
	attach_ve_ctm_to_node: 'keygen_billing',
	request_ve_ctm_detach: 'keygen_billing',
	get_node_withdraw_authority: 'keygen_billing',
	// registry
	get_chain_registry: 'registry_chains',
	add_to_chain_registry: 'registry_chains',
	remove_from_chain_registry: 'registry_chains',
	get_address_book_registry: 'registry_address_book',
	add_to_address_book_registry: 'registry_address_book',
	remove_from_address_book_registry: 'registry_address_book',
	get_token_registry: 'registry_tokens',
	add_to_token_registry: 'registry_tokens',
	remove_from_token_registry: 'registry_tokens',
	resolve_token_image: 'media:display',
	// mpc_read
	get_multi_sign_gas_options: 'mpc_read',
	list_sign_requests: 'mpc_read',
	list_sign_requests_awaiting_join: 'mpc_read',
	get_sign_request_by_id: 'mpc_read',
	get_sign_result_summary: 'mpc_read',
	get_sign_request_status: 'mpc_read',
	list_sign_requests_ready: 'mpc_read',
	wait_for_sign_request_ready: 'mpc_read',
	// mpc_agree
	sign_request_agree: 'mpc_agree',
	shelve_sign_request: 'mpc_agree',
	// mpc_execute
	tx_params_from_get_sign_request_id_data: 'mpc_execute',
	trigger_sign_result: 'mpc_execute',
	broadcast_sign_result: 'mpc_execute',
	bump_or_cancel_sign_result: 'mpc_execute',
	// mpc_compose
	create_compose_multi_sign_request: 'compose:multisign',
	create_compose_eip712_multi_sign_request: 'compose:multisign',
	create_forge_multi_sign_request: 'compose:forge',
	deploy_built_contract_multi_sign_request: 'compose:deploy',
	import_forge_dry_run_multi_sign_request: 'compose:forge',
	build_forge_dry_run_multi_sign_payload: 'compose:forge',
	import_and_join_forge_dry_runs_multi_sign_request: 'compose:forge',
	create_joined_multi_sign_request: 'compose:multisign',
	transfer_native_gas: 'compose:transfer',
	create_bitcoin_transfer: 'compose:transfer',
	get_bitcoin_core_status: 'compose:transfer',
	get_bitcoin_security_availability: 'compose:transfer',
	get_bitcoin_security_default: 'compose:transfer',
	set_bitcoin_security_default: 'compose:transfer',
	transfer_erc20: 'compose:transfer',
	transfer_erc721: 'compose:transfer',
	transfer_ctm_erc20: 'compose:transfer',
	transfer_ctm_erc20_cross_chain: 'compose:transfer',
	// keygen_messaging
	send_key_gen_message: 'keygen_messaging',
	list_key_gen_messages: 'keygen_messaging',
	get_key_gen_message_by_id: 'keygen_messaging',
	get_key_gen_message_thread: 'keygen_messaging',
	mark_key_gen_message_read: 'keygen_messaging',
	multi_mark_key_gen_messages_read: 'keygen_messaging',
	delete_key_gen_message: 'keygen_messaging',
	multi_delete_key_gen_messages: 'keygen_messaging',
	post_key_gen_chart_attachment: 'keygen_messaging',
	get_key_gen_message_attachment: 'keygen_messaging',
	// agent
	list_environment_variables: 'agent_config',
	add_environment_variable: 'agent_config',
	remove_environment_variable: 'agent_config',
	list_mcp_servers: 'agent_mcp_servers',
	resolve_coinmarketcap_mcp_server: 'agent_mcp_servers',
	resolve_catalog_mcp_enablement: 'discovery',
	get_mcp_server: 'agent_mcp_servers',
	add_mcp_server: 'agent_mcp_servers',
	add_mcp_server_from_catalog: 'agent_mcp_servers',
	remove_mcp_server: 'agent_mcp_servers',
	set_mcp_server_flags: 'agent_mcp_servers',
	list_skills: 'agent_skills',
	get_skill: 'agent_skills',
	add_skill: 'agent_skills',
	add_skill_from_catalog: 'agent_skills',
	remove_skill: 'agent_skills',
	reset_skills_from_defaults: 'agent_skills',
	reset_skill_from_defaults: 'agent_skills',
	get_host_yaml_config: 'agent_host_yaml',
	upsert_host_yaml_config: 'agent_host_yaml',
	reset_host_yaml_from_defaults: 'agent_host_yaml',
	list_user_folder: 'agent_workspace',
	get_user_folder_file: 'agent_workspace',
	get_forum_session: 'defi:continuum-dao:forum',
	clear_forum_session: 'defi:continuum-dao:forum',
	write_user_folder_file: 'agent_workspace',
	list_database_backups: 'node_database:backup',
	check_database: 'node_database:backup',
	request_maintenance_restart_prep: 'node_database:backup',
	backup_database: 'node_database:backup',
	restore_database: 'node_database:backup',
	fetch_database_backup: 'node_database:backup',
	post_database_backup: 'node_database:backup',
	fetch_bootstrap_key: 'node_database:bootstrap',
	post_bootstrap_key: 'node_database:bootstrap',
	remove_bootstrap_key: 'node_database:bootstrap',
	fetch_added_management_key: 'node_database:added-keys',
	post_added_management_key: 'node_database:added-keys',
	remove_added_management_key: 'node_database:added-keys',
	list_cron_jobs: 'agent_cron',
	report_instant_hooks: 'agent_cron',
	get_cron_job: 'agent_cron',
	list_cron_job_runs: 'agent_cron',
	add_cron_job: 'agent_cron',
	update_cron_job: 'agent_cron',
	activate_cron_job: 'agent_cron',
	deactivate_cron_job: 'agent_cron',
	remove_cron_job: 'agent_cron',
	run_cron_job: 'agent_cron',
	add_cron_job_from_catalog: 'agent_cron',
	reset_cron_jobs_from_defaults: 'agent_cron',
	list_webhooks: 'agent_webhooks',
	get_webhook: 'agent_webhooks',
	add_webhook: 'agent_webhooks',
	add_webhook_from_catalog: 'agent_webhooks',
	update_webhook: 'agent_webhooks',
	activate_webhook: 'agent_webhooks',
	deactivate_webhook: 'agent_webhooks',
	remove_webhook: 'agent_webhooks',
	run_webhook: 'agent_webhooks',
	send_telegram_message: 'agent_telegram',
	technocore_status: 'agent_technocore',
	technocore_announce: 'agent_technocore',
	technocore_sign: 'agent_technocore',
	technocore_read_room: 'agent_technocore',
	search_telegram_messages: 'social:telegram',
	search_telegram_tickers: 'social:telegram',
	search_discord_messages: 'social:discord',
	search_discord_tickers: 'social:discord',
	search_reddit_posts: 'social:reddit',
	search_reddit_tickers: 'social:reddit',
	get_reddit_thread: 'social:reddit',
	// defi_discovery
	list_defi_protocols: 'defi_discovery',
	load_defi_protocol: 'defi_discovery',
	unload_defi_protocol: 'defi_discovery',
	get_defi_protocol_skill: 'defi_discovery',
	get_defi_protocol_supported_chains: 'defi_discovery',
	get_defi_protocol_supported_tokens: 'defi_discovery',
	get_tools_for_protocol: 'defi_discovery',
	list_tool_groups: 'discovery',
	search_continuum_tools: 'discovery',
	find_library_function: 'discovery',
	search_prediction_markets: 'prediction_markets',
	get_prediction_market: 'prediction_markets',
	list_my_prediction_markets: 'prediction_markets',
	activate_tool_group: 'discovery',
	deactivate_tool_group: 'discovery',
	list_ohlcv_sources: 'discovery',
	search_continuum_docs: 'docs',
	get_continuum_doc: 'docs',
	// chart packs (slim LLM exposure — do not use bare "chart" as a tool group)
	prepare_chart_from_rows: 'chart:core',
	prepare_chart: 'chart:core',
	list_chart_analysis_options: 'chart:core',
	list_chart_customization_options: 'chart:core',
	analyze_trend_structure: 'chart:structure',
	analyze_elliott_waves: 'chart:structure',
	analyze_key_levels: 'chart:structure',
	analyze_key_level_fibonacci: 'chart:structure',
	analyze_liquidity_depth: 'chart:structure',
	analyze_momentum: 'chart:indicators',
	analyze_range_volatility: 'chart:indicators',
	analyze_bollinger_bands: 'chart:indicators',
	analyze_donchian_breakout: 'chart:indicators',
	analyze_supertrend: 'chart:indicators',
	analyze_ichimoku: 'chart:indicators',
	analyze_z_score: 'chart:indicators',
	analyze_moving_averages: 'chart:indicators',
	analyze_macd_crossover: 'chart:indicators',
	analyze_divergence: 'chart:patterns',
	analyze_candlestick_patterns: 'chart:patterns',
	analyze_chart_patterns: 'chart:patterns',
	apply_liquidity_depth_drawings: 'chart:drawings',
	calculate_divergence_drawings: 'chart:drawings',
	apply_divergence_drawings: 'chart:drawings',
	calculate_key_levels: 'chart:drawings',
	calculate_pivot_points: 'chart:drawings',
	calculate_fibonacci_range: 'chart:drawings',
	calculate_trend_lines: 'chart:drawings',
	calculate_chart_pattern_drawings: 'chart:drawings',
	calculate_elliott_wave_drawings: 'chart:drawings',
	apply_chart_pattern_drawings: 'chart:drawings',
	apply_elliott_wave_drawings: 'chart:drawings',
	apply_trend_line_drawings: 'chart:drawings',
	apply_key_level_drawings: 'chart:drawings',
	apply_key_fib_drawings: 'chart:drawings',
	apply_chart_drawings: 'chart:drawings',
	list_trade_ideas: 'chart:trade',
	build_trade_from_trade_idea: 'chart:trade',
	build_trade_from_chart_pattern: 'chart:trade',
	build_trade_from_candlestick: 'chart:trade',
	build_trade_from_key_levels: 'chart:trade',
	build_trade_from_momentum: 'chart:trade',
	build_trade_from_divergence: 'chart:trade',
	evaluate_uniswap_tpsl_monitor: 'chart:trade',
	register_uniswap_tpsl_monitor_cron: 'agent_cron',
	submit_trade_from_consensus: 'chart:trade',
};

export const TOOL_SEARCH_TAGS: Record<string, readonly string[]> = {
	// discovery
	search_continuum_tools: ['search tools', 'find tools', 'tool search', 'what tools'],
	find_library_function: [
		'library function',
		'export name',
		'defi function',
		'market data function',
		'function arguments',
		'what does it return',
	],
	search_prediction_markets: [
		'prediction markets',
		'hedge',
		'politics',
		'election',
		'trueo',
		'yes/no',
		'expiration',
		'volume',
	],
	get_prediction_market: ['prediction market', 'trueo', 'market detail', 'yes/no', 'rules'],
	list_my_prediction_markets: ['my markets', 'my bets', 'voted', 'yes no holdings', 'trueo position'],
	ctm_trueo_fetch_chance_series: [
		'chance',
		'yes chance',
		'chance series',
		'chance history',
		'probability',
	],
	ctm_rysk_fetch_assets: ['rysk', 'assets', 'underlyings', 'collateral'],
	ctm_rysk_fetch_inventory: ['rysk', 'expiries', 'strikes', 'option chain'],
	ctm_rysk_fetch_positions: ['rysk', 'positions', 'settlement'],
	ctm_rysk_fetch_balances: ['rysk', 'maker balance', 'margin balance'],
	ctm_rysk_request_quote: ['rysk', 'quote', 'sell call', 'sell put'],
	ctm_rysk_build_confirm_multisign: ['rysk', 'confirm', 'sell option', 'eip-712'],
	ctm_rysk_build_quote_multisign: ['rysk', 'maker quote', 'rfq'],
	ctm_rysk_build_approve_collateral_multisign: ['rysk', 'approve', 'margin pool', 'collateral'],
	ctm_rysk_build_approve_margin_multisign: ['rysk', 'approve', 'mmarket', 'maker margin'],
	ctm_rysk_build_maker_transfer_multisign: ['rysk', 'deposit margin', 'withdraw margin'],
	ctm_trueo_build_wrap_tyd_multisign: [
		'mint tyd',
		'wrap tyd',
		'usdc to tyd',
		'yearn tyd',
	],
	ctm_trueo_build_unwrap_tyd_multisign: [
		'unwrap tyd',
		'tyd to usdc',
		'redeem tyd',
	],
	ctm_trueo_build_mint_multisign: [
		'trueo mint',
		'mint yes no',
		'complete set',
	],
	ctm_trueo_build_burn_multisign: [
		'trueo burn',
		'burn yes no',
		'burn tyd',
		'exit complete set',
	],
	ctm_trueo_build_redeem_multisign: [
		'trueo redeem',
		'redeem winner',
		'redeem yes no',
		'settle market',
	],
	ctm_trueo_build_swap_multisign: [
		'trueo swap',
		'buy yes',
		'buy no',
		'vote',
		'bet',
	],
	ctm_trueo_build_create_order_multisign: [
		'trueo limit',
		'limit order',
		'trueo order',
	],
	ctm_trueo_build_cancel_order_multisign: [
		'cancel order',
		'trueo cancel',
	],
	list_tool_groups: ['tool groups', 'list bundles', 'available bundles'],
	list_ohlcv_sources: [
		'ohlcv',
		'ohlcv sources',
		'chart sources',
		'data source',
		'catalog mcp',
		'coingecko',
		'binance',
		'alpaca',
		'fmp',
		'equibles',
	],
	activate_tool_group: ['activate bundle', 'load tools', 'enable group'],
	deactivate_tool_group: ['deactivate bundle', 'unload tools', 'disable group'],

	// official product docs
	search_continuum_docs: [
		'continuumdao docs',
		'official documentation',
		'search docs',
		'how to',
		'guide',
		'help',
		'tokenomics',
		'white paper',
		'provision node',
		'create mpc node',
		'install node',
		'agent provision',
	],
	get_continuum_doc: [
		'read doc',
		'fetch documentation',
		'get documentation page',
		'official docs',
		'white paper section',
		'tokenomics',
	],

	// preferred key / signer
	get_preferred_key_gen: [
		'keygen',
		'key gen',
		'preferred keygen',
		'mpc key',
		'default keygen',
		'which keygen',
	],
	post_preferred_key_gen: ['set preferred keygen', 'preferred keygen', 'default keygen'],
	get_preferred_management_signer: [
		'management',
		'ed25519',
		'signer',
		'preferred signer',
		'not keygen',
	],
	set_preferred_management_signer: [
		'preferred signer',
		'set preferred signer',
		'management signer',
		'not keygen',
	],
	get_configured_node_keys: ['group', 'peers', 'configured', 'node keys'],
	get_mqtt_tls_public_key: ['mqtt', 'tls', 'ca cert', 'relay', 'invite'],
	set_mqtt_tls_key: ['mqtt', 'tls', 'set mqtt key', 'peer', 'ca cert'],
	get_mqtt_login: ['mqtt', 'login', 'password', 'relay', 'mqtt auth'],
	set_mqtt_login: ['mqtt', 'login', 'password', 'set mqtt login', 'peer'],
	rotate_relay_mqtt_key: ['mqtt', 'rotate', 'relay', 'ca cert', 'mqtt key'],
	set_configured_nodes: ['relay', 'peer ip', 'configured nodes', 'peers'],
	get_maintenance_restart_gate: ['restart', 'compose', 'drain', 'maintenance'],

	// node health / info
	get_health: ['health', 'node health', 'status', 'is node ok', 'readiness'],
	get_docker_update_status: [
		'docker',
		'image update',
		'docker pull',
		'update status',
		'docker version',
		'previous image',
	],
	get_connectivity_health: ['connectivity', 'latency', 'peer health', 'ping'],
	get_logs: ['logs', 'node logs', 'errors'],
	node_id: ['node id', 'my node', 'public key'],
	version: ['version', 'node version'],
	get_machine_info: ['machine', 'cpu', 'memory', 'disk', 'vps'],

	// chart entry + trade builds (multisign kept here, not on chart group)
	prepare_chart: ['chart', 'plot', 'ohlcv', 'candlestick'],
	prepare_chart_from_rows: ['chart', 'plot', 'ohlcv', 'candlestick'],
	list_chart_analysis_options: ['chart', 'analysis', 'analysis options'],
	list_chart_customization_options: ['chart', 'indicators', 'customization', 'overlays'],
	list_trade_ideas: ['chart', 'trade', 'trade ideas'],
	build_trade_from_trade_idea: ['chart', 'trade', 'multisign', 'build trade'],
	build_trade_from_chart_pattern: ['chart', 'trade', 'multisign', 'chart pattern trade'],
	build_trade_from_candlestick: ['chart', 'trade', 'multisign', 'candlestick trade'],
	build_trade_from_key_levels: ['chart', 'trade', 'multisign', 'key levels trade'],
	build_trade_from_momentum: ['chart', 'trade', 'multisign', 'momentum trade'],
	build_trade_from_divergence: ['chart', 'trade', 'multisign', 'divergence trade'],
	submit_trade_from_consensus: ['consensus trade', 'submit trade', 'cron trade'],
	evaluate_uniswap_tpsl_monitor: [
		'tpsl',
		'take profit',
		'stop loss',
		'uniswap monitor',
	],

	// registries
	get_chain_registry: ['chain', 'chains', 'rpc', 'gas', 'registry', 'hyperliquid', 'hyperevm'],
	add_to_chain_registry: [
		'chain',
		'add chain',
		'rpc',
		'registry',
		'configure chain',
		'hyperliquid',
		'hyperevm',
		'hyperliquid chain',
	],
	remove_from_chain_registry: ['chain', 'remove chain', 'registry'],
	get_address_book_registry: [
		'address book',
		'contacts',
		'contact',
		'saved address',
		'saved contacts',
		'0zk',
	],
	add_to_address_book_registry: ['address book', 'add contact', 'save address', '0zk'],
	remove_from_address_book_registry: ['address book', 'remove contact', 'delete address', '0zk'],
	get_token_registry: ['token', 'tokens', 'registry', 'saved token', 'erc721', 'nft', 'tokenuri', 'symbolurl'],
	add_to_token_registry: ['token', 'add token', 'registry'],
	remove_from_token_registry: ['token', 'remove token', 'registry'],
	resolve_token_image: [
		'image',
		'nft',
		'erc721',
		'tokenuri',
		'token uri',
		'ipfs',
		'thumbnail',
		'ctmrwa1',
		'symbol url',
		'show nft',
	],

	// group requests (newGroupRequest / agree)
	list_group_requests: [
		'group',
		'groups',
		'group request',
		'group requests',
		'peers',
		'pending group',
		'list groups',
		'list group requests',
	],
	list_group_results: ['group', 'groups', 'group result', 'formed group', 'list groups'],
	create_group_request: [
		'group',
		'groups',
		'group request',
		'create group',
		'form group',
		'new group request',
		'peers',
	],
	accept_group_request: [
		'group',
		'groups',
		'accept group',
		'join group',
		'agree',
		'agree to group',
		'agree to group request',
		'agree group request',
		'accept group request',
	],

	// keygen requests
	list_key_gen_requests: [
		'keygen request',
		'key gen request',
		'keygen requests',
		'list keygen',
		'pending keygen',
	],
	create_key_gen_request: [
		'keygen request',
		'key gen request',
		'create keygen',
		'new keygen',
		'generate key',
		'start keygen',
	],
	accept_key_gen_request: [
		'agree',
		'agree to keygen',
		'agree to key gen',
		'agree to keygen request',
		'agree to key gen request',
		'accept keygen',
		'accept key gen request',
		'join keygen',
	],
	get_key_gen_request_by_id: ['keygen request', 'get keygen', 'key gen request'],
	fetch_key_gen_result: [
		'keygen result',
		'ethereum address',
		'executor address',
		'wallet address',
	],

	// MultiSign / sign requests (read vs agree)
	list_sign_requests: [
		'sign request',
		'sign requests',
		'multisign request',
		'multi sign request',
		'list sign requests',
		'pending sign',
		'live sign',
	],
	list_sign_requests_awaiting_join: [
		'sign request',
		'awaiting join',
		'join tab',
		'pending agree',
		'needs agreement',
		'local agreement pending',
		'agree pending',
	],
	get_sign_request_by_id: ['sign request', 'get sign request', 'sign request detail'],
	get_sign_request_status: ['sign request status', 'lifecycle', 'ready to broadcast'],
	list_sign_requests_ready: ['ready for get sig', 'quorum ready', 'ready to sign'],
	get_sign_result_summary: ['sign result', 'ready to broadcast', 'get sig done'],
	get_multi_sign_gas_options: ['gas options', 'custom gas', 'fee speed', 'get sig fee'],
	wait_for_sign_request_ready: ['wait ready', 'poll sign ready'],
	sign_request_agree: [
		'agree',
		'agree to sign',
		'agree to sign request',
		'agree to multisign',
		'agree sign request',
		'accept sign request',
		'reject sign request',
		'reject multisign',
		'approve sign request',
		'multisign approve',
		'join agree',
	],
	shelve_sign_request: ['shelve', 'shelve sign request', 'pause sign request'],

	// execute
	trigger_sign_result: ['get sig', 'trigger sign', 'mpc signing', 'trigger get sig'],
	broadcast_sign_result: ['broadcast', 'execute on chain', 'send transaction', 'execute sign', 'bitcoin', 'btc'],
	create_bitcoin_transfer: [
		'send btc',
		'send bitcoin',
		'bitcoin transfer',
		'sats',
		'satoshis',
		'taproot',
		'segwit',
	],
	get_bitcoin_core_status: [
		'bitcoin core',
		'bitcoin core node',
		'bitcoin core status',
		'bitcoin node',
		'pruned node',
		'btc node',
	],
	get_bitcoin_security_availability: [
		'bitcoin core',
		'bitcoin core node',
		'bitcoin node',
		'keygen bitcoin',
		'security server',
		'caught up',
		'extra security check',
		'btc security',
	],
	get_bitcoin_security_default: ['bitcoin security', 'btc security default', 'extra security check'],
	set_bitcoin_security_default: [
		'bitcoin security default',
		'turn default btc security checks on',
		'turn default btc security checks off',
	],
	bump_or_cancel_sign_result: ['bump gas', 'cancel stuck', 'replace transaction'],
	tx_params_from_get_sign_request_id_data: ['tx params', 'transaction params'],

	// compose / transfers
	transfer_native_gas: ['transfer', 'send eth', 'send gas', 'native transfer', 'top up gas'],
	transfer_erc20: ['transfer', 'send token', 'send erc20', 'erc20 transfer'],
	transfer_erc721: ['transfer', 'send nft', 'erc721', 'nft transfer'],
	transfer_ctm_erc20: ['transfer', 'send ctm', 'ctm transfer'],
	transfer_ctm_erc20_cross_chain: [
		'transfer',
		'bridge ctm',
		'cross chain ctm',
		'c3transfer',
	],
	create_compose_multi_sign_request: [
		'compose',
		'batch multisign',
		'create multisign',
		'create sign request',
		'sign request',
	],
	create_compose_eip712_multi_sign_request: [
		'compose',
		'eip712',
		'typed data',
		'batch signatures',
		'create multisign',
		'create sign request',
	],
	create_forge_multi_sign_request: [
		'forge',
		'foundry',
		'broadcast json',
		'inline broadcast json',
		'create multisign',
		'create sign request',
	],
	deploy_built_contract_multi_sign_request: [
		'deploy contract',
		'deploy built contract',
		'deploy later',
		'multi-sign deploy',
	],
	import_forge_dry_run_multi_sign_request: [
		'forge',
		'foundry',
		'foundry import',
		'compose import',
		'import script',
		'dry run',
		'run-latest',
		'broadcast import',
		'create multisign',
		'create sign request',
	],
	build_forge_dry_run_multi_sign_payload: [
		'forge',
		'foundry',
		'dry run',
		'build payload',
		'helper json',
		'multisign',
	],
	import_and_join_forge_dry_runs_multi_sign_request: [
		'forge',
		'foundry',
		'dry run',
		'join',
		'batch multisign',
		'create sign request',
	],
	create_joined_multi_sign_request: [
		'join multisign',
		'batch join',
		'joined multisign',
		'create sign request',
	],

	// defi discovery
	list_defi_protocols: [
		'defi',
		'protocol',
		'protocols',
		'list protocols',
		'available protocols',
		'what protocols',
		// Brands on list/load tools only (not group-wide).
		'uniswap',
		'aave',
		'gmx',
		'hyperliquid',
		'arcus',
		'compound',
		'compound iii',
		'compound v3',
		'maple',
		'syrup',
		'trueo',
	],
	load_defi_protocol: [
		'defi',
		'protocol',
		'load protocol',
		'load defi',
		'enable protocol',
		'activate protocol',
		'defi tools',
		'uniswap',
		'aave',
		'gmx',
		'hyperliquid',
		'arcus',
		'compound',
		'compound iii',
		'compound v3',
		'maple',
		'syrup',
		'trueo',
	],
	unload_defi_protocol: ['defi', 'protocol', 'unload protocol'],
	get_defi_protocol_skill: ['defi skill', 'protocol skill', 'skill md'],
	get_defi_protocol_supported_chains: ['protocol chains', 'defi chains'],
	get_defi_protocol_supported_tokens: ['protocol tokens', 'defi tokens'],
	get_tools_for_protocol: ['protocol tools', 'defi tools list'],

	// agent cron / skills / webhooks / config
	list_cron_jobs: ['cron', 'scheduled jobs', 'list cron'],
	report_instant_hooks: [
		'instant hook',
		'auto accept',
		'auto sign',
		'auto broadcast',
		'sign request agree hook',
		'telegram notify',
	],
	add_cron_job: ['cron', 'schedule job', 'create cron', 'every n minutes'],
	run_cron_job: ['run cron', 'trigger cron'],
	update_cron_job: ['update cron', 'edit cron'],
	activate_cron_job: ['activate cron', 'enable cron'],
	deactivate_cron_job: ['deactivate cron', 'disable cron'],
	list_skills: ['skills', 'agent skills', 'list skills'],
	get_skill: ['skill', 'get skill', 'read skill'],
	add_skill: ['add skill', 'create skill', 'skill markdown'],
	add_skill_from_catalog: [
		'skill catalog',
		'catalog skill',
		'install skill',
		'add skill from catalog',
	],
	remove_skill: ['remove skill', 'delete skill'],
	reset_skill_from_defaults: ['upgrade skill', 'reset skill', 'skill defaults'],
	reset_skills_from_defaults: ['reset all skills', 'refresh skills'],
	add_cron_job_from_catalog: ['cron catalog', 'install cron', 'catalog cron'],
	reset_cron_jobs_from_defaults: ['reset cron', 'refresh cron defaults'],
	get_host_yaml_config: ['host yaml', 'get yaml', 'trade-desk', 'protocol-trade'],
	upsert_host_yaml_config: ['save yaml', 'write host yaml'],
	reset_host_yaml_from_defaults: ['upgrade yaml', 'reset host yaml'],
	list_user_folder: ['workspace', 'user folder', 'list files', 'browse files'],
	get_user_folder_file: ['workspace', 'user folder', 'read file', 'download file'],
	get_forum_session: ['forum session', 'forum ticket', 'forum sign in', 'already signed in'],
	clear_forum_session: ['forum sign out', 'clear forum session', 'forum ticket'],
	write_user_folder_file: ['workspace', 'user folder', 'upload file', 'write file'],
	list_webhooks: ['webhooks', 'inbound webhook', 'list webhooks'],
	send_telegram_message: [
		'telegram',
		'send telegram',
		'notify telegram',
		'telegram notify',
		'telegram message',
	],
	technocore_status: ['technocore', 'technocore did', 'technocore key'],
	technocore_announce: [
		'technocore announce',
		'technocore post',
		'discovery flare',
		'announce room',
	],
	technocore_sign: ['technocore sign', 'technocore signature', 'did:key sign'],
	technocore_read_room: ['technocore room', 'read technocore', 'technocore.chat'],
	search_telegram_messages: [
		'telegram search',
		'search telegram',
		'telegram channel search',
		'telegram messages',
	],
	search_telegram_tickers: [
		'telegram ticker',
		'token mention',
		'cashtag',
		'telegram token',
		'$ ticker',
	],
	search_discord_messages: [
		'discord search',
		'search discord',
		'discord messages',
		'discord mention',
		'discord server search',
	],
	search_discord_tickers: [
		'discord ticker',
		'token mention',
		'cashtag',
		'discord token',
		'$ ticker',
	],
	search_reddit_posts: [
		'reddit search',
		'search reddit',
		'subreddit search',
		'reddit posts',
	],
	search_reddit_tickers: [
		'reddit ticker',
		'token mention',
		'cashtag',
		'reddit token',
		'$ ticker',
	],
	get_reddit_thread: [
		'reddit thread',
		'reddit comments',
		'reddit discussion',
		'fetch thread',
	],
	add_webhook: ['add webhook', 'create webhook'],
	add_webhook_from_catalog: ['webhook catalog', 'catalog webhook'],
	list_environment_variables: ['env var', 'environment variables', 'secrets'],
	add_environment_variable: ['env var', 'add secret', 'set variable'],
	remove_environment_variable: ['env var', 'remove secret'],
	list_mcp_servers: ['mcp server', 'list mcp', 'mcp catalog'],
	resolve_catalog_mcp_enablement: [
		'catalog mcp',
		'add from repository',
		'enable mcp',
		'continuumdao-tokenomics',
		'tokenomics mcp',
		'circulating supply',
		'veCTM',
		'compose proposal',
		'block explorer',
		'dune analytics',
		'sec filing',
		'edgartools',
		'default browser',
		'agent defaults',
	],
	add_mcp_server: ['add mcp', 'mcp server'],
	add_mcp_server_from_catalog: ['mcp catalog', 'catalog mcp'],

	// keygen messaging
	send_key_gen_message: ['keygen message', 'send message', 'message peers'],
	list_key_gen_messages: ['keygen message', 'inbox', 'list messages'],
	get_key_gen_message_thread: ['message thread', 'conversation'],
	ctm_continuum_dao_compose_proposal_action: [
		'compose proposal',
		'draft proposal',
		'function abi',
		'lookup function',
		'proposal action',
		'validate parameters',
		'forge script',
		'etherscan abi',
	],
};

/** DeFi protocol tool pack within `defi:<protocolId>:<pack>`. */
export const DEFI_PROTOCOL_PACKS = [
	'market-data',
	'trading',
	'other',
	'forum',
	'governance-read',
	'governance-write',
	'lp',
	'swaps',
	'rewards',
	'orders',
	'transfer',
	'staking',
	'vault',
	'lend',
	'blue',
	'midnight',
	'spot',
	'perps',
	'liquidity',
	'mint-redeem',
	'options',
	'competition',
	'pro',
	'trade',
	'margin',
] as const;

export type DefiProtocolPack = (typeof DEFI_PROTOCOL_PACKS)[number];

function classifyContinuumDaoPack(toolNameLower: string): DefiProtocolPack | null {
	if (!toolNameLower.includes('continuum_dao')) {
		return null;
	}
	// load_defi_protocol activates the market-data pack. Search and the paid-month
	// alternative have to be in that pack or the chat cannot call them.
	if (
		toolNameLower.includes('continuum_dao_marketplace_fee_alternative') ||
		toolNameLower.includes('continuum_dao_marketplace_search')
	) {
		return 'market-data';
	}
	if (
		toolNameLower.includes('_forum_') ||
		toolNameLower.includes('_mpa_') ||
		toolNameLower.includes('technocore')
	) {
		return 'forum';
	}
	if (toolNameLower.includes('build_') && toolNameLower.includes('multisign')) {
		return 'governance-write';
	}
	if (
		toolNameLower.includes('register_proposal') ||
		toolNameLower.includes('simulate_proposal') ||
		toolNameLower.includes('compose_proposal')
	) {
		return 'governance-write';
	}
	if (toolNameLower.includes('fetch_') || toolNameLower.includes('explain_proposal')) {
		return 'governance-read';
	}
	return 'other';
}

function classifyHyperliquidPack(toolNameLower: string): DefiProtocolPack | null {
	if (toolNameLower.includes('hyperliquid_outcome')) {
		return null;
	}
	if (!toolNameLower.includes('hyperliquid')) {
		return null;
	}
	if (toolNameLower.includes('fetch_lend') || toolNameLower.includes('build_lend')) {
		return 'lend';
	}
	if (toolNameLower.includes('fetch_delegations') || toolNameLower.includes('fetch_staking_summary')) {
		return 'staking';
	}
	if (toolNameLower.includes('build_') && toolNameLower.includes('multisign')) {
		if (
			toolNameLower.includes('limit_order') ||
			toolNameLower.includes('trailing_stop') ||
			toolNameLower.includes('cancel') ||
			toolNameLower.includes('close') ||
			toolNameLower.includes('update_leverage')
		) {
			return 'orders';
		}
		if (
			toolNameLower.includes('usd_transfer') ||
			toolNameLower.includes('bridge_deposit') ||
			toolNameLower.includes('bridge_withdraw') ||
			toolNameLower.includes('core_to_evm') ||
			toolNameLower.includes('evm_to_core')
		) {
			return 'transfer';
		}
		if (
			toolNameLower.includes('stake') ||
			toolNameLower.includes('unstake') ||
			toolNameLower.includes('delegate') ||
			toolNameLower.includes('undelegate') ||
			toolNameLower.includes('vault_deposit') ||
			toolNameLower.includes('vault_withdraw')
		) {
			return 'staking';
		}
		return 'trading';
	}
	return null;
}

function classifyPendlePack(toolNameLower: string): DefiProtocolPack | null {
	if (!toolNameLower.includes('pendle')) {
		return null;
	}
	if (
		toolNameLower.includes('merkle') ||
		toolNameLower.includes('redeem_rewards') ||
		(toolNameLower.includes('claim') && !toolNameLower.includes('liquidity'))
	) {
		return 'rewards';
	}
	if (
		toolNameLower.includes('fetch_positions') ||
		toolNameLower.includes('add_liquidity') ||
		toolNameLower.includes('remove_liquidity') ||
		toolNameLower.includes('liquidity')
	) {
		return 'lp';
	}
	if (toolNameLower.includes('swap')) {
		return 'swaps';
	}
	if (toolNameLower.includes('mint') || toolNameLower.includes('redeem')) {
		return 'mint-redeem';
	}
	if (
		toolNameLower.includes('search') ||
		toolNameLower.includes('fetch_markets') ||
		toolNameLower.includes('fetch_prices')
	) {
		return 'market-data';
	}
	return null;
}

function classifyAerodromePack(toolNameLower: string): DefiProtocolPack | null {
	if (!toolNameLower.includes('aerodrome')) {
		return null;
	}
	if (
		toolNameLower.includes('claim_fees') ||
		toolNameLower.includes('cl_collect') ||
		toolNameLower.includes('claim_emissions')
	) {
		return 'rewards';
	}
	if (
		toolNameLower.includes('add_liquidity') ||
		toolNameLower.includes('remove_liquidity') ||
		toolNameLower.includes('quote_add_liquidity') ||
		toolNameLower.includes('quote_cl') ||
		toolNameLower.includes('_cl_') ||
		toolNameLower.includes('gauge_stake') ||
		toolNameLower.includes('gauge_unstake')
	) {
		return 'lp';
	}
	if (toolNameLower.includes('build_swap') || toolNameLower.includes('_quote')) {
		if (toolNameLower.includes('build_swap')) return 'swaps';
		if (
			toolNameLower.includes('quote_add') ||
			toolNameLower.includes('quote_cl')
		) {
			return 'lp';
		}
		return 'market-data';
	}
	if (
		toolNameLower.includes('discover_pools') ||
		toolNameLower.includes('fetch_listed') ||
		toolNameLower.includes('fetch_pools') ||
		toolNameLower.includes('fetch_positions') ||
		toolNameLower.includes('fetch_lp_yields') ||
		toolNameLower.includes('fetch_stock_lp_yields')
	) {
		return 'market-data';
	}
	return null;
}

function classifyUniswapPack(toolNameLower: string): DefiProtocolPack | null {
	if (!toolNameLower.includes('uniswap')) {
		return null;
	}
	if (toolNameLower.includes('fetch_ohlcv')) {
		return 'market-data';
	}
	if (toolNameLower.includes('collect_fees') || toolNameLower.includes('_lp_collect')) {
		return 'rewards';
	}
	if (
		toolNameLower.includes('_quote') ||
		toolNameLower.includes('create_swap') ||
		toolNameLower.includes('build_swap') ||
		toolNameLower.includes('limit_order') ||
		toolNameLower.includes('fetch_limit_orders')
	) {
		return 'swaps';
	}
	if (
		toolNameLower.includes('_lp_') ||
		toolNameLower.includes('register_position') ||
		toolNameLower.includes('check_permissions') ||
		toolNameLower.includes('kyc_apply') ||
		toolNameLower.includes('allowlist') ||
		toolNameLower.includes('list_lp_pools') ||
		toolNameLower.includes('mint_liquidity') ||
		toolNameLower.includes('increase_liquidity') ||
		toolNameLower.includes('decrease_liquidity')
	) {
		return 'lp';
	}
	return null;
}

function classifyEulerV2Pack(toolNameLower: string): DefiProtocolPack | null {
	if (!toolNameLower.includes('euler_v2')) {
		return null;
	}
	if (toolNameLower.includes('merkl')) {
		return 'rewards';
	}
	return null;
}

function classifyAaveV4Pack(toolNameLower: string): DefiProtocolPack | null {
	if (!toolNameLower.includes('aave_v4')) {
		return null;
	}
	if (toolNameLower.includes('merkl')) {
		return 'rewards';
	}
	if (
		toolNameLower.includes('quote_') ||
		toolNameLower.includes('prepare_order') ||
		toolNameLower.includes('submit_order') ||
		toolNameLower.includes('liquidate') ||
		toolNameLower.includes('position_manager') ||
		toolNameLower.includes('update_conditions')
	) {
		return 'pro';
	}
	if (toolNameLower.includes('fetch_spokes') || toolNameLower.includes('fetch_positions') || toolNameLower.includes('fetch_market')) {
		return 'market-data';
	}
	return null;
}

function classifyMorphoPack(toolNameLower: string): DefiProtocolPack | null {
	if (!toolNameLower.includes('morpho')) {
		return null;
	}
	if (toolNameLower.includes('merkl')) {
		return 'rewards';
	}
	if (toolNameLower.includes('vault') || toolNameLower.includes('earn_vault')) {
		return 'vault';
	}
	if (
		toolNameLower.includes('stock_markets') ||
		toolNameLower.includes('blue_supply') ||
		(toolNameLower.includes('blue_withdraw') && !toolNameLower.includes('collateral')) ||
		toolNameLower.includes('midnight_lend') ||
		toolNameLower.includes('midnight_cancel_lend')
	) {
		return 'lend';
	}
	if (toolNameLower.includes('blue')) {
		return 'blue';
	}
	if (toolNameLower.includes('midnight')) {
		return 'midnight';
	}
	return null;
}

function classifyArcusPack(toolNameLower: string): DefiProtocolPack | null {
	if (!toolNameLower.includes('arcus')) {
		return null;
	}
	if (toolNameLower.includes('build_') && toolNameLower.includes('multisign')) {
		if (toolNameLower.includes('create_api_key')) {
			return 'other';
		}
		if (toolNameLower.includes('_spot_')) {
			return 'spot';
		}
		if (toolNameLower.includes('deposit') || toolNameLower.includes('withdraw')) {
			return 'transfer';
		}
		if (
			toolNameLower.includes('place_order') ||
			toolNameLower.includes('cancel_order') ||
			toolNameLower.includes('close') ||
			toolNameLower.includes('leverage')
		) {
			return 'orders';
		}
	}
	if (toolNameLower.includes('fetch_account') || toolNameLower.includes('create_api_key')) {
		return 'other';
	}
	return null;
}

function classifyRailgunPack(toolNameLower: string): DefiProtocolPack | null {
	if (!toolNameLower.includes('railgun')) {
		return null;
	}
	if (
		toolNameLower.includes('fetch_popular_assets') ||
		toolNameLower.includes('fetch_private_balances')
	) {
		return 'market-data';
	}
	if (
		toolNameLower.includes('private_transfer') ||
		toolNameLower.includes('unshield') ||
		toolNameLower.includes('build_shield') ||
		toolNameLower.includes('ensure_wallet') ||
		toolNameLower.includes('agree_spend') ||
		toolNameLower.includes('fee_quote') ||
		toolNameLower.includes('list_broadcasters') ||
		toolNameLower.includes('list_spends') ||
		toolNameLower.includes('unwrap')
	) {
		return 'trading';
	}
	return null;
}

function classifyGmxPack(toolNameLower: string): DefiProtocolPack | null {
	if (!toolNameLower.includes('gmx')) {
		return null;
	}
	if (
		toolNameLower.includes('stake_gmx') ||
		toolNameLower.includes('unstake_gmx') ||
		toolNameLower.includes('staking_power')
	) {
		return 'staking';
	}
	if (
		toolNameLower.includes('_gm_') ||
		toolNameLower.includes('gm_deposit') ||
		toolNameLower.includes('gm_withdraw')
	) {
		return 'liquidity';
	}
	if (
		toolNameLower.includes('build_increase') ||
		toolNameLower.includes('build_decrease') ||
		toolNameLower.includes('build_cancel') ||
		toolNameLower.includes('fetch_orders')
	) {
		return 'perps';
	}
	return null;
}

function classifyRyskPack(toolNameLower: string): DefiProtocolPack | null {
	if (!toolNameLower.includes('rysk')) return null;
	if (toolNameLower.includes('approve_margin') || toolNameLower.includes('maker_transfer')) {
		return 'margin';
	}
	if (
		toolNameLower.includes('request_quote') ||
		toolNameLower.includes('build_confirm') ||
		toolNameLower.includes('build_quote') ||
		toolNameLower.includes('approve_collateral')
	) {
		return 'trade';
	}
	if (toolNameLower.includes('fetch_')) return 'market-data';
	return 'trade';
}

function classifyDerivePack(toolNameLower: string): DefiProtocolPack | null {
	if (!toolNameLower.includes('derive')) return null;
	if (toolNameLower.includes('competition')) return 'competition';
	if (
		toolNameLower.includes('option_chain') ||
		toolNameLower.includes('option_underlyings') ||
		toolNameLower.includes('fetch_tickers') ||
		toolNameLower.includes('search_instruments') ||
		toolNameLower.includes('order_quote') ||
		toolNameLower.includes('fetch_positions') ||
		toolNameLower.includes('settlement') ||
		toolNameLower.includes('signed_feed') ||
		toolNameLower.includes('strategy_legs') ||
		toolNameLower.includes('margin_simulation') ||
		toolNameLower.includes('rfq') ||
		toolNameLower.includes('quote')
	) {
		return 'options';
	}
	if (
		toolNameLower.includes('hedge_book') ||
		toolNameLower.includes('mmp') ||
		toolNameLower.includes('place_order') ||
		toolNameLower.includes('replace_order') ||
		toolNameLower.includes('close_perp') ||
		toolNameLower.includes('close_option') ||
		toolNameLower.includes('settle_option') ||
		toolNameLower.includes('perp_bracket') ||
		toolNameLower.includes('perp_protection') ||
		toolNameLower.includes('cancel')
	) {
		return 'orders';
	}
	if (
		toolNameLower.includes('block_trade') ||
		toolNameLower.includes('deposit') ||
		toolNameLower.includes('transfer') ||
		toolNameLower.includes('withdraw') ||
		toolNameLower.includes('subaccount') ||
		toolNameLower.includes('portfolio') ||
		toolNameLower.includes('margin') ||
		toolNameLower.includes('risk_universe') ||
		toolNameLower.includes('pending_deposit') ||
		toolNameLower.includes('session_key') ||
		toolNameLower.includes('owner_login') ||
		toolNameLower.includes('open_orders')
	) {
		return 'transfer';
	}
	return 'market-data';
}

function classifyParadexPack(toolNameLower: string): DefiProtocolPack | null {
	if (!toolNameLower.includes('paradex')) return null;
	if (toolNameLower.includes('option_chain')) return 'options';
	if (
		toolNameLower.includes('place_order') ||
		toolNameLower.includes('modify_order') ||
		toolNameLower.includes('close_perp') ||
		toolNameLower.includes('perp_bracket') ||
		toolNameLower.includes('perp_protection') ||
		toolNameLower.includes('twap') ||
		toolNameLower.includes('algo') ||
		toolNameLower.includes('cancel')
	) {
		return 'orders';
	}
	if (
		toolNameLower.includes('deposit') ||
		toolNameLower.includes('onboarding') ||
		toolNameLower.includes('auth') ||
		toolNameLower.includes('account') ||
		toolNameLower.includes('set_account_margin') ||
		toolNameLower.includes('balance') ||
		toolNameLower.includes('position') ||
		toolNameLower.includes('open_orders') ||
		toolNameLower.includes('orders_history') ||
		toolNameLower.includes('fetch_order') ||
		toolNameLower.includes('fills') ||
		toolNameLower.includes('transfers') ||
		toolNameLower.includes('transactions') ||
		toolNameLower.includes('funding_payments') ||
		toolNameLower.includes('liquidations') ||
		toolNameLower.includes('tradebusts') ||
		toolNameLower.includes('resolve_account')
	) {
		return 'transfer';
	}
	return 'market-data';
}

export function classifyDefiToolPack(toolName: string): DefiProtocolPack {
	const n = stripMcpToolServerPrefix(toolName).toLowerCase();
	const dao = classifyContinuumDaoPack(n);
	if (dao) {
		return dao;
	}
	const hl = classifyHyperliquidPack(n);
	if (hl) {
		return hl;
	}
	const derive = classifyDerivePack(n);
	if (derive) {
		return derive;
	}
	const paradex = classifyParadexPack(n);
	if (paradex) {
		return paradex;
	}
	const rysk = classifyRyskPack(n);
	if (rysk) {
		return rysk;
	}
	const uni = classifyUniswapPack(n);
	if (uni) {
		return uni;
	}
	const aero = classifyAerodromePack(n);
	if (aero) {
		return aero;
	}
	const pendle = classifyPendlePack(n);
	if (pendle) {
		return pendle;
	}
	const morpho = classifyMorphoPack(n);
	if (morpho) {
		return morpho;
	}
	const aave = classifyAaveV4Pack(n);
	if (aave) {
		return aave;
	}
	const euler = classifyEulerV2Pack(n);
	if (euler) {
		return euler;
	}
	const arcus = classifyArcusPack(n);
	if (arcus) {
		return arcus;
	}
	const gmx = classifyGmxPack(n);
	if (gmx) {
		return gmx;
	}
	const railgun = classifyRailgunPack(n);
	if (railgun) {
		return railgun;
	}
	if (n.includes('thorchain')) {
		if (n.includes('build_') && n.includes('multisign')) return 'trading';
		if (n.includes('fetch_pools') || n.includes('fetch_quote')) return 'market-data';
	}
	if (
		(n.includes('build_') && n.includes('multisign')) ||
		n.includes('create_swap') ||
		n.includes('_place_') ||
		n.includes('cancel_order') ||
		n.includes('_close_position') ||
		n.includes('close_position')
	) {
		return 'trading';
	}
	if (
		n.includes('fetch_ohlcv') ||
		n.includes('fetch_chance_series') ||
		n.includes('fetch_categories') ||
		n.includes('fetch_trending') ||
		n.includes('fetch_orderbook') ||
		n.includes('fetch_market') ||
		n.includes('fetch_account') ||
		n.includes('fetch_open_context') ||
		n.includes('search_markets') ||
		n.includes('market_snapshot') ||
		n.includes('fetch_open_orders') ||
		n.includes('fetch_positions') ||
		n.includes('usd_class_balances') ||
		n.includes('fetch_vaults') ||
		n.includes('fetch_vault_apys') ||
		n.includes('fetch_stock_markets') ||
		n.includes('fetch_steth_apr') ||
		n.includes('fetch_susds_rate') ||
		n.includes('fetch_susde_apy') ||
		n.includes('fetch_earn_vaults') ||
		n.includes('fetch_important_pools') ||
		n.includes('fetch_lp_yields') ||
		n.includes('user_vault_equities') ||
		(n.includes('_quote') && !n.includes('build'))
	) {
		return 'market-data';
	}
	return 'other';
}

export function defiProtocolPackGroupId(
	protocolId: string,
	pack: DefiProtocolPack = 'market-data',
): string {
	return `defi:${protocolId.trim()}:${pack}`;
}

/** Expand activate_tool_group aliases to concrete pack ids. */
export function resolveActivateGroupIds(groupId: string): string[] {
	const id = groupId.trim();
	if (!id) {
		return [];
	}
	const aliased = GROUP_ACTIVATE_ALIASES[id];
	if (aliased) {
		return [...aliased];
	}
	// defi:<protocol> (no pack) → market-data only
	if (id.startsWith('defi:')) {
		const parts = id.split(':');
		if (parts.length === 2 && parts[1]) {
			return [defiProtocolPackGroupId(parts[1], 'market-data')];
		}
	}
	return [id];
}

export function isChartFamilyGroupId(groupId: string): boolean {
	return groupId === 'chart' || groupId.startsWith('chart:');
}

export function resolveToolGroupId(
	name: string,
	options?: {protocolId?: string},
): string {
	const bare = stripMcpToolServerPrefix(name);
	if (TOOL_GROUP_BY_NAME[bare]) {
		return TOOL_GROUP_BY_NAME[bare];
	}
	if (TOOL_GROUP_BY_NAME[name]) {
		return TOOL_GROUP_BY_NAME[name];
	}
	if (options?.protocolId) {
		return defiProtocolPackGroupId(options.protocolId, classifyDefiToolPack(bare));
	}
	if (bare.startsWith('ctm_') || name.startsWith('ctm_')) {
		return 'defi:unknown:other';
	}
	return 'unknown';
}

/** Hub prefixes catalog tools as `{serverId}__{toolName}`. */
export function stripMcpToolServerPrefix(name: string): string {
	const idx = name.indexOf('__');
	if (idx <= 0) {
		return name;
	}
	return name.slice(idx + 2);
}

export function isToolPinnedAtInit(name: string, groupId: string, pinnedGroups: ReadonlySet<string>): boolean {
	if (!PINNED_TOOL_NAMES.has(name)) return false;
	if (pinnedGroups.has(groupId) || groupId === 'discovery') return true;
	// These stay visible so a Bitcoin send asks about the extra check before a payment is created.
	return (
		name === 'create_bitcoin_transfer' ||
		name === 'get_bitcoin_core_status' ||
		name === 'get_bitcoin_security_availability' ||
		name === 'get_bitcoin_security_default' ||
		name === 'set_bitcoin_security_default'
	);
}

export function parsePinnedGroupsFromEnv(raw: string | undefined): Set<string> {
	if (!raw?.trim()) {
		return new Set(DEFAULT_PINNED_GROUPS);
	}
	return new Set(
		raw
			.split(',')
			.map(s => s.trim())
			.filter(Boolean),
	);
}
