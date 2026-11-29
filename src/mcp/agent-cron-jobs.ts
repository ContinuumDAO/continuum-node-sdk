import type { McpServer } from "@modelcontextprotocol/server";
import {z} from 'zod';
import type {NodeSdkConfig} from '../config/schema.js';
import {
	activateCronJob,
	addCronJob,
	addCronJobFromCatalog,
	deactivateCronJob,
	getCronJob,
	listCronJobRuns,
	listCronJobs,
	reportInstantHooks,
	removeCronJob,
	resetCronJobsFromDefaults,
	runCronJob,
	updateCronJob,
	InstantHooksReportSchema,
} from '../core/agent/cron-jobs.js';
import {
	AddCronJobFromCatalogInputSchema,
	AddCronJobInputSchema,
	AgentCronJobDetailSchema,
	AgentCronJobSummarySchema,
	CronJobRefInputSchema,
	GetCronJobQuerySchema,
	ListCronJobRunsDataSchema,
	ListCronJobRunsQuerySchema,
	ListCronJobsDataSchema,
	RemoveCronJobInputSchema,
	RunCronJobOutputSchema,
	SelectedSigningKeySchema,
	UpdateCronJobInputSchema,
} from '../schemas/extended.js';
import {camelToSnake, wrapSdk} from './tool-utils.js';

const CRON_JOB_MUTATION_OUTPUT_SCHEMA = z
	.object({
		job: AgentCronJobDetailSchema,
		selectedSigningKey: SelectedSigningKeySchema.optional(),
		signingMessage: z.string(),
	})
	.strict();

const CRON_JOB_REF_MUTATION_OUTPUT_SCHEMA = z
	.object({
		job: AgentCronJobSummarySchema,
		selectedSigningKey: SelectedSigningKeySchema.optional(),
		signingMessage: z.string(),
	})
	.strict();

const REMOVE_CRON_JOB_OUTPUT_SCHEMA = z
	.object({
		message: z.string(),
		selectedSigningKey: SelectedSigningKeySchema.optional(),
		signingMessage: z.string(),
	})
	.strict();

const RUN_CRON_JOB_OUTPUT_SCHEMA = z
	.object({
		enqueue: RunCronJobOutputSchema,
		selectedSigningKey: SelectedSigningKeySchema.optional(),
		signingMessage: z.string(),
	})
	.strict();

