import assert from 'node:assert/strict';
import {describe, it} from 'node:test';
import {extractEip712SignatureParts, parseHyperliquidExchangeApiError} from '../src/core/mpc/deliver-hyperliquid-exchange.ts';
import {eip712DetailForLeg, eip712SignatureHexFromResult, getEip712Delivery, getEip712LegsFromDetail} from '../src/core/mpc/eip712-sign-request.ts';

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
		const parts = extractEip712SignatureParts({sigr: r, sigs: s, sigrecover: '00', signaturehex: r + s});
		assert.deepEqual(parts, {r: `0x${r}`, s: `0x${s}`, v: 27});
		const rejected = parseHyperliquidExchangeApiError({
			status: 'ok',
			response: {type: 'order', data: {statuses: [{error: 'Invalid TP/SL price. asset=0'}]}},
		});
		assert.equal(rejected, 'Invalid TP/SL price. asset=0');
	});

	it('delivers a later Derive leg instead of repeating the first order', () => {
		const detail = {
			ExtraJSON: JSON.stringify({
				signRequestKind: 'eip712',
				eip712: [
					{delivery: {kind: 'derive_exchange', params: {direction: 'buy', limit_price: '2.3'}}},
					{delivery: {kind: 'derive_exchange', params: {direction: 'sell', limit_price: '5.2'}}},
				],
			}),
		};
		const legs = getEip712LegsFromDetail(detail);
		const delivery = getEip712Delivery(eip712DetailForLeg(detail, legs[1]!));
		assert.equal(delivery?.params && (delivery.params as {direction?: string}).direction, 'sell');
		assert.equal(delivery?.params && (delivery.params as {limit_price?: string}).limit_price, '5.2');
	});
});
