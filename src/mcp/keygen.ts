import type { McpServer } from "@modelcontextprotocol/server";
import {z} from 'zod';
import type {NodeSdkConfig} from '../config/schema.js';
import {
	acceptKeyGenRequest,
	createKeyGenRequest,
	fetchGlobalNonceByKeyGenId,
	fetchKeyGenResult,
	getKeyGenParentGroupId,
	getKeyGenRequestById,
	getPreferredKeyGen,
	keyGenFilterSchema,
	listKeyGenRequests,
	postPreferredKeyGen,
	type KeyGenFilter,
} from '../core/keygen.js';
import {
	GroupIdSchema,
	KeyGenIdSchema,
	KeyGenRequestSchema,
	KeyTypeSchema,
	MsgCheckSchema,
	NodeIdSchema,
	PostPreferredKeyGenInputSchema,
	PreferredKeyGenStatusSchema,
	SelectedSigningKeySchema,
	type GroupId,
	type Key,
	type KeyGenId,
	type MsgCheck,
} from '../schemas/extended.js';
import {camelToSnake, MCP_LOOSE_OBJECT_SCHEMA, wrapSdk} from './tool-utils.js';

const POST_PREFERRED_KEY_GEN_OUTPUT_SCHEMA = z
	.object({
		message: z.string(),
		selectedSigningKey: SelectedSigningKeySchema.optional(),
		signingMessage: z.string(),
	})
	.strict();

