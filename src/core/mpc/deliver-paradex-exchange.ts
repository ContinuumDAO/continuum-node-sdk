import {
	paradexCacheJwt,
	paradexCachedJwt,
	paradexPostAuth,
	paradexPostOnboarding,
	paradexPrivateSend,
	paradexSignatureFromHex,
} from '@continuumdao/ctm-mpc-defi/protocols/evm/paradex';
import type {SdkResult} from '../result.js';
import {parseExtraJsonField} from './eip712-sign-request.js';

export const PARADEX_SIGN_REQUEST_KIND = 'stark_snip12';

export function isParadexSignRequest(detail: Record<string, unknown> | null | undefined): boolean {
	const extra = parseExtraJsonField(detail);
	return extra?.signRequestKind === PARADEX_SIGN_REQUEST_KIND;
}

function snip12Legs(detail: Record<string, unknown>): Array<Record<string, unknown>> {
	const extra = parseExtraJsonField(detail);
	const raw = extra?.snip12;
	if (!Array.isArray(raw)) return [];
	return raw.filter((item): item is Record<string, unknown> => item != null && typeof item === 'object' && !Array.isArray(item));
}

function signatureHexFromResult(result: Record<string, unknown>): string | null {
	const hex = result.signaturehex ?? result.SignatureHex ?? result.signatureHex;
	if (typeof hex === 'string' && hex.trim()) return hex.trim();
	const r = result.sigr ?? result.Sigr ?? result.r ?? result.R;
	const s = result.sigs ?? result.Sigs ?? result.s ?? result.S;
	if (typeof r === 'string' && typeof s === 'string' && r.trim() && s.trim()) {
		return `${r.replace(/^0x/i, '').padStart(64, '0')}${s.replace(/^0x/i, '').padStart(64, '0')}`;
	}
	return null;
}

function networkOf(delivery: Record<string, unknown>): 'mainnet' | 'testnet' {
	return delivery.network === 'testnet' ? 'testnet' : 'mainnet';
}

export async function deliverParadexSignature(args: {
	signRequestDetail: Record<string, unknown>;
	signResult: Record<string, unknown>;
}): Promise<SdkResult<string>> {
	const legs = snip12Legs(args.signRequestDetail);
	if (legs.length === 0) {
		return {ok: false, reason: 'Paradex sign request is missing extraJSON.snip12[].'};
	}
	const receipts: string[] = [];
	for (let i = 0; i < legs.length; i++) {
		const delivery = legs[i]?.delivery;
		if (delivery == null || typeof delivery !== 'object' || Array.isArray(delivery)) {
			return {ok: false, reason: `Paradex leg ${i} is missing delivery.`};
		}
		const row = delivery as Record<string, unknown>;
		const hex = signatureHexFromResult(args.signResult);
		if (!hex) return {ok: false, reason: 'Stark signature is missing r and s.'};
		const sig = paradexSignatureFromHex(hex);
		const kind = String(row.kind ?? '');
		if (kind === 'paradex_onboarding') {
			const posted = await paradexPostOnboarding({
				network: networkOf(row),
				ethereumAccount: String(row.ethereumAccount ?? ''),
				starknetAccount: String(row.starknetAccount ?? ''),
				signature: sig.paradex,
				publicKey: String(row.publicKey ?? ''),
			});
			receipts.push(JSON.stringify(posted ?? {ok: true}));
			continue;
		}
		if (kind === 'paradex_auth') {
			const account = String(row.starknetAccount ?? '');
			const posted = await paradexPostAuth({
				network: networkOf(row),
				account,
				signature: sig.paradex,
				timestampSec: Number(row.timestampSec),
				expirationSec: Number(row.expirationSec),
			});
			const jwt = String(posted.jwt_token ?? '').trim();
			if (!jwt) return {ok: false, reason: 'Paradex auth did not return jwt_token.'};
			paradexCacheJwt(account, jwt);
			receipts.push('paradex-jwt');
			continue;
		}
		if (kind === 'paradex_exchange') {
			const account = String(row.starknetAccount ?? '');
			const jwt = paradexCachedJwt(account);
			if (!jwt) {
				return {ok: false, reason: 'Paradex JWT is missing. Execute ctm_paradex_build_auth_multisign first.'};
			}
			const order = row.order;
			if (order == null || typeof order !== 'object' || Array.isArray(order)) {
				return {ok: false, reason: 'Paradex order delivery is missing the order body.'};
			}
			const body = {...(order as Record<string, unknown>), signature: sig.paradex};
			if (row.action === 'modify') {
				const orderId = String(row.orderId ?? '');
				const posted = await paradexPrivateSend({
					network: networkOf(row),
					path: `/orders/${encodeURIComponent(orderId)}`,
					jwt,
					method: 'PUT',
					body,
				});
				receipts.push(JSON.stringify(posted ?? {ok: true}));
				continue;
			}
			const posted = await paradexPrivateSend({
				network: networkOf(row),
				path: '/orders',
				jwt,
				method: 'POST',
				body,
			});
			receipts.push(JSON.stringify(posted ?? {ok: true}));
			continue;
		}
		return {ok: false, reason: `Unsupported Paradex delivery kind ${kind}.`};
	}
	return {ok: true, data: receipts.join(',')};
}
