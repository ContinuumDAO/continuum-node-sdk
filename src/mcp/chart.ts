import type { McpServer, CallToolResult } from "@modelcontextprotocol/server";
import {z} from 'zod';
import '../core/chart/live/fetch-tick.js';
import {applyChartDrawings, preprocessApplyChartDrawingsInput} from '../core/chart/apply-chart-drawings.js';
import {listChartAnalysisOptions} from '../core/chart/analysis/analysis-catalog.js';
import {
	AnalyzeKeyLevelsInputSchema,
	AnalyzeKeyLevelsOutputSchema,
	AnalyzeKeyLevelFibonacciInputSchema,
	AnalyzeKeyLevelFibonacciOutputSchema,
	AnalyzeMomentumInputSchema,
	AnalyzeMomentumOutputSchema,
	AnalyzeRangeVolatilityInputSchema,
	AnalyzeRangeVolatilityOutputSchema,
	AnalyzeTrendStructureInputSchema,
	AnalyzeTrendStructureOutputSchema,
	analyzeKeyLevels,
	analyzeKeyLevelFibonacci,
	analyzeMomentum,
	analyzeRangeVolatility,
	analyzeTrendStructure,
} from '../core/chart/analysis/analyze-tools.js';
import {
	AnalyzeElliottWavesInputSchema,
	AnalyzeElliottWavesOutputSchema,
	analyzeElliottWavesTool,
} from '../core/chart/analysis/elliott-waves-analyze-tools.js';
import {
	ApplyElliottWaveDrawingsInputSchema,
	applyElliottWaveDrawings,
	calculateElliottWaveDrawings,
	CalculateElliottWaveDrawingsOutputSchema,
} from '../core/chart/analysis/elliott-wave-drawings-tools.js';
import {
	AnalyzeBollingerBandsInputSchema,
	AnalyzeBollingerBandsOutputSchema,
	analyzeBollingerBands,
} from '../core/chart/analysis/bollinger-analyze-tools.js';
import {
	AnalyzeDonchianBreakoutInputSchema,
	AnalyzeDonchianBreakoutOutputSchema,
	analyzeDonchianBreakout,
} from '../core/chart/analysis/donchian-analyze-tools.js';
import {
	AnalyzeSupertrendInputSchema,
	AnalyzeSupertrendOutputSchema,
	analyzeSupertrend,
} from '../core/chart/analysis/supertrend-analyze-tools.js';
import {
	AnalyzeIchimokuInputSchema,
	AnalyzeIchimokuOutputSchema,
	analyzeIchimoku,
} from '../core/chart/analysis/ichimoku-analyze-tools.js';
import {
	AnalyzeZScoreInputSchema,
	AnalyzeZScoreOutputSchema,
	analyzeZScore,
} from '../core/chart/analysis/z-score-analyze-tools.js';
import {
	AnalyzeMovingAveragesInputSchema,
	AnalyzeMovingAveragesOutputSchema,
	analyzeMovingAverages,
} from '../core/chart/analysis/moving-averages-analyze-tools.js';
import {
	AnalyzeMacdCrossoverInputSchema,
	AnalyzeMacdCrossoverOutputSchema,
	analyzeMacdCrossover,
} from '../core/chart/analysis/macd-crossover-analyze-tools.js';
import {
	AnalyzeDivergenceInputSchema,
	AnalyzeDivergenceOutputSchema,
	analyzeDivergence,
} from '../core/chart/analysis/divergence-analyze-tools.js';
import {
	AnalyzeLiquidityDepthInputSchema,
	AnalyzeLiquidityDepthOutputSchema,
	analyzeLiquidityDepth,
} from '../core/chart/analysis/liquidity-depth-analyze-tools.js';
import {
	ApplyLiquidityDepthDrawingsInputSchema,
	ApplyLiquidityDepthDrawingsOutputSchema,
	applyLiquidityDepthDrawings,
} from '../core/chart/analysis/liquidity-depth-drawings-tools.js';
import {
	ApplyDivergenceDrawingsInputSchema,
	applyDivergenceDrawings,
	calculateDivergenceDrawings,
	CalculateDivergenceDrawingsOutputSchema,
} from '../core/chart/analysis/divergence-drawings-tools.js';
import {
	AnalyzeCandlestickPatternsInputSchema,
	AnalyzeCandlestickPatternsOutputSchema,
	analyzeCandlestickPatterns,
} from '../core/chart/analysis/candlestick-patterns-tools.js';
import {
	AnalyzeChartPatternsInputSchema,
	AnalyzeChartPatternsOutputSchema,
	analyzeChartPatterns,
} from '../core/chart/analysis/chart-patterns-tools.js';
import {
	CalculateChartPatternDrawingsOutputSchema,
	applyChartPatternDrawings,
	calculateChartPatternDrawings,
} from '../core/chart/analysis/chart-patterns-drawings-tools.js';
import {tradeDeskUniversalInputSchema} from '../core/chart/analysis/trade-setups/trade-desk-universal-input.js';
import {
	ApplyKeyFibDrawingsInputSchema,
	applyKeyFibDrawings,
} from '../core/chart/analysis/key-fib-drawings-tools.js';
import {
	ApplyKeyLevelDrawingsInputSchema,
	applyKeyLevelDrawings,
} from '../core/chart/analysis/key-level-drawings-tools.js';
import {
	ApplyTrendLineDrawingsInputSchema,
	applyTrendLineDrawings,
} from '../core/chart/analysis/trend-line-drawings-tools.js';
import {stripChartPatternAnalysisForMcpApply} from '../core/chart/chart-pattern-session-store.js';
import {listChartCustomizationOptions} from '../core/chart/customization-catalog.js';
import {
	CalculateFibonacciRangeInputSchema,
	CalculateFibonacciRangeOutputSchema,
	CalculateKeyLevelsInputSchema,
	CalculateKeyLevelsOutputSchema,
	CalculatePivotPointsInputSchema,
	CalculatePivotPointsOutputSchema,
	CalculateTrendLinesInputSchema,
	CalculateTrendLinesOutputSchema,
	calculateFibonacciRange,
	calculateKeyLevels,
	calculatePivotPoints,
	calculateTrendLines,
} from '../core/chart/levels/calculate-tools.js';
import {prepareChart} from '../core/chart/prepare.js';
import {
	PrepareChartFromRowsOutputSchema,
	prepareChartFromRows,
} from '../core/chart/prepare-from-rows.js';
import {
	ChartPrepareReplaySchema,
	PrepareChartInputSchema,
	PrepareChartOutputSchema,
	PrepareChartOverlaysSchema,
} from '../core/chart/schemas.js';
import {ChartFibonacciOverlaySchema} from '../core/chart/overlay-schemas.js';
import {ChartLiveBindingSchema} from '../core/chart/live/schemas.js';
import type {SdkResult} from '../core/result.js';
import {AGENT_OHLCV_DATA_POLICY} from '../core/chart/analysis/analysis-meta.js';
import {
	buildOhlcvSessionBindHint,
	getBoundOhlcvFetch,
} from '../core/chart/ohlcv-session-store.js';
import type {PrepareChartOutput} from '../core/chart/schemas.js';
import {getOhlcvSessionKey} from './ohlcv-session-context.js';
import {slimChartCallToolResult} from './ohlcv-session-wrapper.js';
import {slimAnalysisOutputForAgent} from '../core/chart/analysis/analysis-agent-view.js';
import {camelToSnake, mcpStructuredContent, sdkResultToCallToolResult} from './tool-utils.js';