export function registerKeyGenTools(
	server: McpServer,
	config: NodeSdkConfig,
): void {
	server.registerTool(
		camelToSnake('createKeyGenRequest'),
		{
			description:
				'Create a keygen request for group members to generate a new MPC key pair. `gate` is the signing threshold: the minimum number of group members that must participate to sign (CGGMP24/FROST). `keyType` `bitcoin-taproot` is a separate Schnorr KeyGen for Bitcoin Taproot (bc1p…), not the SegWit address from secp256k1. `keyType` `stark` is CGGMP24 Stark-curve ECDSA for Paradex-style r,s signatures.',
			inputSchema: z.object({
				groupId: GroupIdSchema,
				gate: z.number().int().min(2),
				msgCheck: MsgCheckSchema,
				keyType: KeyTypeSchema,
			}),
			outputSchema: z.object({
				requestId: KeyGenIdSchema,
				selectedSigningKey: SelectedSigningKeySchema,
				signingMessage: z.string(),
			}),
		},
		async (input: {
			groupId: GroupId;
			gate: number;
			msgCheck: MsgCheck;
			keyType: Key;
		}) => wrapSdk(createKeyGenRequest(config, input)),
	);

	server.registerTool(
		camelToSnake('acceptKeyGenRequest'),
		{
			description:
				'Agree to / accept a pending keygen request (operator: "agree to a keygen request").',
			inputSchema: z.object({requestId: KeyGenIdSchema}),
			outputSchema: z.object({
				message: z.string(),
				selectedSigningKey: SelectedSigningKeySchema,
				signingMessage: z.string(),
			}),
		},
		async ({requestId}: {requestId: string}) =>
			wrapSdk(acceptKeyGenRequest(config, {requestId})),
	);

	server.registerTool(
		camelToSnake('listKeyGenRequests'),
		{
			description:
				'List keygen requests and agreementChecks (who still needs to agree). Optional filter and pagination.',
			inputSchema: z.object({
				filter: keyGenFilterSchema.optional(),
				pagenum: z.number().int().nonnegative().optional(),
				pagesize: z.number().int().positive().optional(),
			}),
			outputSchema: z.object({
				localNodeId: NodeIdSchema,
				requests: z.array(KeyGenRequestSchema),
				agreementChecks: z.array(
					z.object({
						requestId: KeyGenIdSchema,
						originator: NodeIdSchema.optional(),
						isOriginatorLocal: z.boolean(),
						agreementRequired: z.boolean(),
						note: z.string(),
					}),
				),
			}),
		},
		async (input: {
			filter?: KeyGenFilter;
			pagenum?: number;
			pagesize?: number;
		}) => wrapSdk(listKeyGenRequests(config, input)),
	);

	server.registerTool(
		camelToSnake('getKeyGenRequestById'),
		{
			description: 'Get a single MPC key generation request by ID.',
			inputSchema: z.object({id: KeyGenIdSchema}),
			outputSchema: z.object({
				request: KeyGenRequestSchema,
				localNodeId: NodeIdSchema,
				isOriginatorLocal: z.boolean(),
				agreementRequired: z.boolean(),
				note: z.string(),
			}),
		},
		async ({id}: {id: string}) =>
			wrapSdk(getKeyGenRequestById(config, {id})),
	);

	/* @mcp-codemod-error Could not verify `outputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. */
	server.registerTool(
		camelToSnake('fetchKeyGenResult'),
		{
			description:
				'Get the MPC key generation result for a completed KeyGen (GET /getKeyGenResultById). For secp256k1 keys, use ethereumaddress as the canonical EVM executor/wallet address. Never derive an address from pubkeyhex or pubKey. On failure, report the tool error verbatim and retry; do not compute Keccak from the public key.',
			inputSchema: z.object({id: KeyGenIdSchema}),
			outputSchema: MCP_LOOSE_OBJECT_SCHEMA,
		},
		async ({id}: {id: string}) => wrapSdk(fetchKeyGenResult(config, id)),
	);

	server.registerTool(
		camelToSnake('getKeyGenParentGroupId'),
		{
			description: 'Get the parent group ID for a key generation request.',
			inputSchema: z.object({id: KeyGenIdSchema}),
			outputSchema: z.object({
				requestid: z.string(),
				groupId: GroupIdSchema,
			}),
		},
		async ({id}: {id: string}) =>
			wrapSdk(getKeyGenParentGroupId(config, {id})),
	);

	server.registerTool(
		camelToSnake('fetchGlobalNonceByKeyGenId'),
		{
			description: 'Get the global nonce for a key generation request.',
			inputSchema: z.object({id: KeyGenIdSchema}),
			outputSchema: z.object({globalNonce: z.number()}),
		},
		async ({id}: {id: string}) => {
			const result = await fetchGlobalNonceByKeyGenId(config, id);
			if (!result.ok) {
				return {
					content: [{type: 'text' as const, text: result.reason}],
					isError: true,
				};
			}
			return {
				content: [
					{
						type: 'text' as const,
						text: JSON.stringify({globalNonce: result.data}),
					},
				],
				structuredContent: {globalNonce: result.data},
			};
		},
	);

	/* @mcp-codemod-error Could not verify `inputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. | Could not verify `outputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. */
	server.registerTool(
		camelToSnake('getPreferredKeyGen'),
		{
			description:
				'Get the node\'s preferred MPC KeyGen request id (GET /getPreferredKeyGen) for multisign, charts, and agent defaults. Returns keyGenId, pubKey, keyType — not an EVM address and not the Ed25519 management signer (use get_preferred_management_signer for that). For EVM executor address: fetch_key_gen_result with keyGenId → ethereumaddress. Empty strings when unset or ineligible.',
			inputSchema: z.object({}).strict(),
			outputSchema: PreferredKeyGenStatusSchema,
		},
		async () => wrapSdk(getPreferredKeyGen(config)),
	);

	/* @mcp-codemod-error Could not verify `inputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. | Could not verify `outputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. */
	server.registerTool(
		camelToSnake('postPreferredKeyGen'),
		{
			description:
				'Store a multi-agree KeyGen request id as the agent default for composing multiSignRequest payloads (POST /postPreferredKeyGen, management-signed). The KeyGen must have msgCheck multi-agree, a non-ejected result with a public key, and exist on this node.',
			inputSchema: PostPreferredKeyGenInputSchema,
			outputSchema: POST_PREFERRED_KEY_GEN_OUTPUT_SCHEMA,
		},
		async (input: z.infer<typeof PostPreferredKeyGenInputSchema>) =>
			wrapSdk(postPreferredKeyGen(config, input)),
	);
}

/** @deprecated Use registerKeyGenTools */
export const registerKeygenTools = registerKeyGenTools;
