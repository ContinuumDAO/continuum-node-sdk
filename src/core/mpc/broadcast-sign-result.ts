import {getAddress, hashMessage, recoverAddress, type Hex} from 'viem';
import type {NodeSdkConfig} from '../../config/schema.js';
import {
	DEFAULT_MANAGEMENT_SIGNING,
	type ManagementSigningMethod,
} from '../../schemas/extended.js';
import type {SdkResult} from '../result.js';
import {executeRailgunSpend, parseRailgunSpendAgreeId} from './railgun-join.js';
import {BroadcastSignResultInputSchema} from './schemas.js';
import {
	buildBatchSignedTxsFromResult,
	broadcastErrorMessage,
	buildSignedTxFromSerializedUnsignedAndV,
	buildSignedTxFromTxParamsAndSignature,
	extractEcdsaSignatureFromSignResult,
	getMessageRawForDetail,
	isBatchSignRequest,
	getBatchLength,
	tryParseNonceFromMessageRawForGetSig,
	txParamsFromGetSignRequestIdData,
} from './sign-request-utils.js';
import {createPublicClientForChain} from './context.js';
import {fetchKeyGenResult} from '../keygen.js';
import {nodeId} from '../general.js';
import {
	mpcGetSignRequestById,
	mpcGetSignResultById,
	mpcPostUpdateSignResultStatusById,
} from './client.js';
import {keyGenIdFromRecord} from './sign-request-utils.js';
import {assertExecutorNativeSufficientForSignedHexes} from './gas-preflight.js';
import {deliverArcusSignature, deliverArcusWithdrawSignature, isArcusSignRequest} from './deliver-arcus-exchange.js';
import {deliverHyperliquidExchangeSignature} from './deliver-hyperliquid-exchange.js';
import {deliverDeriveExchangeSignature, deliverDerivePairedExchange, deliverDerivePersonalSign} from './deliver-derive-exchange.js';
import {deliverParadexSignature, isParadexSignRequest} from './deliver-paradex-exchange.js';
import {deliverRyskV12Signature} from './deliver-rysk-exchange.js';
import {getPersonalSignDelivery, isPersonalSignSignRequest} from './deliver-personal-sign.js';
import {deliverUniswapXLimitOrderSignature} from './deliver-uniswapx-limit-order.js';
import {deliverMpaPluginPublishIfNeeded} from './deliver-plugin-publish.js';
import {deliverForumLoginSignature} from './deliver-forum-login.js';
import {deliverPermit2Submit} from './deliver-permit2.js';
import {
	eip712DetailForLeg,
	eip712SignResultAtIndex,
	eip712SignatureHexFromResult,
	getEip712LegsFromDetail,
	isEip712SignRequest,
} from './eip712-sign-request.js';
import {
	buildManagementPostRequest,
	managementSign,
	type BuiltManagementPostRequest,
} from '../management-signer.js';
import {assertTrueoBetOpenForSignRequest} from './trueo-bet-gate.js';
import {broadcastBitcoinSignResult} from './bitcoin-broadcast.js';

export type BuiltBroadcastSignResult = {
	readonly signedTxHexes: string[];
	readonly requestId: string;
	readonly chainId: number;
	readonly eip712ReceiptId?: string;
};

async function resolveSingleSignedTxHex(
	config: NodeSdkConfig,
	requestId: string,
	reqData: Record<string, unknown>,
	result: Record<string, unknown>,
	chainIdNum: number,
): Promise<SdkResult<string>> {
	const signedTxHex = (result.signedTx ??
		result.rawTransaction ??
		result.serializedTx ??
		result.SignedTx ??
		result.RawTransaction) as string | undefined;
	if (typeof signedTxHex === 'string' && signedTxHex.startsWith('0x') && signedTxHex.length > 2) {
		return {ok: true, data: signedTxHex};
	}

	const fromResultBatch = buildBatchSignedTxsFromResult(result);
	if (fromResultBatch?.length === 1) {
		return {ok: true, data: fromResultBatch[0]!};
	}

	const sig = extractEcdsaSignatureFromSignResult(result);
	if (!sig) {
		return {
			ok: false,
			reason: 'Sign result missing signed transaction or r,s,v signature.',
		};
	}

	const messageRaw = getMessageRawForDetail(reqData, 0);
	if (messageRaw && tryParseNonceFromMessageRawForGetSig(messageRaw) != null) {
		const fromSerializedUnsigned = buildSignedTxFromSerializedUnsignedAndV(
			messageRaw,
			sig,
		);
		if (fromSerializedUnsigned) {
			return {ok: true, data: fromSerializedUnsigned};
		}
	}

	const txParamsReq = await mpcGetSignRequestById(config, requestId, {txParams: true});
	if (!txParamsReq.ok) return txParamsReq;
	const txParams = txParamsFromGetSignRequestIdData(txParamsReq.data);
	if (txParams == null) {
		return {
			ok: false,
			reason:
				'Missing TxParams for broadcast. Run Get Sig on the originator node first (fees must match what MPC signed).',
		};
	}

	const built = buildSignedTxFromTxParamsAndSignature({
		txParams,
		reqData,
		result,
		chainIdNum,
		sig,
	});
	if (!built) {
		return {ok: false, reason: 'Could not build signed transaction from r,s.'};
	}
	return {ok: true, data: built};
}