function buildResponsePrefixLines<T extends {meta?: {warnings?: string[]; dataPolicy?: string}}>(
	data: T,
): string[] {
	const prefixLines = [data.meta?.dataPolicy ?? AGENT_OHLCV_DATA_POLICY];
	if (data.meta?.warnings?.length) {
		prefixLines.push(...data.meta.warnings);
	}
	return prefixLines;
}

function attachSessionBindMeta(data: Record<string, unknown>): Record<string, unknown> {
	const sessionKey = getOhlcvSessionKey();
	const bound = getBoundOhlcvFetch(sessionKey);
	const hint = bound ? buildOhlcvSessionBindHint(bound) : undefined;
	if (!hint) {
		return data;
	}
	const meta =
		data.meta && typeof data.meta === 'object' && !Array.isArray(data.meta)
			? {...(data.meta as Record<string, unknown>)}
			: {};
	meta.sessionBind = hint;
	return {...data, meta};
}

function chartToolResult(result: SdkResult<PrepareChartOutput>): CallToolResult {
	if (!result.ok) {
		return sdkResultToCallToolResult(result);
	}
	const prefixText = buildResponsePrefixLines(result.data).join('\n');
	return slimChartCallToolResult(result, prefixText);
}

function analysisToolResult<T extends {meta?: {warnings?: string[]; dataPolicy?: string}; analysis?: unknown}>(
	result: SdkResult<T>,
): CallToolResult {
	if (!result.ok) {
		return sdkResultToCallToolResult(result);
	}
	const prefixText = buildResponsePrefixLines(result.data).join('\n');
	const structured = attachSessionBindMeta(mcpStructuredContent(result.data));
	const slimStructured =
		result.data.analysis && typeof result.data.analysis === 'object'
			? slimAnalysisOutputForAgent({
					analysis: result.data.analysis as Record<string, unknown>,
					meta: structured.meta as Record<string, unknown> | undefined,
				})
			: structured;
	return {
		content: [{type: 'text', text: `${prefixText}\n${JSON.stringify(slimStructured)}`}],
		structuredContent: structured,
	};
}

const ApplyChartDrawingsInputSchema = z.preprocess(
	preprocessApplyChartDrawingsInput,
	z
		.object({
			title: z.string().trim().min(1).max(256).optional(),
			label: z.string().trim().min(1).max(128).optional(),
			ohlcvDigest: z.string().trim().min(1).max(512).optional(),
			toolResult: z.unknown().optional(),
			rows: z.array(z.unknown()).min(1).optional(),
			prepareReplay: ChartPrepareReplaySchema.optional(),
			live: ChartLiveBindingSchema.optional(),
			horizontalLevels: z
			.array(
				z
					.object({
						price: z.number(),
						label: z.string().optional(),
						kind: z.enum(['support', 'resistance', 'level']).optional(),
					})
					.strict(),
			)
			.optional(),
		pivotLevels: z
			.array(z.object({id: z.string(), price: z.number()}).strict())
			.optional(),
		fibonacci: ChartFibonacciOverlaySchema.optional(),
		trendLines: z
			.array(
				z
					.object({
						kind: z.enum(['support', 'resistance']),
						pointA: z.object({time: z.number(), price: z.number()}).strict(),
						pointB: z.object({time: z.number(), price: z.number()}).strict(),
						label: z.string().optional(),
					})
					.strict(),
			)
			.optional(),
		removeDrawings: z.boolean().optional(),
		omitTradeRatio: z.boolean().optional(),
		protocolId: z.string().trim().min(1).max(64).optional(),
		analysis: z.record(z.string(), z.unknown()).optional(),
	})
	.strict(),
);

