export function stringField(rec: Record<string, unknown>, name: string): string {
	const want = name.toLowerCase();
	for (const [key, value] of Object.entries(rec)) {
		if (key.toLowerCase() === want && typeof value === 'string' && value.trim()) {
			return value.trim();
		}
	}
	return '';
}

/** Mainnet Compose address: Taproot for a bitcoin-taproot key, otherwise P2WPKH. */
export function keyGenBitcoinMainnetAddress(rec: Record<string, unknown>): string {
	const keyType = stringField(rec, 'keytype').toLowerCase();
	const p2tr = stringField(rec, 'bitcoinp2trmainnet');
	const p2wpkh = stringField(rec, 'bitcoinp2wpkhmainnet');
	const taproot = keyType === 'bitcoin-taproot' || (Boolean(p2tr) && !p2wpkh);
	const preferred = taproot ? p2tr : p2wpkh;
	const other = taproot ? p2wpkh : p2tr;
	return preferred || other;
}

export function defaultThorchainDestination(args: {
	fromAsset: string;
	toAsset: string;
	explicit?: string;
	ethereum: string;
	bitcoin: string;
}): {ok: true; destination: string} | {ok: false; reason: string} {
	const explicit = args.explicit?.trim() ?? '';
	if (explicit) return {ok: true, destination: explicit};
	const to = args.toAsset.trim().toUpperCase();
	const from = args.fromAsset.trim().toUpperCase();
	if (to === 'BTC.BTC' && (from === 'BTC.BTC' || from.startsWith('BTC.'))) {
		return {
			ok: false,
			reason:
				'Pass destination. A Bitcoin-to-Bitcoin THORChain swap does not default to this KeyGen address.',
		};
	}
	if (to === 'BTC.BTC') {
		const bitcoin = args.bitcoin.trim();
		if (!bitcoin) {
			return {
				ok: false,
				reason: 'This KeyGen has no mainnet Bitcoin address to receive the swap. Pass destination.',
			};
		}
		return {ok: true, destination: bitcoin};
	}
	const ethereum = args.ethereum.trim();
	if (!ethereum) {
		return {
			ok: false,
			reason: 'This KeyGen has no Ethereum address to receive the swap. Pass destination.',
		};
	}
	return {ok: true, destination: ethereum};
}