async function railgunShieldSignatureHex(result: Record<string, unknown>, executorAddress: string): Promise<string | undefined> {
	const eth = result.ethereumsignature ?? result.EthereumSignature;
	const raw = result.signaturehex ?? result.SignatureHex;
	const source =
		typeof eth === 'string' && eth.trim()
			? eth
			: typeof raw === 'string' && raw.trim()
				? raw
				: '';
	if (!source) return undefined;
	const body = source.trim().replace(/^0x/i, '').toLowerCase();
	if (!/^[0-9a-f]+$/.test(body) || body.length % 2 !== 0) return undefined;
	const rs = body.length === 130 ? body.slice(0, 128) : body;
	if (rs.length !== 128 || !executorAddress.trim()) return undefined;
	const stated = body.length === 130 ? body.slice(128) : '';
	const order: Array<'1b' | '1c'> =
		stated === '01' || stated === '1c' ? ['1c', '1b'] : ['1b', '1c'];
	const hash = hashMessage('RAILGUN_SHIELD');
	let executor = '';
	try {
		executor = getAddress(executorAddress).toLowerCase();
	} catch {
		return undefined;
	}
	for (const v of order) {
		const candidate = `0x${rs}${v}` as Hex;
		try {
			const recovered = await recoverAddress({hash, signature: candidate});
			if (recovered.toLowerCase() === executor) return candidate;
		} catch {
			continue;
		}
	}
	return undefined;
}

async function resolveBroadcastSignedHexes(
	config: NodeSdkConfig,
	requestId: string,
	signing: ManagementSigningMethod = DEFAULT_MANAGEMENT_SIGNING,
): Promise<
	SdkResult<{
		signedTxHexes: string[];
		chainId: number;
		eip712ReceiptId?: string;
	}>