const chartPatternAnalysisMcpSchema = z
	.object({
		pattern: z.record(z.string(), z.unknown()).nullable().optional(),
		patterns: z.array(z.record(z.string(), z.unknown())).optional(),
		primaryPattern: z.record(z.string(), z.unknown()).nullable().optional(),
		highestConfidencePattern: z.record(z.string(), z.unknown()).nullable().optional(),
		patternId: z.string().trim().min(1).max(64).optional(),
		patternIndex: z.number().int().min(0).optional(),
		selectionMode: z.enum(['primary', 'highest_confidence']).optional(),
		chartPatternTradeSetup: z.record(z.string(), z.unknown()).nullable().optional(),
	})
	.strict()
	.optional();

/** MCP-facing schema: flat object so agents can pass nested `analysis` without preprocess stripping keys. */
const CalculateChartPatternDrawingsMcpInputSchema = z
	.object({
		title: z.string().trim().min(1).max(256).optional(),
		label: z.string().trim().min(1).max(128).optional(),
		ohlcvDigest: z.string().trim().min(1).max(512).optional(),
		toolResult: z.unknown().optional(),
		rows: z.union([z.array(z.unknown()), z.string()]).optional(),
		patternId: z.string().trim().min(1).max(64).optional(),
		patternIndex: z.number().int().min(0).optional(),
		selectionMode: z.enum(['primary', 'highest_confidence']).optional(),
		usePrimary: z.boolean().optional(),
		showVolumeConfirmation: z.boolean().optional(),
		showVolumeProfile: z.boolean().optional(),
		analysis: chartPatternAnalysisMcpSchema,
		patterns: z.array(z.string().trim().min(1).max(64)).optional(),
		focusWindow: z.union([z.literal('last'), z.number().int().min(0)]).optional(),
		minConfidence: z.number().min(0).max(1).optional(),
		swingLookback: z.number().int().min(2).max(20).optional(),
		smoothHeadShoulders: z.boolean().optional(),
		smoothWindow: z.union([z.literal(3), z.literal(5)]).optional(),
		retestTolerancePct: z.number().min(0.01).max(0.5).optional(),
		retestAtrPeriod: z.number().int().min(2).max(50).optional(),
		retestAtrMultiplier: z.number().min(0.1).max(5).optional(),
		entryMode: z.enum(['retest', 'immediate']).optional(),
		insideEntry: z.enum(['bounce', 'none']).optional(),
		breakToleranceMode: z.enum(['price', 'atr']).optional(),
		breakTolerancePct: z.number().min(0).max(300).optional(),
		breakStopMode: z.enum(['price', 'atr']).optional(),
		breakStopPct: z.number().min(0).max(300).optional(),
		limitProximityMode: z.enum(['price', 'atr']).optional(),
		limitProximityPct: z.number().min(0).max(300).optional(),
		triangleWindowBars: z.number().int().min(12).max(2000).optional(),
		flatRangeFraction: z.number().gt(0).lte(0.5).optional(),
		handleMaxBars: z.number().int().min(4).max(500).optional(),
		approachFractionNear: z.number().gt(0).lt(1).optional(),
		approachFractionFar: z.number().gt(0).lte(1).optional(),
		mergeLive: z.boolean().optional(),
	})
	.merge(tradeDeskUniversalInputSchema)
	.strict()
	.superRefine((data, ctx) => {
		const check = (
			mode: 'price' | 'atr' | undefined,
			pct: number | undefined,
			pctName: string,
			modeName: string,
		) => {
			if (pct == null) {
				return;
			}
			const resolved = mode ?? 'price';
			const max = resolved === 'atr' ? 300 : 5;
			if (pct > max) {
				ctx.addIssue({
					code: 'custom',
					message: `${pctName} must be between 0 and ${max} when ${modeName} is ${resolved}.`,
				});
			}
		};
		check(data.breakToleranceMode, data.breakTolerancePct, 'breakTolerancePct', 'breakToleranceMode');
		check(data.breakStopMode, data.breakStopPct, 'breakStopPct', 'breakStopMode');
		check(data.limitProximityMode, data.limitProximityPct, 'limitProximityPct', 'limitProximityMode');
		const near = data.approachFractionNear ?? 0.1;
		const far = data.approachFractionFar ?? 0.2;
		if (!(near < far)) {
			ctx.addIssue({
				code: 'custom',
				message: 'approachFractionNear must be below approachFractionFar.',
			});
		}
	});

const ApplyChartPatternDrawingsMcpInputSchema = z.preprocess(
	(raw: unknown) => {
		if (typeof raw !== 'object' || raw == null) {
			return raw;
		}
		const input = {...(raw as Record<string, unknown>)};
		if (input.analysis != null) {
			input.analysis = stripChartPatternAnalysisForMcpApply(input.analysis);
		}
		return input;
	},
	z
	.object({
		title: z.string().trim().min(1).max(256).optional(),
		label: z.string().trim().min(1).max(128).optional(),
		ohlcvDigest: z.string().trim().min(1).max(512).optional(),
		toolResult: z.unknown().optional(),
		rows: z.union([z.array(z.unknown()), z.string()]).optional(),
		prepareReplay: z.union([ChartPrepareReplaySchema, z.string()]).optional(),
		live: z.union([ChartLiveBindingSchema, z.string()]).optional(),
		patternId: z.string().trim().min(1).max(64).optional(),
		patternIndex: z.number().int().min(0).optional(),
		patternNumber: z.number().int().min(1).max(64).optional(),
		selectionMode: z.enum(['primary', 'highest_confidence']).optional(),
		usePrimary: z.boolean().optional(),
		showVolumeConfirmation: z.boolean().optional(),
		showVolumeProfile: z.boolean().optional(),
		pattern: z.record(z.string(), z.unknown()).optional(),
		drawings: z
			.object({
				patternOverlay: z.record(z.string(), z.unknown()),
			})
			.strict()
			.optional(),
		analysis: chartPatternAnalysisMcpSchema,
		removeDrawings: z.boolean().optional(),
		omitTradeRatio: z.boolean().optional(),
		protocolId: z.string().trim().min(1).max(64).optional(),
	})
	.merge(tradeDeskUniversalInputSchema)
	.strict(),
);

