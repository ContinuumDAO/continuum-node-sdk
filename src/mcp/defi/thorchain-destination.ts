import type {NodeSdkConfig} from '../../config/schema.js';
import {fetchKeyGenResult, getPreferredKeyGen} from '../../core/keygen.js';
import {
	defaultThorchainDestination,
	keyGenBitcoinMainnetAddress,
	stringField,
} from '../../core/mpc/thorchain-destination.js';
import type {SdkResult} from '../../core/result.js';

export async function resolveThorchainDestination(
	config: NodeSdkConfig,
	args: {
		keyGenId?: string;
		fromAsset: string;
		toAsset: string;
		destination?: string;
	},
): Promise<SdkResult<string>> {
	const explicit = args.destination?.trim() ?? '';
	if (explicit) return {ok: true, data: explicit};
	const named = args.keyGenId?.trim() ?? '';
	let keyGenId = named;
	if (!keyGenId) {
		const preferred = await getPreferredKeyGen(config);
		if (!preferred.ok) return preferred;
		keyGenId = preferred.data.keyGenId.trim();
	}
	if (!keyGenId) {
		return {
			ok: false,
			reason: 'Pass destination, or keyGenId for the KeyGen that should receive the swap.',
		};
	}
	const loaded = await fetchKeyGenResult(config, keyGenId);
	if (!loaded.ok) return loaded;
	const rec = loaded.data as Record<string, unknown>;
	const decided = defaultThorchainDestination({
		fromAsset: args.fromAsset,
		toAsset: args.toAsset,
		ethereum: stringField(rec, 'ethereumaddress'),
		bitcoin: keyGenBitcoinMainnetAddress(rec),
	});
	if (!decided.ok) return decided;
	return {ok: true, data: decided.destination};
}