> {
	const req = await mpcGetSignRequestById(config, requestId);
	if (!req.ok) return req;

	const trueoGate = await assertTrueoBetOpenForSignRequest(req.data as Record<string, unknown>);
	if (!trueoGate.ok) return trueoGate;

	const signResult = await mpcGetSignResultById(config, requestId);
	if (!signResult.ok) return signResult;

	const result = signResult.data;
	const reqData = req.data as Record<string, unknown>;

	if (isEip712SignRequest(reqData)) {
		const legs = getEip712LegsFromDetail(reqData);
		if (legs.length === 0) {
			return {ok: false, reason: 'EIP-712 sign request is missing extraJSON.eip712[].'};
		}
		const receipts: string[] = [];
		const pairedSignatures: string[] = [];
		for (let i = 0; i < legs.length; i++) {
			const leg = legs[i]!;
			const kind = leg.delivery.kind;
			const signResultAt = eip712SignResultAtIndex(result as Record<string, unknown>, i);
			const detailAt = eip712DetailForLeg(reqData, leg);
			if (kind === 'none') {
				const hex = eip712SignatureHexFromResult(signResultAt);
				if (!hex) {
					return {ok: false, reason: `EIP-712 leg ${i} is missing a signature to export.`};
				}
				receipts.push(hex);
				continue;
			}
			if (kind === 'derive_exchange_pair') {
				const hex = eip712SignatureHexFromResult(signResultAt);
				if (!hex) {
					return {ok: false, reason: `EIP-712 leg ${i} is missing a signature for the Derive pair.`};
				}
				pairedSignatures.push(hex);
				const pairCount = Number(leg.delivery.pairCount ?? pairedSignatures.length);
				if (pairedSignatures.length < pairCount) {
					receipts.push('paired');
					continue;
				}
				const delivered = await deliverDerivePairedExchange({
					signRequestDetail: detailAt,
					signatures: pairedSignatures.splice(0, pairedSignatures.length),
				});
				if (!delivered.ok) return delivered;
				receipts.push(delivered.data);
				continue;
			}
			if (kind === 'derive_exchange') {
				const delivered = await deliverDeriveExchangeSignature({
					signRequestDetail: detailAt,
					signResult: signResultAt,
				});
				if (!delivered.ok) return delivered;
				receipts.push(delivered.data);
				continue;
			}
			if (kind === 'rysk_v12') {
				const delivered = await deliverRyskV12Signature({
					signRequestDetail: detailAt,
					signResult: signResultAt,
				});
				if (!delivered.ok) return delivered;
				receipts.push(delivered.data);
				continue;
			}
			if (kind === 'hyperliquid_exchange') {
				const delivered = await deliverHyperliquidExchangeSignature({
					signRequestDetail: detailAt,
					signResult: signResultAt,
				});
				if (!delivered.ok) return delivered;
				receipts.push(delivered.data);
				continue;
			}
			if (kind === 'uniswapx_limit_order') {
				const delivered = await deliverUniswapXLimitOrderSignature({
					signRequestDetail: detailAt,
					signResult: signResultAt,
				});
				if (!delivered.ok) return delivered;
				receipts.push(delivered.data);
				continue;
			}
			if (kind === 'arcus_withdraw') {
				const delivered = await deliverArcusWithdrawSignature({
					signRequestDetail: detailAt,
					signResult: signResultAt,
				});
				if (!delivered.ok) return delivered;
				receipts.push(delivered.data);
				continue;
			}
			if (kind === 'permit2_submit') {
				const delivered = await deliverPermit2Submit({
					config,
					requestId,
					signRequestDetail: detailAt,
					signResult: signResultAt,
					signing,
				});
				if (!delivered.ok) return delivered;
				receipts.push(delivered.data);
				continue;
			}
			if (kind === 'forumLogin') {
				const delivered = await deliverForumLoginSignature({
					config,
					signRequestDetail: detailAt,
					signResult: signResultAt,
					signing,
				});
				if (!delivered.ok) return delivered;
				receipts.push(delivered.data);
				continue;
			}
			return {
				ok: false,
				reason: `EIP-712 sign request has unsupported delivery.kind for SDK broadcast: ${kind}.`,
			};
		}
		const chainIdRaw = reqData.DestinationChainID ?? reqData.destinationChainID;
		const chainIdNum =
			typeof chainIdRaw === 'number' ? chainIdRaw : parseInt(String(chainIdRaw), 10);
		return {
			ok: true,
			data: {
				signedTxHexes: receipts,
				chainId: Number.isFinite(chainIdNum) ? chainIdNum : 1,
				eip712ReceiptId: receipts[0],
			},
		};
	}

	if (isPersonalSignSignRequest(reqData)) {
		const personalDelivery = getPersonalSignDelivery(reqData);
		if (personalDelivery?.kind === 'railgun_shield_signature') {
			const executor = String(reqData.DestinationAddress ?? reqData.destinationAddress ?? '');
			const hex = await railgunShieldSignatureHex(result as Record<string, unknown>, executor);
			if (!hex) {
				return {ok: false, reason: 'Railgun shield-key signature is missing.'};
			}
			const chainIdRaw = reqData.DestinationChainID ?? reqData.destinationChainID;
			const chainIdNum =
				typeof chainIdRaw === 'number' ? chainIdRaw : parseInt(String(chainIdRaw), 10);
			return {
				ok: true,
				data: {
					signedTxHexes: [hex],
					chainId: Number.isFinite(chainIdNum) ? chainIdNum : 1,
					eip712ReceiptId: hex,
				},
			};
		}
		if (
			personalDelivery?.kind === 'derive_exchange' ||
			personalDelivery?.kind === 'derive_owner_login' ||
			personalDelivery?.kind === 'derive_competition_proof'
		) {
			const delivered = await deliverDerivePersonalSign({
				signRequestDetail: reqData,
				signResult: result as Record<string, unknown>,
			});
			if (!delivered.ok) return delivered;
			const chainIdRaw = reqData.DestinationChainID ?? reqData.destinationChainID;
			const chainIdNum =
				typeof chainIdRaw === 'number' ? chainIdRaw : parseInt(String(chainIdRaw), 10);
			return {
				ok: true,
				data: {
					signedTxHexes: [],
					chainId: Number.isFinite(chainIdNum) ? chainIdNum : 1,
					eip712ReceiptId: delivered.data,
				},
			};
		}
		if (personalDelivery?.kind !== 'arcus_create_api_key') {
			return {
				ok: false,
				reason: 'personal_sign delivery kind is not supported for SDK broadcast.',
			};
		}
		const delivered = await deliverArcusSignature({
			signRequestDetail: reqData,
			signResult: result as Record<string, unknown>,
		});
		if (!delivered.ok) return delivered;
		const chainIdRaw = reqData.DestinationChainID ?? reqData.destinationChainID;
		const chainIdNum =
			typeof chainIdRaw === 'number' ? chainIdRaw : parseInt(String(chainIdRaw), 10);
		return {
			ok: true,
			data: {
				signedTxHexes: [],
				chainId: Number.isFinite(chainIdNum) ? chainIdNum : 4663,
				eip712ReceiptId: delivered.data,
			},
		};
	}

	if (isParadexSignRequest(reqData)) {
		const delivered = await deliverParadexSignature({
			signRequestDetail: reqData,
			signResult: result as Record<string, unknown>,
		});
		if (!delivered.ok) return delivered;
		const chainIdRaw = reqData.DestinationChainID ?? reqData.destinationChainID;
		const chainIdNum =
			typeof chainIdRaw === 'number' ? chainIdRaw : parseInt(String(chainIdRaw), 10);
		return {
			ok: true,
			data: {
				signedTxHexes: [],
				chainId: Number.isFinite(chainIdNum) ? chainIdNum : 1,
				eip712ReceiptId: delivered.data,
			},
		};
	}

	if (isArcusSignRequest(reqData)) {
		const delivered = await deliverArcusSignature({
			signRequestDetail: reqData,
			signResult: result as Record<string, unknown>,
		});
		if (!delivered.ok) return delivered;
		const chainIdRaw = reqData.DestinationChainID ?? reqData.destinationChainID;
		const chainIdNum =
			typeof chainIdRaw === 'number' ? chainIdRaw : parseInt(String(chainIdRaw), 10);
		return {
			ok: true,
			data: {
				signedTxHexes: [],
				chainId: Number.isFinite(chainIdNum) ? chainIdNum : 4663,
				eip712ReceiptId: delivered.data,
			},
		};
	}

	const chainIdRaw =
		result.chainId ?? result.ChainID ?? reqData.DestinationChainID ?? reqData.destinationChainID;
	const chainIdNum =
		typeof chainIdRaw === 'number'
			? chainIdRaw
			: parseInt(String(chainIdRaw), 10);
	if (Number.isNaN(chainIdNum)) {
		return {ok: false, reason: 'Missing valid chain id for broadcast.'};
	}

	const keyGenId = keyGenIdFromRecord(reqData);
	const kg = keyGenId ? await fetchKeyGenResult(config, keyGenId) : null;
	if (!kg?.ok) {
		return {ok: false, reason: 'Could not load KeyGen for broadcast preflight.'};
	}

	const isBatch = isBatchSignRequest(reqData);
	const batchN = isBatch ? getBatchLength(reqData) : 0;
	const batchSignedTxsPrebuilt = (result.SignedTxs ?? result.signedTxs) as
		| string[]
		| undefined;
	const batchSignedTxsBuilt =
		buildBatchSignedTxsFromResult(result) ??
		buildBatchSignedTxsFromResult({
			...result,
			MessageRawBatch:
				result.MessageRawBatch ??
				result.messageRawBatch ??
				reqData.MessageRawBatch ??
				reqData.messageRawBatch,
		});
	let signedHexes: string[];

	if (isBatch && batchN > 0) {
		const batchSignedTxs =
			Array.isArray(batchSignedTxsPrebuilt) &&
			batchSignedTxsPrebuilt.length === batchN
				? batchSignedTxsPrebuilt
				: batchSignedTxsBuilt != null && batchSignedTxsBuilt.length === batchN
					? batchSignedTxsBuilt
					: null;
		if (batchSignedTxs == null) {
			return {
				ok: false,
				reason: `Could not build ${batchN} signed transaction(s) from batch signatures.`,
			};
		}
		signedHexes = batchSignedTxs.map(h => (h.startsWith('0x') ? h : `0x${h}`));
	} else {
		const single = await resolveSingleSignedTxHex(
			config,
			requestId,
			reqData,
			result,
			chainIdNum,
		);
		if (!single.ok) return single;
		signedHexes = [
			single.data.startsWith('0x') ? single.data : `0x${single.data}`,
		];
	}

	const preflight = await assertExecutorNativeSufficientForSignedHexes(config, {
		keyGenResult: kg.data,
		chainId: chainIdNum,
		signedTxHexes: signedHexes,
	});
	if (!preflight.ok) return preflight;

	return {
		ok: true,
		data: {
			signedTxHexes: signedHexes,
			chainId: chainIdNum,
		},
	};
}