const PrepareChartFromRowsMcpInputSchema = z
	.object({
		rows: z.union([z.array(z.unknown()), z.string()]).optional(),
		toolResult: z.unknown().optional(),
		/** Object from a plugin `finalizeOhlcvFetch` call. Hand-copied `rows` are still rejected. */
		fetchResult: z.unknown().optional(),
		/** Required — names the bound OHLCV series (same title as meta.sessionBind / chart). */
		title: z.string().trim().min(1).max(256),
		ohlcvDigest: z.string().trim().min(1).max(512).optional(),
		label: z.string().trim().min(1).max(128).optional(),
		height: z.number().int().min(120).max(800).optional(),
		overlays: PrepareChartOverlaysSchema.optional(),
		prepareReplay: ChartPrepareReplaySchema.optional(),
		options: z
			.object({
				maxPoints: z.number().int().min(2).max(5_000).optional(),
				bucketSec: z.number().int().min(60).max(86_400 * 7).optional(),
				skipDefaultOverlays: z.boolean().optional(),
				colorVolumeFromCandles: z.boolean().optional(),
			})
			.strict()
			.optional(),
	})
	.strict();

const ANALYSIS_ONLY_PREFIX =
	'Analysis only — JSON output, no chart. Follow-ups: `{ title, ohlcvDigest }` from meta.sessionBind (same session). ' +
	'mergeLive:false for historical windows. Quote meta.* and analysis fields only. ' +
	'Never deliver interpretive analysis in prose without calling this tool (or list_chart_analysis_options first). ';