export function registerAgentCronJobTools(
	server: McpServer,
	config: NodeSdkConfig,
): void {
	/* @mcp-codemod-error Could not verify `inputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. | Could not verify `outputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. */
	server.registerTool(
		camelToSnake('listCronJobs'),
		{
			description:
				'List agent cron jobs (GET /listCronJobs): job summaries plus availableCatalog (bundled defaults from agent_llm_config.defaults/cron/jobs.json not yet installed). Message body omitted on summaries.',
			inputSchema: z.object({}).strict(),
			outputSchema: ListCronJobsDataSchema,
		},
		async () => wrapSdk(listCronJobs(config)),
	);

	server.registerTool(
		camelToSnake('reportInstantHooks'),
		{
			description:
				'Report the instant sign-request hooks (GET /listCronJobs). signRequestAgree covers auto-accept, reject-all, and both conditional Join jobs. signAndBroadcast is auto-sign-and-broadcast. On each job, set is the Instant checkbox, active is the enabled flag, and telegramNotify is whether a successful run is sent to Telegram. The hook runs only when that job is both set and active. Only one job on the node can be set. The group fields describe the job that currently holds the hook. jobs[] lists every eligible job, including ones that are not installed.',
			inputSchema: z.object({}).strict(),
			outputSchema: InstantHooksReportSchema,
		},
		async () => wrapSdk(reportInstantHooks(config)),
	);

	/* @mcp-codemod-error Could not verify `inputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. | Could not verify `outputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. */
	server.registerTool(
		camelToSnake('getCronJob'),
		{
			description:
				'Get one agent cron job by id or name (GET /getCronJob), including the instruction message.',
			inputSchema: GetCronJobQuerySchema,
			outputSchema: AgentCronJobDetailSchema,
		},
		async (query: z.infer<typeof GetCronJobQuerySchema>) =>
			wrapSdk(getCronJob(config, query)),
	);

	/* @mcp-codemod-error Could not verify `inputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. | Could not verify `outputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. */
	server.registerTool(
		camelToSnake('listCronJobRuns'),
		{
			description:
				'List recent run history for a cron job (GET /listCronJobRuns). Default limit 50.',
			inputSchema: ListCronJobRunsQuerySchema,
			outputSchema: ListCronJobRunsDataSchema,
		},
		async (query: z.infer<typeof ListCronJobRunsQuerySchema>) =>
			wrapSdk(listCronJobRuns(config, query)),
	);

	/* @mcp-codemod-error Could not verify `inputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. | Could not verify `outputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. */
	server.registerTool(
		camelToSnake('addCronJob'),
		{
			description:
				'Create a scheduled agent task (POST /addCronJob, management-signed). Required: name, message, schedule. Optional telegramNotify: when true, the host sends the final assistant answer to Telegram after each successful run (TELEGRAM_OPERATOR_CHAT_ID). Optional omitHistory: when true, each run is sent to the model with an empty history; the chat transcript is still saved. Schedule must be an object OR a shorthand string — e.g. {"kind":"every","everyMs":300000} for every 5 minutes, "every 5 minutes", "5m", "*/5 * * * *" (cron expr), or {"kind":"cron","expr":"0 7 * * *","tz":"UTC"}. New jobs default enabled.',
			inputSchema: AddCronJobInputSchema,
			outputSchema: CRON_JOB_MUTATION_OUTPUT_SCHEMA,
		},
		async (input: z.infer<typeof AddCronJobInputSchema>) =>
			wrapSdk(addCronJob(config, input)),
	);

	/* @mcp-codemod-error Could not verify `inputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. | Could not verify `outputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. */
	server.registerTool(
		camelToSnake('updateCronJob'),
		{
			description:
				'Update cron job schedule, message, deleteAfterRun, telegramNotify, or omitHistory only (POST /updateCronJob). omitHistory true sends each run to the model with an empty history; the chat transcript is still saved. Schedule accepts object or shorthand string (same as add_cron_job). Does not change enabled — use activate_cron_job or deactivate_cron_job. Requires id or name.',
			inputSchema: UpdateCronJobInputSchema,
			outputSchema: CRON_JOB_MUTATION_OUTPUT_SCHEMA,
		},
		async (input: z.infer<typeof UpdateCronJobInputSchema>) =>
			wrapSdk(updateCronJob(config, input)),
	);

	/* @mcp-codemod-error Could not verify `inputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. | Could not verify `outputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. */
	server.registerTool(
		camelToSnake('activateCronJob'),
		{
			description:
				'Enable a cron job and recompute nextRunAt (POST /activateCronJob, management-signed).',
			inputSchema: CronJobRefInputSchema,
			outputSchema: CRON_JOB_REF_MUTATION_OUTPUT_SCHEMA,
		},
		async (input: z.infer<typeof CronJobRefInputSchema>) =>
			wrapSdk(activateCronJob(config, input)),
	);

	/* @mcp-codemod-error Could not verify `inputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. | Could not verify `outputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. */
	server.registerTool(
		camelToSnake('deactivateCronJob'),
		{
			description:
				'Disable a cron job without deleting it (POST /deactivateCronJob). Job, conversation, and run log are retained.',
			inputSchema: CronJobRefInputSchema,
			outputSchema: CRON_JOB_REF_MUTATION_OUTPUT_SCHEMA,
		},
		async (input: z.infer<typeof CronJobRefInputSchema>) =>
			wrapSdk(deactivateCronJob(config, input)),
	);

	/* @mcp-codemod-error Could not verify `inputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. | Could not verify `outputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. */
	server.registerTool(
		camelToSnake('removeCronJob'),
		{
			description:
				'Remove a cron job (POST /removeCronJob). Default deleteConversation false keeps the linked agent conversation; set true to delete it too.',
			inputSchema: RemoveCronJobInputSchema,
			outputSchema: REMOVE_CRON_JOB_OUTPUT_SCHEMA,
		},
		async (input: z.infer<typeof RemoveCronJobInputSchema>) =>
			wrapSdk(removeCronJob(config, input)),
	);

	/* @mcp-codemod-error Could not verify `inputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. | Could not verify `outputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. */
	server.registerTool(
		camelToSnake('runCronJob'),
		{
			description:
				'Manually trigger a cron job run (POST /runCronJob). Returns enqueued status immediately; execution is async. Works even when the job is deactivated.',
			inputSchema: CronJobRefInputSchema,
			outputSchema: RUN_CRON_JOB_OUTPUT_SCHEMA,
		},
		async (input: z.infer<typeof CronJobRefInputSchema>) =>
			wrapSdk(runCronJob(config, input)),
	);

	server.registerTool(
		camelToSnake('addCronJobFromCatalog'),
		{
			description:
				'Activate one cron job from the repository catalog (POST /addCronJobFromCatalog, management-signed). Use list_cron_jobs availableCatalog for names. Copies schedule and message from agent_llm_config.defaults/cron/jobs.json.',
			inputSchema: AddCronJobFromCatalogInputSchema,
			outputSchema: CRON_JOB_MUTATION_OUTPUT_SCHEMA,
		},
		async (input: z.infer<typeof AddCronJobFromCatalogInputSchema>) =>
			wrapSdk(addCronJobFromCatalog(config, input)),
	);

	const RESET_CRON_JOBS_OUTPUT_SCHEMA = z
		.object({
			jobCount: z.number().int().nonnegative(),
			selectedSigningKey: SelectedSigningKeySchema.optional(),
			signingMessage: z.string(),
		})
		.strict();

	server.registerTool(
		camelToSnake('resetCronJobsFromDefaults'),
		{
			description:
				'Overwrite bundled default cron jobs from agent_llm_config.defaults/cron/jobs.json (POST /resetCronJobsFromDefaults, management-signed). Preserves id/conversationId for existing default jobs; custom jobs not in the catalog are kept.',
			inputSchema: z.object({}).strict(),
			outputSchema: RESET_CRON_JOBS_OUTPUT_SCHEMA,
		},
		async () => wrapSdk(resetCronJobsFromDefaults(config)),
	);
}
