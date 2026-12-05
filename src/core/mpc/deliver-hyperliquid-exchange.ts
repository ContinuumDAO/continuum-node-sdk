import {hyperliquidApiBaseUrl} from '@continuumdao/ctm-mpc-defi/protocols/evm/hyperliquid';
import type {SdkResult} from '../result.js';
import {getEip712Delivery, parseExtraJsonField} from './eip712-sign-request.js';

export type Eip712SignatureParts = {
	r: string;
	s: string;
	v: number;
};

function normalizeHex(value: string): string {
	const trimmed = value.trim();
	return trimmed.startsWith('0x') ? trimmed : `0x${trimmed}`;
}

function recoveryId(value: unknown): number | null {
	if (typeof value === 'number' && Number.isFinite(value)) {
		if (value === 0) return 27;
		if (value === 1) return 28;
		if (value === 27 || value === 28) return value;
		return null;
	}
	if (typeof value !== 'string') return null;
	const text = value.trim().toLowerCase().replace(/^0x/, '');
	if (text === '0' || text === '00' || text === '1b' || text === '27') return 27;
	if (text === '1' || text === '01' || text === '1c' || text === '28') return 28;
	return null;
}

function partsFromHex(hex: string): Eip712SignatureParts | null {
	const body = hex.trim().replace(/^0x/i, '').toLowerCase();
	if (!/^[0-9a-f]+$/.test(body) || body.length !== 130) return null;
	const v = recoveryId(body.slice(128));
	if (v == null) return null;
	return {r: normalizeHex(body.slice(0, 64)), s: normalizeHex(body.slice(64, 128)), v};
}

/** Node results store sigr, sigs, and sigrecover. r, s, v are the same signature. */
export function extractEip712SignatureParts(
	result: Record<string, unknown>,
): Eip712SignatureParts | null {
	const r = result.r ?? result.R ?? result.sigr ?? result.Sigr;
	const s = result.s ?? result.S ?? result.sigs ?? result.Sigs;
	const v = recoveryId(result.v ?? result.V ?? result.sigrecover ?? result.Sigrecover);
	if (typeof r === 'string' && r.trim() && typeof s === 'string' && s.trim() && v != null) {
		return {r: normalizeHex(r), s: normalizeHex(s), v};
	}
	const hex = result.ethereumsignature ?? result.EthereumSignature ?? result.signaturehex ?? result.SignatureHex;
	if (typeof hex !== 'string') return null;
	return partsFromHex(hex);
}

export function parseHyperliquidExchangeApiError(response: unknown): string | null {
	if (response == null) return null;
	if (typeof response === 'string' && response.trim()) return response.trim();
	if (typeof response !== 'object' || Array.isArray(response)) return null;
	const o = response as Record<string, unknown>;
	if (o.status === 'err') {
		const inner = o.response;
		if (typeof inner === 'string' && inner.trim()) return inner.trim();
		if (inner != null) return JSON.stringify(inner);
		return 'Hyperliquid exchange returned status err.';
	}
	const nested = hyperliquidOrderStatusError(o.response ?? o);
	if (nested) return nested;
	return null;
}

/** A status of ok can still reject one order. That rejection is not a resting stop. */
function hyperliquidOrderStatusError(response: unknown): string | null {
	if (response == null || typeof response !== 'object' || Array.isArray(response)) return null;
	const data = (response as Record<string, unknown>).data;
	if (data == null || typeof data !== 'object' || Array.isArray(data)) return null;
	const statuses = (data as Record<string, unknown>).statuses;
	if (!Array.isArray(statuses)) return null;
	for (const status of statuses) {
		if (status == null || typeof status !== 'object' || Array.isArray(status)) continue;
		const error = (status as Record<string, unknown>).error;
		if (typeof error === 'string' && error.trim()) return error.trim();
	}
	return null;
}

export async function deliverHyperliquidExchangeSignature(args: {
	signRequestDetail: Record<string, unknown>;
	signResult: Record<string, unknown>;
}): Promise<SdkResult<string>> {
	const delivery = getEip712Delivery(args.signRequestDetail);
	if (!delivery || delivery.kind !== 'hyperliquid_exchange') {
		return {ok: false, reason: 'Sign request is not a Hyperliquid exchange delivery.'};
	}
	const action = delivery.action;
	const nonce = delivery.nonce;
	if (action == null || typeof action !== 'object' || Array.isArray(action)) {
		return {ok: false, reason: 'Hyperliquid delivery missing action.'};
	}
	if (typeof nonce !== 'number' && typeof nonce !== 'string') {
		return {ok: false, reason: 'Hyperliquid delivery missing nonce.'};
	}
	const signature = extractEip712SignatureParts(args.signResult);
	if (!signature) {
		return {ok: false, reason: 'Sign result missing r, s, v for Hyperliquid delivery.'};
	}

	const chainIdRaw = delivery.chainId ?? parseExtraJsonField(args.signRequestDetail)?.destinationChainID;
	const chainId = typeof chainIdRaw === 'number' ? chainIdRaw : Number(chainIdRaw);
	if (!Number.isFinite(chainId)) {
		return {ok: false, reason: 'Hyperliquid delivery missing chainId.'};
	}
	const isTestnet = delivery.isTestnet === true || chainId === 998;
	const baseUrl = hyperliquidApiBaseUrl(chainId);

	const res = await fetch(`${baseUrl}/exchange`, {
		method: 'POST',
		headers: {'Content-Type': 'application/json'},
		body: JSON.stringify({
			action,
			nonce,
			signature: {
				r: signature.r,
				s: signature.s,
				v: signature.v,
			},
			...(isTestnet ? {testnet: true} : {}),
		}),
	});
	const raw = (await res.json()) as unknown;
	if (!res.ok) {
		const message =
			typeof raw === 'object' && raw != null && !Array.isArray(raw)
				? String((raw as Record<string, unknown>).error ?? (raw as Record<string, unknown>).message ?? res.statusText)
				: res.statusText;
		return {ok: false, reason: message.trim() || 'Hyperliquid exchange submit failed.'};
	}
	const hlErr = parseHyperliquidExchangeApiError(raw);
	if (hlErr) {
		return {ok: false, reason: hlErr};
	}
	const receiptId =
		typeof raw === 'string'
			? raw
			: typeof raw === 'object' && raw != null && !Array.isArray(raw)
				? JSON.stringify(raw)
				: JSON.stringify({status: 'ok'});
	return {ok: true, data: receiptId};
}
