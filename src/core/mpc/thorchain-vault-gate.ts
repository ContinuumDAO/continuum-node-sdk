import type {SdkResult} from '../result.js';

const THORNODE_BASE = 'https://gateway.liquify.com/chain/thorchain_api';

type InboundRow = {
	chain?: string;
	address?: string;
	halted?: boolean;
	global_trading_paused?: boolean;
	chain_trading_paused?: boolean;
};

type AsgardVault = {
	status?: string;
	addresses?: Array<{chain?: string; address?: string}>;
};

async function thorchainGet<T>(path: string): Promise<T> {
	let res: Response;
	try {
		res = await fetch(`${THORNODE_BASE}${path}`, {cache: 'no-store'});
	} catch (error) {
		const message = error instanceof Error ? error.message : 'Could not read THORChain.';
		const cause = error instanceof Error && error.cause instanceof Error ? error.cause.message : '';
		throw new Error(cause && !message.includes(cause) ? `${message} (${cause})` : message);
	}
	const text = await res.text();
	let body: T & {message?: string};
	try {
		body = JSON.parse(text) as T & {message?: string};
	} catch {
		if (!res.ok) throw new Error(text.slice(0, 240) || `THORChain HTTP ${res.status}`);
		throw new Error(text.slice(0, 240) || `THORChain HTTP ${res.status}`);
	}
	if (!res.ok) {
		const message = body.message || text.slice(0, 240) || `THORChain HTTP ${res.status}`;
		if (/trading is halted/i.test(message)) {
			throw new Error('THORChain trading is halted for this swap.');
		}
		throw new Error(message);
	}
	return body;
}

function sameAddress(a: string, b: string): boolean {
	return a.trim().toLowerCase() === b.trim().toLowerCase();
}

/**
 * Broadcast gate. A passed quote expiry is not a reason to refuse.
 * A changed or halted vault is.
 */
export async function assertThorchainVaultUnchanged(args: {
	chain: string;
	inboundAddress: string;
}): Promise<SdkResult<true>> {
	const chain = args.chain.trim().toUpperCase();
	const inbound = args.inboundAddress.trim();
	if (!chain || !inbound) return {ok: false, reason: 'THORChain quote is missing its vault address.'};
	let rows: InboundRow[];
	let vaults: AsgardVault[];
	try {
		[rows, vaults] = await Promise.all([
			thorchainGet<InboundRow[]>('/thorchain/inbound_addresses'),
			thorchainGet<AsgardVault[]>('/thorchain/vaults/asgard'),
		]);
	} catch (error) {
		return {ok: false, reason: error instanceof Error ? error.message : 'Could not read THORChain vaults.'};
	}
	const row = (Array.isArray(rows) ? rows : []).find((item) => item.chain?.toUpperCase() === chain);
	if (!row?.address) return {ok: false, reason: `THORChain has no inbound address for ${chain}.`};
	if (row.halted || row.global_trading_paused || row.chain_trading_paused) {
		return {ok: false, reason: `THORChain trading is halted on ${chain}.`};
	}
	if (!sameAddress(row.address, inbound)) {
		return {ok: false, reason: 'THORChain vault address changed. The signed transaction was not broadcast.'};
	}
	const active = (Array.isArray(vaults) ? vaults : []).some((vault) => {
		const status = (vault.status ?? '').toLowerCase();
		if (status && status !== 'activevault' && status !== 'active') return false;
		return (vault.addresses ?? []).some(
			(item) => item.chain?.toUpperCase() === chain && item.address && sameAddress(item.address, inbound),
		);
	});
	if (!active) {
		return {ok: false, reason: 'THORChain vault is not active. The signed transaction was not broadcast.'};
	}
	return {ok: true, data: true};
}

type QuoteJson = {
	inbound_address?: string;
	memo?: string;
	expiry?: number | string;
	expected_amount_out?: string;
	slippage_bps?: number | string;
	streaming_slippage_bps?: number | string;
	recommended_min_amount_in?: string;
	recommended_gas_rate?: string;
	fees?: {asset?: string; outbound?: string; liquidity?: string; total?: string};
	message?: string;
};

function num(value: number | string | undefined): number {
	const n = typeof value === 'number' ? value : Number(value ?? 0);
	return Number.isFinite(n) ? n : 0;
}