export async function buildBroadcastSignResult(
	config: NodeSdkConfig,
	input: unknown,
	signing: ManagementSigningMethod = DEFAULT_MANAGEMENT_SIGNING,
): Promise<SdkResult<BuiltBroadcastSignResult>> {
	const parsed = BroadcastSignResultInputSchema.safeParse(input);
	if (!parsed.success) {
		return {ok: false, reason: 'Invalid broadcast sign result input.'};
	}

	const resolved = await resolveBroadcastSignedHexes(config, parsed.data.requestId, signing);
	if (!resolved.ok) return resolved;

	return {
		ok: true,
		data: {
			signedTxHexes: resolved.data.signedTxHexes,
			requestId: parsed.data.requestId,
			chainId: resolved.data.chainId,
			...(resolved.data.eip712ReceiptId != null
				? {eip712ReceiptId: resolved.data.eip712ReceiptId}
				: {}),
		},
	};
}

export async function buildBroadcastSignResultStatusUpdate(
	config: NodeSdkConfig,
	input: {requestId: string; txHashes: string[]},
	signing: ManagementSigningMethod = DEFAULT_MANAGEMENT_SIGNING,
): Promise<SdkResult<BuiltManagementPostRequest>> {
	if (input.txHashes.length === 0) {
		return {ok: false, reason: 'At least one transaction hash is required.'};
	}

	return buildManagementPostRequest(
		config,
		{
			path: '/updateSignResultStatusById',
			buildRequestFields: () => ({
				requestId: input.requestId,
				status: 'executed',
				...(input.txHashes.length > 1
					? {batchTransactionHashes: input.txHashes}
					: {transactionHash: input.txHashes[0]}),
			}),
		},
		signing,
	);
}

