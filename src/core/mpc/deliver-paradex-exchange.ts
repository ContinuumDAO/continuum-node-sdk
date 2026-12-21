import {
	paradexCacheJwt,
	paradexCachedJwt,
	paradexCancelOrder,
	paradexFetchOpenOrdersSummary,
	paradexPostedOrderIds,
	paradexPostAuth,
	paradexPostOnboarding,
	paradexPrivateSend,
	paradexSignatureFromHex,
	paradexTpslKindFromOrderType,
	selectParadexTpslOrdersToCancel,
	type ParadexTpslKind,
} from '@continuumdao/ctm-mpc-defi/protocols/evm/paradex';
import type {SdkResult} from '../result.js';
import {eip712SignResultAtIndex, parseExtraJsonField} from './eip712-sign-request.js';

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

function padMsgHash(raw: unknown): string | undefined {
	if (typeof raw !== 'string' || !raw.trim()) return undefined;
	return raw.trim().replace(/^0x/i, '').padStart(64, '0');
}

export function getParadexMessageHashesFromDetail(
	detail: Record<string, unknown> | null | undefined,
): string[] {
	if (!detail) return [];
	const hashes = detail.MessageHashes ?? detail.messageHashes;
	if (Array.isArray(hashes) && hashes.length > 0) {
		const out = hashes.map(h => padMsgHash(h)).filter((h): h is string => Boolean(h));
		if (out.length === hashes.length) return out;
	}
	const legs = snip12Legs(detail);
	if (legs.length > 1) {
		const fromLegs = legs.map(leg => padMsgHash(leg.digest)).filter((h): h is string => Boolean(h));
		if (fromLegs.length === legs.length) return fromLegs;
	}
	const single = padMsgHash(detail.MessageHash ?? detail.messageHash ?? detail.msgHash);
	if (single) return [single];
	const firstDigest = padMsgHash(legs[0]?.digest);
	return firstDigest ? [firstDigest] : [];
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

function replacePriorOf(delivery: Record<string, unknown>): {takeProfit: boolean; stopLoss: boolean} | null {
	const raw = delivery.replacePrior;
	if (raw == null || typeof raw !== 'object' || Array.isArray(raw)) return null;
	const row = raw as Record<string, unknown>;
	return {takeProfit: row.takeProfit === true, stopLoss: row.stopLoss === true};
}

function batchErrors(posted: unknown): string | null {
	if (posted == null || typeof posted !== 'object' || Array.isArray(posted)) return null;
	const errors = (posted as Record<string, unknown>).errors;
	if (!Array.isArray(errors) || errors.length === 0) return null;
	return errors
		.map(item => {
			if (item == null || typeof item !== 'object' || Array.isArray(item)) return String(item);
			const row = item as Record<string, unknown>;
			return String(row.message ?? row.error ?? JSON.stringify(item));
		})
		.join('; ');
}

type PlaceLeg = {
	delivery: Record<string, unknown>;
	order: Record<string, unknown>;
	signature: string;
	account: string;
	jwt: string;
};

async function postPlaceOrders(legs: PlaceLeg[]): Promise<{receipts: string[]; ids: string[]}> {
	if (legs.length === 0) return {receipts: [], ids: []};
	const first = legs[0]!;
	const network = networkOf(first.delivery);
	const bodies = legs.map(leg => ({...leg.order, signature: leg.signature}));
	if (legs.length === 1) {
		const posted = await paradexPrivateSend({
			network,
			path: '/orders',
			jwt: first.jwt,
			method: 'POST',
			body: bodies[0],
		});
		return {receipts: [JSON.stringify(posted ?? {ok: true})], ids: paradexPostedOrderIds(posted)};
	}
	const posted = await paradexPrivateSend({
		network,
		path: '/orders/batch',
		jwt: first.jwt,
		method: 'POST',
		body: bodies,
	});
	const err = batchErrors(posted);
	if (err) throw new Error(`Paradex batch order failed: ${err}`);
	return {receipts: [JSON.stringify(posted ?? {ok: true})], ids: paradexPostedOrderIds(posted)};
}

async function cancelReplacedTpsl(args: {
	delivery: Record<string, unknown>;
	account: string;
	keepIds: string[];
}): Promise<string[]> {
	const replace = replacePriorOf(args.delivery);
	if (!replace || (!replace.takeProfit && !replace.stopLoss)) return [];
	const order = args.delivery.order;
	const market =
		order != null && typeof order === 'object' && !Array.isArray(order)
			? String((order as Record<string, unknown>).market ?? '')
			: '';
	if (!market) return [];
	const kinds: ParadexTpslKind[] = [];
	if (replace.takeProfit) kinds.push('takeProfit');
	if (replace.stopLoss) kinds.push('stopLoss');
	const listed = await paradexFetchOpenOrdersSummary({
		network: networkOf(args.delivery),
		account: args.account,
		market,
	});
	const ids = selectParadexTpslOrdersToCancel({
		orders: listed.orders,
		market,
		kinds,
		keepIds: args.keepIds,
	});
	const receipts: string[] = [];
	for (const orderId of ids) {
		await paradexCancelOrder({
			network: networkOf(args.delivery),
			account: args.account,
			orderId,
		});
		receipts.push(`cancelled:${orderId}`);
	}
	return receipts;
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
	const pendingPlace: PlaceLeg[] = [];
	let replaceDelivery: Record<string, unknown> | null = null;
	let replaceAccount = '';

	const flushPlace = async (group: PlaceLeg[]) => {
		if (group.length === 0) return [] as string[];
		const posted = await postPlaceOrders(group);
		receipts.push(...posted.receipts);
		return posted.ids;
	};

	try {
		for (let i = 0; i < legs.length; i++) {
			const delivery = legs[i]?.delivery;
			if (delivery == null || typeof delivery !== 'object' || Array.isArray(delivery)) {
				return {ok: false, reason: `Paradex leg ${i} is missing delivery.`};
			}
			const row = delivery as Record<string, unknown>;
			const hex = signatureHexFromResult(eip712SignResultAtIndex(args.signResult, i));
			if (!hex) return {ok: false, reason: `Stark signature is missing r and s for Paradex leg ${i}.`};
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
				const body = order as Record<string, unknown>;
				if (row.action === 'modify') {
					const orderId = String(row.orderId ?? '');
					const posted = await paradexPrivateSend({
						network: networkOf(row),
						path: `/orders/${encodeURIComponent(orderId)}`,
						jwt,
						method: 'PUT',
						body: {...body, signature: sig.paradex},
					});
					receipts.push(JSON.stringify(posted ?? {ok: true}));
					continue;
				}
				if (row.action === 'algo') {
					const posted = await paradexPrivateSend({
						network: networkOf(row),
						path: '/algo/orders',
						jwt,
						method: 'POST',
						body: {...body, signature: sig.paradex},
					});
					receipts.push(JSON.stringify(posted ?? {ok: true}));
					continue;
				}
				pendingPlace.push({
					delivery: row,
					order: body,
					signature: sig.paradex,
					account,
					jwt,
				});
				if (replacePriorOf(row)) {
					replaceDelivery = row;
					replaceAccount = account;
				}
				continue;
			}
			return {ok: false, reason: `Unsupported Paradex delivery kind ${kind}.`};
		}

		const entries = pendingPlace.filter(leg => paradexTpslKindFromOrderType(String(leg.order.type ?? '')) == null);
		const tpsl = pendingPlace.filter(leg => paradexTpslKindFromOrderType(String(leg.order.type ?? '')) != null);
		const keepIds: string[] = [];
		keepIds.push(...(await flushPlace(entries)));
		keepIds.push(...(await flushPlace(tpsl)));
		if (replaceDelivery) {
			receipts.push(
				...(await cancelReplacedTpsl({
					delivery: replaceDelivery,
					account: replaceAccount,
					keepIds,
				})),
			);
		}
	} catch (err) {
		return {ok: false, reason: err instanceof Error ? err.message : String(err)};
	}
	return {ok: true, data: receipts.join(',')};
}