function thorBaseToHuman(amount: string): string {
	const value = BigInt(amount || '0');
	const whole = value / 100_000_000n;
	const frac = (value % 100_000_000n).toString().padStart(8, '0').replace(/0+$/, '');
	return frac ? `${whole.toString()}.${frac}` : whole.toString();
}

export async function fetchThorchainBitcoinQuote(args: {
	toAsset: string;
	amount: string;
	destination: string;
	liquidityToleranceBps?: number;
}): Promise<
	SdkResult<{
		inboundAddress: string;
		memo: string;
		expiry: number;
		slippageBps: number;
		streamingSlippageBps: number;
		expectedAmountOutHuman: string;
		totalFeeHuman: string;
		feeAsset: string;
		recommendedMinAmountIn: string;
		recommendedMinAmountInHuman: string;
		recommendedGasRate: string;
	}>
> {
	const tolerance = args.liquidityToleranceBps ?? 100;
	if (!Number.isInteger(tolerance) || tolerance < 0 || tolerance >= 10_000) {
		return {ok: false, reason: 'Slippage limit must be a whole number of basis points below 10000.'};
	}
	const toAsset = args.toAsset.trim();
	const short = new Set(['ETH.ETH', 'BSC.BNB', 'AVAX.AVAX', 'BASE.ETH', 'BTC.BTC']);
	if (!short.has(toAsset.toUpperCase())) {
		return {ok: false, reason: 'Bitcoin swaps use ETH.ETH, BSC.BNB, AVAX.AVAX, BASE.ETH, or BTC.BTC.'};
	}
	let inbound: InboundRow[] = [];
	try {
		inbound = await thorchainGet<InboundRow[]>('/thorchain/inbound_addresses');
	} catch (error) {
		return {ok: false, reason: error instanceof Error ? error.message : 'Could not read THORChain.'};
	}
	const halted = (Array.isArray(inbound) ? inbound : []).filter(
		(row) =>
			(row.chain?.toUpperCase() === 'BTC' || row.chain?.toUpperCase() === toAsset.split('.')[0]?.toUpperCase()) &&
			(row.halted || row.global_trading_paused || row.chain_trading_paused),
	);
	if (halted.length > 0) {
		const names = [...new Set(halted.map((row) => row.chain?.toUpperCase()).filter(Boolean))];
		return {ok: false, reason: `THORChain trading is halted on ${names.join(' and ')}.`};
	}
	const params = new URLSearchParams({
		from_asset: 'BTC.BTC',
		to_asset: toAsset,
		amount: args.amount,
		destination: args.destination,
		liquidity_tolerance_bps: String(tolerance),
	});
	let raw: QuoteJson;
	try {
		raw = await thorchainGet<QuoteJson>(`/thorchain/quote/swap?${params.toString()}`);
	} catch (error) {
		return {ok: false, reason: error instanceof Error ? error.message : 'THORChain quote failed.'};
	}
	if (!raw.inbound_address || !raw.memo) {
		return {ok: false, reason: raw.message || 'THORChain quote did not return an inbound address and memo.'};
	}
	if (Buffer.byteLength(raw.memo, 'utf8') > 80) {
		return {ok: false, reason: 'THORChain memo is longer than 80 bytes. Bitcoin swaps in this wallet use a short native-asset memo.'};
	}
	const expiry = num(raw.expiry);
	if (expiry > 0 && Math.floor(Date.now() / 1000) >= expiry) {
		return {ok: false, reason: 'THORChain quote has expired. Request a new quote.'};
	}
	const vault = await assertThorchainVaultUnchanged({chain: 'BTC', inboundAddress: raw.inbound_address});
	if (!vault.ok) return vault;
	const fees = raw.fees ?? {};
	return {
		ok: true,
		data: {
			inboundAddress: raw.inbound_address,
			memo: raw.memo,
			expiry,
			slippageBps: num(raw.slippage_bps),
			streamingSlippageBps: num(raw.streaming_slippage_bps),
			expectedAmountOutHuman: thorBaseToHuman(raw.expected_amount_out ?? '0'),
			totalFeeHuman: thorBaseToHuman(fees.total ?? '0'),
			feeAsset: fees.asset ?? toAsset,
			recommendedMinAmountIn: raw.recommended_min_amount_in ?? '0',
			recommendedMinAmountInHuman: thorBaseToHuman(raw.recommended_min_amount_in ?? '0'),
			recommendedGasRate: raw.recommended_gas_rate ?? '1',
		},
	};
}
