import assert from 'node:assert/strict';
import {test} from 'node:test';
import {assertThorchainVaultUnchanged} from '../src/core/mpc/thorchain-vault-gate.ts';

function json(body: unknown): Response {
	return new Response(JSON.stringify(body), {status: 200, headers: {'content-type': 'application/json'}});
}

test('THORChain broadcast gate refuses a changed or halted vault and allows an unchanged vault', async () => {
	const original = globalThis.fetch;
	const inbound = [{chain: 'ETH', address: '0x1111111111111111111111111111111111111111', halted: false}];
	const vaults = [
		{
			status: 'ActiveVault',
			addresses: [{chain: 'ETH', address: '0x1111111111111111111111111111111111111111'}],
		},
	];
	globalThis.fetch = (async (url: string | URL) => {
		const path = String(url);
		if (path.includes('inbound_addresses')) return json(inbound);
		return json(vaults);
	}) as typeof fetch;
	try {
		const changed = await assertThorchainVaultUnchanged({
			chain: 'ETH',
			inboundAddress: '0x2222222222222222222222222222222222222222',
		});
		assert.equal(changed.ok, false);
		if (!changed.ok) assert.match(changed.reason, /vault address changed/);

		inbound[0]!.halted = true;
		const halted = await assertThorchainVaultUnchanged({
			chain: 'ETH',
			inboundAddress: '0x1111111111111111111111111111111111111111',
		});
		assert.equal(halted.ok, false);

		inbound[0]!.halted = false;
		const same = await assertThorchainVaultUnchanged({
			chain: 'ETH',
			inboundAddress: '0x1111111111111111111111111111111111111111',
		});
		assert.equal(same.ok, true);
	} finally {
		globalThis.fetch = original;
	}
});
