import assert from 'node:assert/strict';
import {describe, it} from 'node:test';
import {eip712SignatureHexFromResult} from '../src/core/mpc/eip712-sign-request.ts';

describe('Derive signature recovery byte', () => {
	it('rewrites recovery id 00 or 01 to 1b or 1c for option and perp orders', () => {
		const r = 'ab'.repeat(32);
		const s = 'cd'.repeat(32);
		const buy = eip712SignatureHexFromResult({
			sigr: r,
			sigs: s,
			sigrecover: '00',
			signaturehex: r + s,
			ethereumsignature: r + s + '00',
		});
		assert.equal(buy, `0x${r}${s}1b`);
		const sell = eip712SignatureHexFromResult({ethereumsignature: r + s + '01'});
		assert.equal(sell, `0x${r}${s}1c`);
		assert.equal(eip712SignatureHexFromResult({signaturehex: r + s}), undefined);
	});
});