async function recordBroadcastExecuted(
	config: NodeSdkConfig,
	requestId: string,
	txHashes: string[],
	signing: ManagementSigningMethod,
): Promise<SdkResult<{requestId: string; txHashes: string[]; status: 'executed'}>> {
	const self = await nodeId(config);
	if (self.ok) {
		const statusBuilt = await buildBroadcastSignResultStatusUpdate(
			config,
			{requestId, txHashes},
			signing,
		);
		if (statusBuilt.ok) {
			const signed = await managementSign(config, signing, statusBuilt.data.unsignedBody);
			if (signed.ok) {
				await mpcPostUpdateSignResultStatusById(config, signed.data);
			}
		}
	}
	return {ok: true, data: {requestId, txHashes, status: 'executed'}};
}

export async function broadcastSignResult(
	config: NodeSdkConfig,
	input: unknown,
	signing: ManagementSigningMethod = DEFAULT_MANAGEMENT_SIGNING,
): Promise<SdkResult<{requestId: string; txHashes: string[]; status: 'executed'}>> {
	const requestId =
		input != null && typeof input === 'object' && 'requestId' in input
			? String((input as {requestId?: unknown}).requestId ?? '')
			: '';
	if (parseRailgunSpendAgreeId(requestId)) {
		const chosen =
			input != null && typeof input === 'object'
				? (input as {broadcasterAddress?: unknown; broadcasterFeesId?: unknown})
				: {};
		const broadcasterAddress = typeof chosen.broadcasterAddress === 'string' ? chosen.broadcasterAddress.trim() : '';
		const broadcasterFeesId = typeof chosen.broadcasterFeesId === 'string' ? chosen.broadcasterFeesId.trim() : '';
		return executeRailgunSpend(config, requestId, {
			...(broadcasterAddress ? {broadcasterAddress} : {}),
			...(broadcasterFeesId ? {broadcasterFeesId} : {}),
		});
	}
	const bitcoin = await broadcastBitcoinSignResult(config, input, signing);
	if (bitcoin) return bitcoin;
	const parsed = BroadcastSignResultInputSchema.safeParse(input);
	if (!parsed.success) {
		return {ok: false, reason: 'Invalid broadcast sign result input.'};
	}

	const pluginPublish = await deliverMpaPluginPublishIfNeeded(
		config,
		parsed.data.requestId,
		signing,
	);
	if (pluginPublish != null) {
		if (!pluginPublish.ok) return pluginPublish;
		return recordBroadcastExecuted(config, parsed.data.requestId, [pluginPublish.data], signing);
	}

	const built = await buildBroadcastSignResult(config, input, signing);
	if (!built.ok) return built;

	if (built.data.eip712ReceiptId != null) {
		const txHashes =
			built.data.signedTxHexes.length > 0
				? built.data.signedTxHexes
				: [built.data.eip712ReceiptId];
		return recordBroadcastExecuted(config, parsed.data.requestId, txHashes, signing);
	}

	const ctx = await createPublicClientForChain(config, built.data.chainId);
	if (!ctx.ok) return ctx;

	const thorchainRequest = await mpcGetSignRequestById(config, parsed.data.requestId);
	if (thorchainRequest.ok) {
		const raw = thorchainRequest.data as Record<string, unknown>;
		const extraRaw = raw.ExtraJSON ?? raw.extraJSON;
		let extra: Record<string, unknown> | null = null;
		if (typeof extraRaw === 'string' && extraRaw.trim()) {
			try {
				extra = JSON.parse(extraRaw) as Record<string, unknown>;
			} catch {
				extra = null;
			}
		} else if (extraRaw && typeof extraRaw === 'object' && !Array.isArray(extraRaw)) {
			extra = extraRaw as Record<string, unknown>;
		}
		const swap = extra?.thorchainSwap;
		if (swap && typeof swap === 'object' && !Array.isArray(swap)) {
			const row = swap as Record<string, unknown>;
			const inboundAddress = typeof row.inboundAddress === 'string' ? row.inboundAddress : '';
			const chain = typeof row.chain === 'string' ? row.chain : '';
			if (inboundAddress && chain) {
				const {assertThorchainVaultUnchanged} = await import('./thorchain-vault-gate.js');
				const vault = await assertThorchainVaultUnchanged({chain, inboundAddress});
				if (!vault.ok) return vault;
			}
		}
	}

	const txHashes: string[] = [];
	const slowBatch = parsed.data.slowBatch === true;
	for (let i = 0; i < built.data.signedTxHexes.length; i++) {
		const hex = built.data.signedTxHexes[i]! as `0x${string}`;
		try {
			const txHash = (await ctx.data.publicClient.request({
				method: 'eth_sendRawTransaction',
				params: [hex],
			})) as string;
			txHashes.push(txHash.startsWith('0x') ? txHash : `0x${txHash}`);
		} catch (e) {
			const msg = e instanceof Error ? e.message : String(e);
			return {
				ok: false,
				reason: `Transaction ${i + 1} of ${built.data.signedTxHexes.length} failed: ${broadcastErrorMessage(msg)}`,
			};
		}
		if (slowBatch && i < built.data.signedTxHexes.length - 1) {
			const blockAfter = await ctx.data.publicClient.getBlockNumber();
			const slowDeadline = Date.now() + 6 * 60 * 1000;
			while (Date.now() < slowDeadline) {
				await new Promise(r => setTimeout(r, 2000));
				const b = await ctx.data.publicClient.getBlockNumber();
				if (b > blockAfter) break;
			}
		}
	}

	const self = await nodeId(config);
	if (!self.ok) {
		return {
			ok: true,
			data: {
				requestId: parsed.data.requestId,
				txHashes,
				status: 'executed',
			},
		};
	}

	const statusBuilt = await buildBroadcastSignResultStatusUpdate(
		config,
		{requestId: parsed.data.requestId, txHashes},
		signing,
	);
	if (statusBuilt.ok) {
		const signed = await managementSign(
			config,
			signing,
			statusBuilt.data.unsignedBody,
		);
		if (signed.ok) {
			await mpcPostUpdateSignResultStatusById(config, signed.data);
		}
	}

	return {
		ok: true,
		data: {requestId: parsed.data.requestId, txHashes, status: 'executed'},
	};
}
