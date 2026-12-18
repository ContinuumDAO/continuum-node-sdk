import assert from 'node:assert/strict';
import {test} from 'node:test';
import {
	defaultThorchainDestination,
	keyGenBitcoinMainnetAddress,
} from '../src/core/mpc/thorchain-destination.ts';

const eth = '0x1111111111111111111111111111111111111111';
const p2wpkh = 'bc1qpzdx534s4vunuv29uam9caa7077lnzu0x5dlhf';
const p2tr = 'bc1p5d7rjq7g6rdk2yhzks9smlaqtedr4dekq08ge8ztwac72sfr9rusxg3297';

test('an explicit destination replaces the KeyGen default', () => {
	const other = 'bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq';
	const decided = defaultThorchainDestination({
		fromAsset: 'ETH.ETH',
		toAsset: 'BTC.BTC',
		explicit: other,
		ethereum: eth,
		bitcoin: p2wpkh,
	});
	assert.deepEqual(decided, {ok: true, destination: other});
});

test('EVM and Bitcoin-to-EVM destinations default to the Ethereum address', () => {
	assert.deepEqual(
		defaultThorchainDestination({
			fromAsset: 'ETH.ETH',
			toAsset: 'BSC.BNB',
			ethereum: eth,
			bitcoin: p2wpkh,
		}),
		{ok: true, destination: eth},
	);
	assert.deepEqual(
		defaultThorchainDestination({
			fromAsset: 'BTC.BTC',
			toAsset: 'ETH.ETH',
			ethereum: eth,
			bitcoin: p2wpkh,
		}),
		{ok: true, destination: eth},
	);
});

test('an EVM-to-Bitcoin swap defaults to the KeyGen Bitcoin address', () => {
	assert.deepEqual(
		defaultThorchainDestination({
			fromAsset: 'ETH.ETH',
			toAsset: 'BTC.BTC',
			ethereum: eth,
			bitcoin: p2wpkh,
		}),
		{ok: true, destination: p2wpkh},
	);
});

test('a Bitcoin-to-Bitcoin swap has no default recipient', () => {
	const decided = defaultThorchainDestination({
		fromAsset: 'BTC.BTC',
		toAsset: 'BTC.BTC',
		ethereum: eth,
		bitcoin: p2wpkh,
	});
	assert.equal(decided.ok, false);
});

test('the Bitcoin default follows the Compose key type', () => {
	assert.equal(
		keyGenBitcoinMainnetAddress({KeyType: 'secp256k1', bitcoinp2wpkhmainnet: p2wpkh, bitcoinp2trmainnet: p2tr}),
		p2wpkh,
	);
	assert.equal(
		keyGenBitcoinMainnetAddress({keytype: 'bitcoin-taproot', bitcoinp2wpkhmainnet: p2wpkh, bitcoinp2trmainnet: p2tr}),
		p2tr,
	);
});
