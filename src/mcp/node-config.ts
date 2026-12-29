import type { McpServer } from "@modelcontextprotocol/server";
import {z} from 'zod';
import type {NodeSdkConfig} from '../config/schema.js';
import {
	getMaintenanceRestartGate,
	getMqttLogin,
	getMqttTlsPublicKey,
	setConfiguredNodes,
	rotateRelayMqttKey,
	setMqttLogin,
	setMqttTlsKey,
} from '../core/node-config.js';
import {SelectedSigningKeySchema} from '../schemas/extended.js';
import {
	GetMqttLoginDataSchema,
	GetMqttTlsPublicKeyDataSchema,
	MaintenanceRestartGateDataSchema,
	SetConfiguredNodesDataSchema,
	SetConfiguredNodesInputSchema,
	RotateRelayMqttKeyDataSchema,
	SetMqttLoginDataSchema,
	SetMqttLoginInputSchema,
	SetMqttTlsKeyDataSchema,
	SetMqttTlsKeyInputSchema,
} from '../schemas/extended.js';
import {camelToSnake, wrapSdk} from './tool-utils.js';

export function registerNodeConfigTools(
	server: McpServer,
	config: NodeSdkConfig,
): void {
	server.registerTool(
		camelToSnake('getMqttTlsPublicKey'),
		{
			description:
				'Fetch this node’s MQTT broker TLS CA certificate (GET /getMSQTTKey). After restart, peers fetch the certificate themselves. Use on the relay only if a peer reports that the fetch failed. Search tags: mqtt, tls, relay, ca cert, peers.',
			inputSchema: z.object({}).strict(),
			outputSchema: GetMqttTlsPublicKeyDataSchema,
		},
		async () => wrapSdk(getMqttTlsPublicKey(config)),
	);

	server.registerTool(
		camelToSnake('setMqttTlsKey'),
		{
			description:
				'Write the MQTT broker TLS CA PEM on this node (POST /postMSQTTKey, management-signed over the PEM bytes). Use on a peer after get_mqtt_tls_public_key on the relay, and only if the automatic fetch failed. Also copy the MQTT login with set_mqtt_login. Restart the node (docker compose on the host) after apply. Search tags: mqtt, tls, set mqtt key, peer, relay.',
			inputSchema: SetMqttTlsKeyInputSchema,
			outputSchema: SetMqttTlsKeyDataSchema.extend({
				selectedSigningKey: SelectedSigningKeySchema.optional(),
				signingMessage: z.string(),
			}),
		},
		async ({caCertPem}: {caCertPem: string}) =>
			wrapSdk(setMqttTlsKey(config, {caCertPem})),
	);

	server.registerTool(
		camelToSnake('getMqttLogin'),
		{
			description:
				'Fetch this node’s MQTT broker login (GET /getMQTTAuth). After restart, peers fetch the login themselves. Use on the relay only if a peer could not fetch it. Search tags: mqtt, login, password, relay, peers.',
			inputSchema: z.object({}).strict(),
			outputSchema: GetMqttLoginDataSchema,
		},
		async () => wrapSdk(getMqttLogin(config)),
	);

	server.registerTool(
		camelToSnake('setMqttLogin'),
		{
			description:
				'Write the MQTT broker login on this node (POST /postMQTTAuth, management-signed JSON). Use on a peer after get_mqtt_login on the relay, and only if the automatic fetch failed. Also copy the CA PEM with set_mqtt_tls_key if that file is missing. Restart the node (docker compose on the host) after apply. Search tags: mqtt, login, password, set mqtt login, peer, relay.',
			inputSchema: SetMqttLoginInputSchema,
			outputSchema: SetMqttLoginDataSchema.extend({
				selectedSigningKey: SelectedSigningKeySchema.optional(),
				signingMessage: z.string(),
			}),
		},
		async ({username, password}: {username: string; password: string}) =>
			wrapSdk(setMqttLogin(config, {username, password})),
	);

	server.registerTool(
		camelToSnake('rotateRelayMqttKey'),
		{
			description:
				'Rotate the MQTT key on this Relay node (POST /rotateRelayMqttKey, management-signed). Writes a new CA and broker certificate. Host automation restarts Mosquitto and the node service. Peers then need the new key: Open relay discovery, or copy it with get_mqtt_tls_public_key. Use only on the Relay. Search tags: mqtt, rotate, relay, ca cert, mqtt key.',
			inputSchema: z.object({}).strict(),
			outputSchema: RotateRelayMqttKeyDataSchema.extend({
				selectedSigningKey: SelectedSigningKeySchema.optional(),
				signingMessage: z.string(),
			}),
		},
		async () => wrapSdk(rotateRelayMqttKey(config)),
	);

	server.registerTool(
		camelToSnake('setConfiguredNodes'),
		{
			description:
				'Set the relay (first IPv4) and peer IPv4 list via POST /configUpdatePlan + /configUpdateImplement. Every collaborating node must use the same first/relay address. Do not pass 0.0.0.0. Restart the node after apply. Search tags: peers, relay, peer ip, configured nodes, mqtt relay.',
			inputSchema: SetConfiguredNodesInputSchema,
			outputSchema: SetConfiguredNodesDataSchema.extend({
				selectedSigningKey: SelectedSigningKeySchema.optional(),
				signingMessage: z.string(),
			}),
		},
		async ({
			peers,
			managementHttpPort,
		}: {
			peers: string[];
			managementHttpPort?: number;
		}) => wrapSdk(setConfiguredNodes(config, {peers, managementHttpPort})),
	);

	server.registerTool(
		camelToSnake('getMaintenanceRestartGate'),
		{
			description:
				'Read whether it is safe to restart the node process (GET /maintenance/restartGate). This tool does not restart anything — run `docker compose restart` on the VPS as the operator after peer/MQTT config. Search tags: restart, compose, drain, maintenance.',
			inputSchema: z.object({}).strict(),
			outputSchema: MaintenanceRestartGateDataSchema,
		},
		async () => wrapSdk(getMaintenanceRestartGate(config)),
	);
}