export function registerChartTools(server: McpServer): void {
	/* @mcp-codemod-error Could not verify `inputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. | Could not verify `outputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. */
	server.registerTool(
		camelToSnake('prepareChartFromRows'),
		{
			description:
				'Plotting only — builds continuum/chart/v1 from an OHLCV fetch. ' +
				'Raw MCP clients (SSH :8446 / Claude Desktop): do not render this envelope or poll live — tell the operator to use node AI Agent. ' +
				'Hosted mpc-auth (node AI Agent chat and Telegram Mini App): call this as usual; the host renders / Open chart. ' +
				'First call: pass the MCP fetch JSON as toolResult, or the plugin finalizeOhlcvFetch object as fetchResult. Do not pass hand-copied rows. Follow-ups in the same session: `{ title, ohlcvDigest }` from meta.sessionBind — do not re-paste candle JSON. ' +
				'Optional overlays / prepareReplay for indicators (or use apply_chart_drawings when a chart already exists). ' +
				'Title must include interval + lookback (e.g. `ETH-PERP 1H — last 7d`) and binds the in-memory OHLCV session. ' +
				'REQUIRED: title plus (toolResult | ohlcvDigest | rows). Never {}.',
			inputSchema: PrepareChartFromRowsMcpInputSchema,
			outputSchema: PrepareChartFromRowsOutputSchema,
		},
		async (input) => chartToolResult(prepareChartFromRows(input as Parameters<typeof prepareChartFromRows>[0])),
	);

	/* @mcp-codemod-error Could not verify `inputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. | Could not verify `outputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. */
	server.registerTool(
		camelToSnake('prepareChart'),
		{
			description:
				'Advanced chart builder: multi-series candlestick/line/area/histogram plus overlays (sma, ema, bollinger, ' +
				'fibonacci, rsi, macd, stochasticrsi, obv, ad, adosc). For a single OHLCV feed after any fetch tool, prefer ' +
				'`prepare_chart_from_rows` with `rows` or `toolResult`. ' +
				'Raw MCP clients: do not render or live-poll. Hosted mpc-auth / Telegram: call as usual (host renders). ' +
				'Shorthand: `bars`, `result`, `candles`, or `toolResult` from a prior fetch. Never `{}`.',
			inputSchema: PrepareChartInputSchema,
			outputSchema: PrepareChartOutputSchema,
		},
		async (input: unknown) => sdkResultToCallToolResult(prepareChart(input)),
	);

	/* @mcp-codemod-error Could not verify `inputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. */
	server.registerTool(
		'list_chart_analysis_options',
		{
			description:
				'Static catalog of chart analysis types (does not inspect the bound session). Pass dataKind when known: ' +
				'"ohlcv" for candle/OHLC fetches, "time_series" for line-only metrics (TVL, fees). ' +
				'Omit dataKind only when the session kind is unknown. ' +
				'Present this catalog to the operator — do not invent your own analysis menu in prose. ' +
				'After fetch, quote meta.ohlcvSummary from the fetch tool to confirm data is loaded. ' +
				'Call analyze_* only for analysis requests — do NOT call prepare_chart_from_rows for analysis-only. Does not render charts.',
			inputSchema: z
				.object({
					dataKind: z.enum(['ohlcv', 'time_series']).optional(),
				})
				.strict(),
			outputSchema: z.object({
				analyses: z.array(z.record(z.string(), z.unknown())),
				exampleUserPhrases: z.array(z.string()),
			}),
		},
		async (input) =>
			sdkResultToCallToolResult({ok: true, data: listChartAnalysisOptions(input ?? {})}),
	);

	/* @mcp-codemod-error Could not verify `inputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. | Could not verify `outputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. */
	server.registerTool(
		'analyze_trend_structure',
		{
			description:
				ANALYSIS_ONLY_PREFIX +
				'Structured trend analysis from OHLCV: bias, swing high/low, phases, ranked trendLineMenu (touchCount, score, confidence 0–1, barSpan). ' +
				'Draw on chart with apply_trend_line_drawings and trendLineNumber from the menu.',
			inputSchema: AnalyzeTrendStructureInputSchema,
			outputSchema: AnalyzeTrendStructureOutputSchema,
		},
		async (input: unknown) => analysisToolResult(await analyzeTrendStructure(input)),
	);

	/* @mcp-codemod-error Could not verify `inputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. | Could not verify `outputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. */
	server.registerTool(
		'analyze_elliott_waves',
		{
			description:
				ANALYSIS_ONLY_PREFIX +
				'Fibonacci-driven Elliott Wave count on loaded OHLCV: waveMenu (I–V labels), interpretation, confidence, ' +
				'clear/unclear elliottWaveTradeSetup with target/invalidation, and dataGuidance when bar count is insufficient. ' +
				'Label chart with apply_elliott_wave_drawings and waveMenuNumber.',
			inputSchema: AnalyzeElliottWavesInputSchema,
			outputSchema: AnalyzeElliottWavesOutputSchema,
		},
		async (input: unknown) => analysisToolResult(await analyzeElliottWavesTool(input)),
	);

	/* @mcp-codemod-error Could not verify `inputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. | Could not verify `outputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. */
	server.registerTool(
		'analyze_key_levels',
		{
			description:
				ANALYSIS_ONLY_PREFIX +
				'Nearest support/resistance vs last close: levelMenu, keyLevelsTradeSetup (bounce/rejection, next-level targets only). ' +
				'Draw with apply_key_level_drawings and levelNumber (horizontal line only — no Fib). ' +
				'For a Fib retrace on the strongest-bracket range, use analyze_key_level_fibonacci.',
			inputSchema: AnalyzeKeyLevelsInputSchema,
			outputSchema: AnalyzeKeyLevelsOutputSchema,
		},
		async (input: unknown) => analysisToolResult(await analyzeKeyLevels(input)),
	);

	/* @mcp-codemod-error Could not verify `inputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. | Could not verify `outputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. */
	server.registerTool(
		'analyze_key_level_fibonacci',
		{
			description:
				ANALYSIS_ONLY_PREFIX +
				'Strongest key-level Fib bracket (strongest level below × strongest above last close) and retracement trade setup. ' +
				'Invalid when either leg has fewer touches than keyLevelFibonacci.minTouches. ' +
				'Draw with apply_key_fib_drawings and fibPairNumber from fibPairs. ' +
				'Set removeFibPair true to clear a Fib range overlay via apply_key_fib_drawings.',
			inputSchema: AnalyzeKeyLevelFibonacciInputSchema,
			outputSchema: AnalyzeKeyLevelFibonacciOutputSchema,
		},
		async (input: unknown) => analysisToolResult(await analyzeKeyLevelFibonacci(input)),
	);

	/* @mcp-codemod-error Could not verify `inputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. | Could not verify `outputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. */
	server.registerTool(
		'analyze_momentum',
		{
			description: ANALYSIS_ONLY_PREFIX + 'RSI/MACD momentum analysis from OHLCV closes.',
			inputSchema: AnalyzeMomentumInputSchema,
			outputSchema: AnalyzeMomentumOutputSchema,
		},
		async (input: unknown) => analysisToolResult(await analyzeMomentum(input)),
	);

	/* @mcp-codemod-error Could not verify `inputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. | Could not verify `outputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. */
	server.registerTool(
		'analyze_liquidity_depth',
		{
			description:
				ANALYSIS_ONLY_PREFIX +
				'Averaged spot order-book liquidity (Binance v1): polls depth, builds a short-window average, ' +
				'returns levelMenu summary table (bid/ask walls). Not a Trade Idea. ' +
				'Optional left-axis profile: apply_liquidity_depth_drawings with profileBins from structuredContent.',
			inputSchema: AnalyzeLiquidityDepthInputSchema,
			outputSchema: AnalyzeLiquidityDepthOutputSchema,
		},
		async (input: unknown) => analysisToolResult(await analyzeLiquidityDepth(input)),
	);

	/* @mcp-codemod-error Could not verify `inputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. | Could not verify `outputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. */
	server.registerTool(
		'apply_liquidity_depth_drawings',
		{
			description:
				'Attach averaged spot depth profile to the left of the price axis on continuum/chart/v1 ' +
				'(AI chat + Telegram Mini App). Pass profileBins from analyze_liquidity_depth or let the tool re-sample.',
			inputSchema: ApplyLiquidityDepthDrawingsInputSchema,
			outputSchema: ApplyLiquidityDepthDrawingsOutputSchema,
		},
		async (input: unknown) => chartToolResult(await applyLiquidityDepthDrawings(input)),
	);

	/* @mcp-codemod-error Could not verify `inputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. | Could not verify `outputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. */
	server.registerTool(
		'analyze_divergence',
		{
			description:
				ANALYSIS_ONLY_PREFIX +
				'Regular/hidden RSI and Stochastic RSI divergences from OHLCV; primary long/short with confidence. ' +
				'To draw on the chart, call apply_divergence_drawings (adds Stoch RSI pane).',
			inputSchema: AnalyzeDivergenceInputSchema,
			outputSchema: AnalyzeDivergenceOutputSchema,
		},
		async (input: unknown) => analysisToolResult(await analyzeDivergence(input)),
	);

	/* @mcp-codemod-error Could not verify `inputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. | Could not verify `outputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. */
	server.registerTool(
		'analyze_range_volatility',
		{
			description:
				ANALYSIS_ONLY_PREFIX + 'Range, ATR-style volatility, and compression/expansion from OHLCV.',
			inputSchema: AnalyzeRangeVolatilityInputSchema,
			outputSchema: AnalyzeRangeVolatilityOutputSchema,
		},
		async (input: unknown) => analysisToolResult(await analyzeRangeVolatility(input)),
	);

	/* @mcp-codemod-error Could not verify `inputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. | Could not verify `outputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. */
	server.registerTool(
		'analyze_bollinger_bands',
		{
			description:
				ANALYSIS_ONLY_PREFIX +
				'Bollinger bands and band-to-band fade trade setup from OHLCV or time-series values.',
			inputSchema: AnalyzeBollingerBandsInputSchema,
			outputSchema: AnalyzeBollingerBandsOutputSchema,
		},
		async (input: unknown) => analysisToolResult(await analyzeBollingerBands(input)),
	);

	/* @mcp-codemod-error Could not verify `inputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. | Could not verify `outputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. */
	server.registerTool(
		'analyze_donchian_breakout',
		{
			description:
				ANALYSIS_ONLY_PREFIX +
				'Donchian channel breakout analysis (default period 20) with retest or immediate trade setup from OHLCV.',
			inputSchema: AnalyzeDonchianBreakoutInputSchema,
			outputSchema: AnalyzeDonchianBreakoutOutputSchema,
		},
		async (input: unknown) => analysisToolResult(await analyzeDonchianBreakout(input)),
	);

	/* @mcp-codemod-error Could not verify `inputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. | Could not verify `outputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. */
	server.registerTool(
		'analyze_supertrend',
		{
			description:
				ANALYSIS_ONLY_PREFIX +
				'Supertrend ATR trail analysis (default period 10, multiplier 3) with flip or retest trade setup from OHLCV.',
			inputSchema: AnalyzeSupertrendInputSchema,
			outputSchema: AnalyzeSupertrendOutputSchema,
		},
		async (input: unknown) => analysisToolResult(await analyzeSupertrend(input)),
	);

	/* @mcp-codemod-error Could not verify `inputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. | Could not verify `outputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. */
	server.registerTool(
		'analyze_ichimoku',
		{
			description:
				ANALYSIS_ONLY_PREFIX +
				'Ichimoku cloud analysis (default 9/26/52/26) with Tenkan/Kijun cross or cloud retest trade setup from OHLCV.',
			inputSchema: AnalyzeIchimokuInputSchema,
			outputSchema: AnalyzeIchimokuOutputSchema,
		},
		async (input: unknown) => analysisToolResult(await analyzeIchimoku(input)),
	);

	/* @mcp-codemod-error Could not verify `inputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. | Could not verify `outputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. */
	server.registerTool(
		'analyze_z_score',
		{
			description:
				ANALYSIS_ONLY_PREFIX +
				'Z-score mean-reversion analysis (default period 20, entry |Z|≥2, exit Z=0.5) with ATR stop from OHLCV.',
			inputSchema: AnalyzeZScoreInputSchema,
			outputSchema: AnalyzeZScoreOutputSchema,
		},
		async (input: unknown) => analysisToolResult(await analyzeZScore(input)),
	);

	/* @mcp-codemod-error Could not verify `inputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. | Could not verify `outputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. */
	server.registerTool(
		'analyze_moving_averages',
		{
			description:
				ANALYSIS_ONLY_PREFIX +
				'Fast/slow moving average crossover and proximity+retest trade setup from OHLCV (default SMA 50/200).',
			inputSchema: AnalyzeMovingAveragesInputSchema,
			outputSchema: AnalyzeMovingAveragesOutputSchema,
		},
		async (input: unknown) => analysisToolResult(await analyzeMovingAverages(input)),
	);

	/* @mcp-codemod-error Could not verify `inputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. | Could not verify `outputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. */
	server.registerTool(
		'analyze_macd_crossover',
		{
			description:
				ANALYSIS_ONLY_PREFIX +
				'MACD 12/26/9 pullback crossover: long when MACD crosses above signal below zero after pullbackBars under zero; short on the mirror above zero.',
			inputSchema: AnalyzeMacdCrossoverInputSchema,
			outputSchema: AnalyzeMacdCrossoverOutputSchema,
		},
		async (input: unknown) => analysisToolResult(await analyzeMacdCrossover(input)),
	);

	/* @mcp-codemod-error Could not verify `inputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. | Could not verify `outputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. */
	server.registerTool(
		'analyze_candlestick_patterns',
		{
			description:
				ANALYSIS_ONLY_PREFIX +
				'Recognize TA-Lib-style candlestick patterns (doji, hammer, engulfing, etc.) from OHLCV.',
			inputSchema: AnalyzeCandlestickPatternsInputSchema,
			outputSchema: AnalyzeCandlestickPatternsOutputSchema,
		},
		async (input: unknown) => analysisToolResult(await analyzeCandlestickPatterns(input)),
	);

	/* @mcp-codemod-error Could not verify `inputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. | Could not verify `outputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. */
	server.registerTool(
		'analyze_chart_patterns',
		{
			description:
				ANALYSIS_ONLY_PREFIX +
				'Detect classic multi-bar chart patterns (H&S, doubles, triangles, cup & handle, etc.) from OHLCV. ' +
				'Present analysis.patternMenu as a numbered list with UTC windows and key levels from tool JSON only. ' +
				'When the operator replies with a menu number or asks to draw/overlay/add a pattern, your next tool call MUST be apply_chart_pattern_drawings with patternNumber — never prose claiming the chart updated.',
			inputSchema: AnalyzeChartPatternsInputSchema,
			outputSchema: AnalyzeChartPatternsOutputSchema,
		},
		async (input: unknown) => analysisToolResult(await analyzeChartPatterns(input)),
	);

	/* @mcp-codemod-error Could not verify `inputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. */
	server.registerTool(
		'list_chart_customization_options',
		{
			description:
				'List chart **plotting** customization options: indicators (type, pane, params, brief summary), ' +
				'drawing overlays (key levels, pivot points, Fibonacci, trend lines), and remove actions. ' +
				'For analysis without a chart, use list_chart_analysis_options instead.',
			inputSchema: z.object({}).strict(),
			outputSchema: z.object({
				indicators: z.array(z.record(z.string(), z.unknown())),
				drawings: z.array(z.record(z.string(), z.unknown())),
				removeActions: z.array(z.string()),
				currentDefaults: z.record(z.string(), z.number()),
				exampleUserPhrases: z.array(z.string()),
			}),
		},
		async () => sdkResultToCallToolResult({ok: true, data: listChartCustomizationOptions()}),
	);

	/* @mcp-codemod-error Could not verify `inputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. | Could not verify `outputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. */
	server.registerTool(
		'calculate_key_levels',
		{
			description:
				'Compute swing-based support/resistance levels from OHLCV `toolResult` or `rows`. ' +
				'Apply with apply_chart_drawings horizontalLevels.',
			inputSchema: CalculateKeyLevelsInputSchema,
			outputSchema: CalculateKeyLevelsOutputSchema,
		},
		async (input) => sdkResultToCallToolResult(calculateKeyLevels(input)),
	);

	/* @mcp-codemod-error Could not verify `inputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. | Could not verify `outputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. */
	server.registerTool(
		'calculate_pivot_points',
		{
			description:
				'Classic floor pivot points (PP, R1, S1, …) from last bar OHLC in `toolResult` or `rows`. ' +
				'Apply with apply_chart_drawings pivotLevels.',
			inputSchema: CalculatePivotPointsInputSchema,
			outputSchema: CalculatePivotPointsOutputSchema,
		},
		async (input) => sdkResultToCallToolResult(calculatePivotPoints(input)),
	);

	/* @mcp-codemod-error Could not verify `inputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. | Could not verify `outputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. */
	server.registerTool(
		'calculate_fibonacci_range',
		{
			description:
				'Detect swing high/low range for Fibonacci retracements from OHLCV. ' +
				'Apply with apply_chart_drawings fibonacci (highlightLevels default [0.618]).',
			inputSchema: CalculateFibonacciRangeInputSchema,
			outputSchema: CalculateFibonacciRangeOutputSchema,
		},
		async (input) => sdkResultToCallToolResult(calculateFibonacciRange(input)),
	);

	/* @mcp-codemod-error Could not verify `inputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. | Could not verify `outputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. */
	server.registerTool(
		'calculate_trend_lines',
		{
			description:
				'Detect diagonal support/resistance trend lines from swing pivot pairs in OHLCV `toolResult` or `rows`. ' +
				'Apply with apply_chart_drawings trendLines.',
			inputSchema: CalculateTrendLinesInputSchema,
			outputSchema: CalculateTrendLinesOutputSchema,
		},
		async (input) => sdkResultToCallToolResult(calculateTrendLines(input)),
	);

	/* @mcp-codemod-error Could not verify `inputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. | Could not verify `outputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. */
	server.registerTool(
		'calculate_chart_pattern_drawings',
		{
			description:
				'Compute canonical drawingSpec + patternOverlay for a classic pattern from OHLCV. ' +
				'Supports selectionMode (primary | highest_confidence), patternId aliases, patternIndex, or nested analysis.patternId. ' +
				'Follow-ups: `{ title, ohlcvDigest }` from meta.sessionBind. ' +
				'Apply with apply_chart_pattern_drawings (patternOverlay only — no separate trendLines/horizontalLevels).',
			inputSchema: CalculateChartPatternDrawingsMcpInputSchema,
			outputSchema: CalculateChartPatternDrawingsOutputSchema,
		},
		async (input) => sdkResultToCallToolResult(await calculateChartPatternDrawings(input)),
	);

	/* @mcp-codemod-error Could not verify `inputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. | Could not verify `outputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. */
	server.registerTool(
		'apply_chart_pattern_drawings',
		{
			description:
				'Overlay a classic chart pattern on an existing chart. Pass `prepareReplay` + `live` from prior prepare_chart_from_rows (injected in agent chat when bound), ' +
				'`patternNumber` (1-based menu # from analyze_chart_patterns), `patternId`, `selectionMode`, nested `analysis`, or `drawings` from calculate_chart_pattern_drawings, and `{ title, ohlcvDigest }` from meta.sessionBind. ' +
				'Do not call prepare_chart_from_rows again. Do not claim the pattern is drawn until this tool succeeds.',
			inputSchema: ApplyChartPatternDrawingsMcpInputSchema,
			outputSchema: PrepareChartOutputSchema,
		},
		async (input) => chartToolResult(await applyChartPatternDrawings(input)),
	);

	/* @mcp-codemod-error Could not verify `inputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. | Could not verify `outputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. */
	server.registerTool(
		'calculate_divergence_drawings',
		{
			description:
				'Build divergenceOverlay geometry from analyze_divergence primary (optional secondaries). ' +
				'Apply with apply_divergence_drawings.',
			inputSchema: z
				.object({
					analysis: z.unknown().optional(),
					primary: z.unknown().optional(),
					divergences: z.array(z.unknown()).optional(),
					includeSecondaries: z.boolean().optional(),
				})
				.strict(),
			outputSchema: CalculateDivergenceDrawingsOutputSchema,
		},
		async (input) => sdkResultToCallToolResult(calculateDivergenceDrawings(input)),
	);

	/* @mcp-codemod-error Could not verify `inputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. | Could not verify `outputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. */
	server.registerTool(
		'apply_divergence_drawings',
		{
			description:
				'Overlay RSI/Stochastic RSI divergence lines on an existing chart (price + oscillator panes). ' +
				'Always ensures a Stochastic RSI pane is present. Pass `prepareReplay` + `live` from prior prepare_chart_from_rows, ' +
				'`analysis` from analyze_divergence (or drawings from calculate_divergence_drawings), and `{ title, ohlcvDigest }`. ' +
				'Do not call prepare_chart_from_rows again.',
			inputSchema: ApplyDivergenceDrawingsInputSchema,
			outputSchema: PrepareChartOutputSchema,
		},
		async (input: unknown) => chartToolResult(await applyDivergenceDrawings(input)),
	);

	/* @mcp-codemod-error Could not verify `inputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. | Could not verify `outputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. */
	server.registerTool(
		'apply_trend_line_drawings',
		{
			description:
				'Overlay one ranked trend line on an existing chart. Pass `prepareReplay` + `live` from prior prepare_chart_from_rows, ' +
				'`trendLineNumber` (1-based menu # from analyze_trend_structure trendLineMenu), and bound `analysis` with drawableTrendLines. ' +
				'Set removeTrendLine true to remove one line; removeAllTrendLines true to clear all trend overlays. ' +
				'Do not call prepare_chart_from_rows again.',
			inputSchema: ApplyTrendLineDrawingsInputSchema,
			outputSchema: PrepareChartOutputSchema,
		},
		async (input: unknown) => chartToolResult(await applyTrendLineDrawings(input)),
	);

	/* @mcp-codemod-error Could not verify `inputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. | Could not verify `outputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. */
	server.registerTool(
		'calculate_elliott_wave_drawings',
		{
			description:
				'Build elliottWavesOverlay from analyze_elliott_waves drawableWaves (optional waveMenuNumber, default 1).',
			inputSchema: ApplyElliottWaveDrawingsInputSchema,
			outputSchema: CalculateElliottWaveDrawingsOutputSchema,
		},
		async (input: unknown) => sdkResultToCallToolResult(calculateElliottWaveDrawings(input)),
	);

	/* @mcp-codemod-error Could not verify `inputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. | Could not verify `outputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. */
	server.registerTool(
		'apply_elliott_wave_drawings',
		{
			description:
				'Overlay Elliott wave labels and projection levels on an existing chart. Pass `prepareReplay` + `live` from prior prepare_chart_from_rows, ' +
				'`waveMenuNumber` (1-based from analyze_elliott_waves waveMenu), and bound `analysis` with drawableWaves. ' +
				'Set removeElliottWaves true to clear Elliott overlays. Do not call prepare_chart_from_rows again.',
			inputSchema: ApplyElliottWaveDrawingsInputSchema,
			outputSchema: PrepareChartOutputSchema,
		},
		async (input: unknown) => chartToolResult(await applyElliottWaveDrawings(input)),
	);

	/* @mcp-codemod-error Could not verify `inputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. | Could not verify `outputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. */
	server.registerTool(
		'apply_key_level_drawings',
		{
			description:
				'Overlay nearest key level horizontal line(s) on an existing chart (analyze_key_levels only). ' +
				'Pass levelNumber from levelMenu. Pass `prepareReplay` + `live` from prior prepare_chart_from_rows and bound `analysis`. ' +
				'Set removeLevel or removeAllLevels to clear level horizontals. For Fib ranges use apply_key_fib_drawings.',
			inputSchema: ApplyKeyLevelDrawingsInputSchema,
			outputSchema: PrepareChartOutputSchema,
		},
		async (input: unknown) => chartToolResult(await applyKeyLevelDrawings(input)),
	);

	/* @mcp-codemod-error Could not verify `inputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. | Could not verify `outputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. */
	server.registerTool(
		'apply_key_fib_drawings',
		{
			description:
				'Overlay Fibonacci range retracement lines on an existing chart (analyze_key_level_fibonacci only). ' +
				'Pass fibPairNumber from fibPairs — required; never auto-applies primaryFibPair. ' +
				'Draws Fib 0 / 0.618 / 1 only (no nearest Level # horizontals). ' +
				'Pass `prepareReplay` + `live` from prior prepare_chart_from_rows and bound `analysis` with fibPairs. ' +
				'Set removeFibPair or removeAllFibPairs to clear Fib overlays.',
			inputSchema: ApplyKeyFibDrawingsInputSchema,
			outputSchema: PrepareChartOutputSchema,
		},
		async (input: unknown) => chartToolResult(await applyKeyFibDrawings(input)),
	);

	/* @mcp-codemod-error Could not verify `inputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. | Could not verify `outputSchema` is a schema object. Raw shapes are deprecated in v2 — pass a Standard Schema object (e.g. z.object({ … })); no change is needed if it already is one. */
	server.registerTool(
		camelToSnake('applyChartDrawings'),
		{
			description:
				'Add drawing overlays to an existing chart. Pass `prepareReplay` + `live` from prior prepare_chart_from_rows, ' +
				'calculate_* fields, and `{ title, ohlcvDigest }` from meta.sessionBind. Do not call prepare_chart_from_rows again.',
			inputSchema: ApplyChartDrawingsInputSchema,
			outputSchema: PrepareChartOutputSchema,
		},
		async (input) => chartToolResult(applyChartDrawings(input)),
	);
}
