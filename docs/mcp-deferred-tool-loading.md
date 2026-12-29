# MCP deferred tool loading (design)

> **Superseded for wire visibility (2026-07-28 cutover):** `tools/list` is now a **static** full catalog; mpc-auth filters what the LLM sees and expands via catalog search + mid-turn `search_continuum_tools`. Affinity/overseer (Track C) and spawn sub-turns (Track D) are documented in [`mcp-v2-cutover.md`](./mcp-v2-cutover.md).
>
> Keep this file for group catalog history and the Anthropic Tool Search analogy. Do **not** implement session-varying `tools/list` or `list_changed` for Continuum main `/mcp`.

Design for optional deferred tool loading on **continuum-mcp-server** (`continuum-node-sdk` MCP entrypoint). Historical specification; cutover behavior is in `mcp-v2-cutover.md`.

**Related references**

- [Anthropic — Advanced tool use](https://www.anthropic.com/engineering/advanced-tool-use) (Tool Search / `defer_loading` — conceptual analogue)
- [MCP TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk) (dynamic tools, `tools/list_changed`)
- Current server: `src/mcp/register.ts`, DeFi: `src/mcp/defi/`

---

## 1. Executive summary

The Continuum MCP server exposes a large, mostly static `tools/list` (on the order of **~96** explicitly registered tools in `src/mcp/**/*.ts`, plus **one registration per DeFi catalog tool** from `@continuumdao/ctm-mpc-defi`). DeFi already uses a **load gate** at execution time (`load_defi_protocol` → `DefiProtocolContext.assertToolCallable`), but **tool schemas still appear in `tools/list`** for every client session.

**Deferred loading (trial mode)** adds an opt-in path where:

1. Only a **pinned core** plus **discovery tools** appear in `tools/list` initially.
2. The model **searches** a compact in-memory catalog and **activates** tool bundles.
3. Activated tools become visible via MCP **`notifications/tools/list_changed`** (capability already advertised).
4. **Legacy mode** (default) keeps today’s behavior unchanged.

Configuration is a single flag (`MCP_DEFER_LOADING` / `deferLoading`), default **off**.

---

## 2. Current architecture

### 2.1 Server bootstrap

| Component | Role |
|-----------|------|
| `src/mcp/server/index.ts` | Reads env config, starts HTTP transport |
| `src/mcp/server/http-transport.ts` | Streamable HTTP; **creates a new `McpServer` per `initialize` session** |
| `src/mcp/register.ts` | `createContinuumMcpServer`, `registerContinuumTools`, `listChanged: true` |
| `src/mcp/server/config-from-env.ts` | `NodeSdkConfig` from `MPC_AUTH_*`, signer paths |

### 2.2 Tool registration order

`registerContinuumTools` registers, in order:

1. Node — `src/mcp/node.ts` (8 tools)
2. Node config — `src/mcp/node-config.ts` (peers/relay, MQTT TLS, restart gate)
3. Group — `src/mcp/group.ts` (4)
4. Management signer — `src/mcp/management-signer.ts` (8)
5. Keygen — `src/mcp/keygen.ts` (9)
6. Keygen messaging — `src/mcp/keygen-messaging.ts` (8)
7. Registries — address book, tokens, chains (3 each)
8. MPC — `src/mcp/mpc.ts` (25)
9. Agent — MCP servers, env vars, cron, webhooks, skills (28 total across modules)
10. DeFi (when `defiContext` present):
   - Discovery — `src/mcp/defi/discovery.ts` (6)
   - All protocol tools — `src/mcp/defi/register-protocol-tools.ts` (loop over `getMcpToolDefinitions()`)

### 2.3 DeFi load gate (execution only)

```text
Session initialize
  → tools/list includes ALL DeFi tool definitions
  → tools/call on ctm_* without load
       → handler runs assertToolCallable
       → error: "Call load_defi_protocol first"
  → load_defi_protocol
       → DefiProtocolContext.markLoaded
       → sendToolListChanged (notification only; tools were already listed)
```

`unload_defi_protocol` clears session context but **does not remove tools from `tools/list`** (documented as “soft unload” in `discovery.ts`).

### 2.4 Session isolation

Each Streamable HTTP session calls `createContinuumMcpServer(config)` on initialize (`http-transport.ts`). `DefiProtocolContext` is **per session** — deferred activation state can reuse the same scope without cross-client leakage.

### 2.5 Current vs desired (diagram)

```mermaid
flowchart LR
  subgraph legacy [Legacy - today]
    L1[initialize] --> L2[tools/list: all tools]
    L2 --> L3[LLM sees full catalog]
    L3 --> L4[tools/call]
    L4 --> L5{DeFi loaded?}
    L5 -->|no| L6[handler error]
    L5 -->|yes| L7[execute]
  end
```

```mermaid
flowchart LR
  subgraph deferred [Deferred - proposed]
    D1[initialize] --> D2[tools/list: core + discovery]
    D2 --> D3[LLM sees small set]
    D3 --> D4[search_continuum_tools]
    D4 --> D5[activate_tool_group]
    D5 --> D6[list_changed + expanded list]
    D6 --> D7[tools/call]
  end
```

---

## 3. Legacy vs deferred modes

| Aspect | Legacy (default) | Deferred (trial) |
|--------|------------------|------------------|
| Flag | `MCP_DEFER_LOADING` unset / `false` | `MCP_DEFER_LOADING=1` or `true` |
| `tools/list` at init | All registered tools | Core + discovery + env-pinned bundles only |
| DeFi without load | Callable in list; **fails at handler** | **Not listed**; call should fail as unknown/disabled |
| DeFi load | `load_defi_protocol` sets context | Same + **activates visibility** for `defi:<protocolId>` |
| Unload | Context cleared; tools still listed | Context cleared; tools **hidden** from list again |
| Discovery | DeFi-only (`list_defi_protocols`, …) | General + DeFi aliases |

**Principle:** Legacy mode must remain **bit-for-bit equivalent** in observable behavior for existing hosts (same tool names, same handler errors for unloaded DeFi).

---

## 4. Three-layer architecture

```mermaid
flowchart TB
  subgraph catalog [Catalog layer - always in memory]
    Meta[Tool metadata index]
    Handlers[Handler references]
  end
  subgraph visibility [Visibility layer - defer mode]
    Active[Active bundles per session]
    Publish[Published to McpServer]
  end
  subgraph discovery [Discovery layer - always on in defer mode]
    LTG[list_tool_groups]
    Search[search_continuum_tools]
    Act[activate_tool_group]
  end
  Meta --> Search
  Search --> Act
  Act --> Active
  Active --> Publish
  Handlers --> Publish
```

### 4.1 Catalog layer (internal)

**Responsibility:** Single source of truth for every tool the server can run.

Each catalog entry should include at minimum:

| Field | Purpose |
|-------|---------|
| `name` | MCP tool name |
| `description` | Full description (may include prerequisites, gas guidance) |
| `inputSchema` / `outputSchema` | Zod / JSON schema for MCP |
| `group` | Bundle id (see §6) |
| `tags` | Optional search tokens (protocol, chain, action verb) |
| `handler` | Existing SDK/MCP callback |
| `deferDefault` | Whether tool starts hidden in defer mode |

**Population:** Refactor existing `register*Tools` functions to register into the catalog first; legacy mode immediately publishes all entries to `McpServer.registerTool` as today. No duplicate business logic.

### 4.2 Visibility layer (defer mode only)

**Responsibility:** Control which catalog entries appear in `tools/list` and accept `tools/call`.

**Alignment with [@modelcontextprotocol/typescript-sdk](https://github.com/modelcontextprotocol/typescript-sdk):**

1. **Preferred:** Use `RegisteredTool` from `registerTool()` — `disable()` for deferred, `enable()` on activation, `remove()` on hard unload. SDK sends `notifications/tools/list_changed` automatically (see [PR #1857](https://github.com/modelcontextprotocol/typescript-sdk/pull/1857)).
2. **Fallback (v1.29 verify during implementation):** Lazy `registerTool` on activate; `remove()` on deactivate if `disable()` is unavailable.
3. **Manual `sendToolListChanged`:** Only for bulk changes the SDK cannot observe (e.g. env-pinned bundle preload at init). Avoid redundant calls after each `enable()` if automatic.

**Per-session state:** `ActiveBundles: Set<groupId>` plus existing `DefiProtocolContext` for protocol-specific metadata (skill preview, advisory tool names).

### 4.3 Discovery layer (MCP tools)

Always visible when `defer_loading=true` (part of `defi_discovery` + `core` pin group).

---

## 5. Discovery tool schemas (informal)

### 5.1 `list_tool_groups`

**Input:** `{}`

**Output:**

```json
{
  "groups": [
    {
      "groupId": "core",
      "description": "Node health, version, connectivity",
      "toolCount": 8,
      "loaded": true,
      "pinned": true
    },
    {
      "groupId": "defi:aave-v4",
      "description": "Aave v4 multisign builders and quotes",
      "toolCount": 42,
      "loaded": false,
      "pinned": false
    }
  ]
}
```

### 5.2 `search_continuum_tools`

**Input:**

```json
{
  "q": "aave deposit multisign",
  "group": "defi",
  "limit": 20
}
```

- `q` (required): search string
- `group` (optional): filter to group id prefix (`defi`, `mpc`, `mpc_read`, …)
- `limit` (optional): default 20, max 50

**Output:**

```json
{
  "hits": [
    {
      "name": "ctm_aave_v4_build_deposit_multisign",
      "shortDescription": "Build Aave v4 deposit multisign request",
      "group": "defi:aave-v4",
      "loaded": false,
      "score": 0.92
    }
  ],
  "suggestion": "Call load_defi_protocol({ protocolId: \"aave-v4\" }) before ctm_* tools — required runtime gate."
}
```

**Search algorithm (trial):** Case-insensitive token overlap on `name`, `description`, `group`, `tags`. Rank by: exact name match > prefix > token coverage. Document upgrade path to BM25 or embeddings if recall is insufficient.

### 5.3 `activate_tool_group`

**Input:**

```json
{
  "groupId": "defi:aave-v4"
}
```

**Output:**

```json
{
  "activated": true,
  "groupId": "defi:aave-v4",
  "toolNames": ["ctm_aave_v4_build_deposit_multisign", "..."],
  "advisoryTools": [
    "get_defi_protocol_supported_chains",
    "get_defi_protocol_supported_tokens",
    "get_defi_protocol_skill"
  ],
  "skillPreview": "...",
  "skillHint": "Call get_defi_protocol_skill for full SKILL.md workflow guidance."
}
```

Idempotent if already active. Triggers tool list visibility update + notification.

### 5.4 `deactivate_tool_group` (optional explicit tool)

Mirrors unload; input `{ "groupId": "defi:aave-v4" }`. If omitted, `unload_defi_protocol` remains the DeFi-facing alias.

### 5.5 Legacy aliases (same handlers)

| Legacy tool | Maps to |
|-------------|---------|
| `list_defi_protocols` | `list_tool_groups` filtered to `groupId` matching `defi:*` |
| `load_defi_protocol` | `activate_tool_group({ groupId: "defi:" + protocolId })` |
| `unload_defi_protocol` | `deactivate_tool_group` / visibility off for `defi:<protocolId>` |

Aliases stay registered in **both** modes for backward compatibility; in legacy mode they only affect `DefiProtocolContext`, not visibility.

---

## 6. Tool group catalog

**Source of truth:** `src/mcp/deferred/tool-group-map.ts` (`TOOL_GROUP_BY_NAME`, `DEFAULT_PINNED_GROUPS`, `PINNED_TOOL_NAMES`).

**Regenerate inventory:** `node scripts/mcp-tool-inventory.mjs [--defer] [--json]` — default scope is **continuum main `/mcp` only** (~142 tools). Pass **`--all`** to include optional `/mcp/cmc-public`, `/mcp/ta`, `/mcp/vpn` registrars.

### 6.0 Operator taxonomy (implemented)

Default **pinned groups** at init: `discovery`, `node_info`, `management_signer`, `defi_discovery`. Only tools in `PINNED_TOOL_NAMES` within those groups (plus all discovery tools) appear in initial `tools/list` when defer is on (~25–35 tools).

| Group ID | Source module(s) | Pinned at init? | Notes |
|----------|------------------|-----------------|-------|
| `discovery` | `deferred/discovery-tools.ts` | **Yes** | `list_tool_groups`, `search_continuum_tools`, `activate_tool_group`, `deactivate_tool_group` |
| `node_info` | `node.ts` | **Yes** (subset) | Pinned: `version`, `get_health`, `get_connectivity_health`, `node_id`; activate for logs, subscriptions, **`get_configured_node_keys`** |
| `node_config` | `node-config.ts` | No | `set_configured_nodes`, MQTT TLS and login get/set, `get_maintenance_restart_gate` (host compose restart; no reboot tool) |
| `management_signer` | `management-signer.ts` | **Yes** (subset) | Pinned: `get_preferred_management_signer`, `get_management_signers`; activate for add/create/set |
| `defi_discovery` | `defi/discovery.ts` | **Yes** | `list_defi_protocols`, `load_defi_protocol`, `unload_defi_protocol`, protocol metadata tools |
| `group` | `group.ts` | No | Group formation loop |
| `keygen` | `keygen.ts` | No | KeyGen lifecycle |
| `keygen_billing` | `mpc.ts` (MPA) | No | Linea MPA / VPN billing multisign builders |
| `keygen_messaging` | `keygen-messaging.ts` | No | KeyGen threads |
| `registry_chains` | `registry/networks.ts` | No | EVM chain registry |
| `registry_address_book` | `registry/address-book.ts` | No | Known addresses |
| `registry_tokens` | `registry/tokens.ts` | No | Saved tokens |
| `mpc_read` | `mpc.ts` (read) | No | List/get sign requests, gas options, status |
| `mpc_agree` | `mpc.ts` | No | Agree, shelve |
| `mpc_execute` | `mpc.ts` | No | Trigger, broadcast, bump/cancel |
| `mpc_compose` | `mpc.ts` | No | Compose, forge, join, transfers |
| `agent_config` | `agent-environment-variables.ts` | No | Env vars incl. **`remove_environment_variable`** |
| `agent_mcp_servers` | `agent-mcp-servers.ts` | No | MCP catalog incl. **`set_mcp_server_flags`** |
| `agent_skills` | `agent-skills.ts` | No | Skills CRUD + `add_skill_from_catalog` |
| `agent_cron` | `agent-cron-jobs.ts` | No | Cron jobs |
| `agent_webhooks` | `agent-webhooks.ts` | No | Webhooks |
| `defi:<protocolId>:{market-data,trading,other}` | `ctm-mpc-defi` | No | Slim packs per protocol; `load_defi_protocol` / alias `defi:<id>` activate **market-data** only |
| `chart:core` | `chart.ts` | **No** (recommended) | Plot/prepare only (`prepare_chart*`, list options); alias `chart` → `chart:core` |
| `chart:analyze` / `chart:drawings` / `chart:trade` | `chart.ts` | No | Analysis / overlay apply / trade-build packs (activate separately) |
| `vpn_admin` / `vpn_egress` | `vpn.ts` | No | **Optional endpoint** `/mcp/vpn` — not on continuum main defer catalog |
| `ta` | `ta/register.ts` | No | **Optional endpoint** `/mcp/ta` |
| `catalog:coinmarketcap-public` | `coinmarketcap-public/register.ts` | No | **Optional** — `/mcp/cmc-public` or hub catalog `coinmarketcap-public`; load via agent MCP servers, **not** continuum `activate_tool_group` |
| `catalog:business-latest` | `business-latest/register.ts` | No | **Optional** — `/mcp/business-latest` or hub catalog `business-latest`; load via agent MCP servers, **not** continuum `activate_tool_group` |
| `catalog:world-affairs` | `world-affairs/register.ts` | No | **Optional** — `/mcp/world-affairs` or hub catalog `world-affairs`; load via agent MCP servers, **not** continuum `activate_tool_group` |
| `catalog:crypto-latest` | `crypto-latest/register.ts` | No | **Optional** — `/mcp/crypto-latest` or hub catalog `crypto-latest`; load via agent MCP servers, **not** continuum `activate_tool_group` |
| `catalog:crypto-security` | `crypto-security/register.ts` | No | **Optional** — `/mcp/crypto-security` or hub catalog `crypto-security`; load via agent MCP servers, **not** continuum `activate_tool_group` |
| `catalog:coin-bureau-newsletters` | `coin-bureau-newsletters/register.ts` | No | **Optional** — `/mcp/coin-bureau-newsletters` or hub catalog `coin-bureau-newsletters`; load via agent MCP servers, **not** continuum `activate_tool_group` |
| `catalog:crypto-banter-newsletters` | `crypto-banter-newsletters/register.ts` | No | **Optional** — `/mcp/crypto-banter-newsletters` or hub catalog `crypto-banter-newsletters`; load via agent MCP servers, **not** continuum `activate_tool_group` |
| `catalog:arkham-intel` | `arkham-intel/register.ts` | No | **Optional** — `/mcp/arkham-intel` or hub catalog `arkham-intel`; load via agent MCP servers, **not** continuum `activate_tool_group` |

**Out of scope (no MCP bundle):** node install/oneshot (see docs page `ContinuumDAO/MPAWallet/AgentProvision`), LLM provider selection, HTTP reboot, pre-signing, c3caller relayer admin, non-EVM chains, KeyGen eject/export, agent orchestration HTTP routes. Peer/relay + MQTT TLS and login are **`node_config`**.

### 6.1 MPC read vs compose vs execute split

Implemented in `tool-group-map.ts` — replaces the earlier coarse `mpc_write` bucket:

- **`mpc_read`:** list/get/query, gas options, wait-for-ready.
- **`mpc_agree`:** agree, shelve.
- **`mpc_execute`:** trigger, broadcast, bump/cancel, tx params.
- **`mpc_compose`:** create compose/forge/join, native/ERC20/CTM transfers.

### 6.2 DeFi groups

- Default packs per protocol: `defi:<protocolId>:market-data` | `:trading` | `:other` (assigned at register via `classifyDefiToolPack`).
- **Hyperliquid** uses finer slices instead of a single `:trading` pack: `:market-data` (10) | `:orders` (4) | `:transfer` (3) | `:staking` (8). Router aliases: `hyperliquid:perps-data`, `:orders`, `:transfer`, `:staking`, and umbrella `hyperliquid:trading` (orders + transfer + staking, not market-data).
- **Uniswap v4** uses `:market-data` (OHLCV) | `:swaps` | `:lp` | `:rewards` (fee collection). Router aliases: `uniswap:ohlcv`, `:swap`, `:lp`, `:rewards`, and umbrella `uniswap:trading` (swaps + lp + rewards, not OHLCV). Pack discovery is via `GROUP_SEARCH_TAGS` + `search_continuum_tools` (not mpc-auth intent rules).
- **Morpho** uses `:market-data` | `:vault` | `:lend` | `:blue` | `:midnight` | `:rewards` (Merkl). Routers: `morpho:vault`, `:lend`, `:blue`, `:midnight`, `:rewards`, umbrella `morpho:trading`. `lend` is Blue USDC supply/withdraw, Midnight lend/offers, and stock-backed market reads. `rewards` is wallet-wide Merkl fetch + claim.
- **Aave v4** uses `:market-data` | `:trading` | `:rewards` (wallet-wide Merkl). Routers: `aave:market-data`, `:lending`, `:rewards`.
- **Euler v2** uses `:market-data` | `:rewards` (wallet-wide Merkl; rEUL omitted). Routers: `euler-v2:market-data`, `:rewards`.
- **Arcus** uses `:market-data` | `:orders` | `:transfer` | `:spot` (+ `:other` for account/API key). Routers: `arcus:perps-data`, `:orders`, `:transfer`, `:spot`, umbrella `arcus:trading`.
- **GMX** uses `:market-data` | `:perps` | `:liquidity` (GM pool) | `:staking`. Routers: `gmx:perps-data`, `:perps`, `:liquidity`, `:staking`, umbrella `gmx:trading`.
- `load_defi_protocol` / activate alias `defi:<protocolId>` enables **market-data** only; trading/other (or Hyperliquid slices) activate separately.
- Catalog metadata comes from `getMcpToolDefinitions()` (`@continuumdao/ctm-mpc-defi/agent`).
- Non-submit tools (`MCP_NON_SUBMIT_TOOL_NAMES` in `catalog-adapter.ts`) stay in packs; descriptions already carry gas/API-key guidance.

---

## 7. MCP SDK alignment (v1 vs v2)

**Current dependency:** `@modelcontextprotocol/sdk` ^1.29.0 (`package.json`).

| Capability | v1 (current) | v2 (future) |
|------------|--------------|-------------|
| `tools.listChanged` | Advertised in `createContinuumMcpServer` | Same |
| `sendToolListChanged()` | Used on init + `load_defi_protocol` | Prefer automatic notifications |
| `RegisteredTool.enable/disable` | **Verify at implementation** | Documented in v2 server guide |
| Lazy `registerTool` | Fallback | Composable with enable/disable |

**Implementation checklist:**

1. Inspect `registerTool` return type in installed v1.29.
2. If `disable`/`enable` exist → use visibility toggles.
3. Else → lazy register + `remove` on deactivate.
4. Plan Phase D upgrade to v2 when stable ([SDK main branch](https://github.com/modelcontextprotocol/typescript-sdk) notes pre-alpha v2 targeting 2026).

**Do not** rely on Anthropic `defer_loading` JSON fields — those apply to Claude Messages API, not MCP wire protocol.

---

## 8. Session-per-transport behavior

```mermaid
sequenceDiagram
  participant Host as MCP host
  participant Transport as http-transport
  participant Srv as McpServer session
  participant LLM as Model

  Host->>Transport: POST initialize
  Transport->>Srv: createContinuumMcpServer
  Srv-->>Host: capabilities incl listChanged
  Host->>Srv: tools/list
  Srv-->>Host: pinned + discovery tools only

  LLM->>Srv: search_continuum_tools
  Srv-->>LLM: compact hits

  LLM->>Srv: activate_tool_group defi:aave-v4
  Srv-->>Host: notifications/tools/list_changed
  Host->>Srv: tools/list refresh
  Host->>LLM: expanded schemas

  LLM->>Srv: tools/call ctm_aave_v4_...
  Srv-->>LLM: result
```

**Implications:**

- Deferred state **resets** on new session (new initialize) — acceptable; hosts should re-activate bundles per conversation if needed.
- No shared global “loaded protocols” across HTTP sessions.
- Pre-loaded protocols via `DefiProtocolContextOptions.loadedProtocols` should also activate visibility in defer mode.

---

## 9. Operator guide

### 9.1 Environment variables

| Variable | Default | Purpose |
|----------|---------|---------|
| `MCP_DEFER_LOADING` | **on** (unset = true) | Enable deferred mode; set `0`/`false` for legacy full list |
| `MCP_HTTP_HOST` | `0.0.0.0` (Docker) | Bind address |
| `MCP_HTTP_PORT` | `8446` | Port |
| `MCP_HTTP_PATH` | `/mcp` | Path |

**Future (optional):**

| Variable | Purpose |
|----------|---------|
| `MCP_DEFER_PIN_GROUPS` | Comma list overriding default pinned groups |
| `MCP_DEFER_PRELOAD_GROUPS` | Activate groups at session init (e.g. `mpc_read`) |

### 9.2 Docker / mpc-config

See `src/mcp/local/README.md`. To trial deferred loading after implementation:

```bash
# Example — not active until code ships
docker run ... -e MCP_DEFER_LOADING=1 continuum-mcp:local
```

Add to compose merge under `continuum-mcp` service `environment` when ready.

### 9.3 Host guidance (system prompt)

When defer mode is on, recommend clients include:

```text
Continuum MCP: tools/list is static — Continuum tools are callable without
activation. Use list_tool_groups or search_continuum_tools to find bundles.
DeFi ctm_* tools require load_defi_protocol first. activate_tool_group is
optional bookkeeping (mpc-auth host LLM filter / search loaded flag).
```

MCP resources (`docs://overview.md`, `docs://mpc.md`, …) remain the long-form onboarding path.

---

## 10. Host compatibility expectations

| Requirement | Notes |
|-------------|-------|
| `tools.listChanged` support | Required for good UX; server already advertises |
| React to `notifications/tools/list_changed` | Host should re-fetch `tools/list` |
| Token savings | **Not guaranteed** — if host caches full catalog or sends all tools every turn, defer mode helps server-side clarity only |

**Trial matrix (manual QA):**

| Host | Expectation |
|------|-------------|
| Cursor | Verify list refresh after activation |
| Claude Desktop | Same |
| Custom MCP client | Must implement list_changed handler |

**Future automated tests:**

- `defer_loading=false` → tool count equals today’s baseline.
- `defer_loading=true` → initial count = pinned + discovery only.
- After `activate_tool_group` → target tools in list and callable.
- After deactivate → tools absent from list; `tools/call` fails.

---

## 11. Anthropic Tool Search mapping (informative)

| Anthropic | Continuum MCP (proposed) |
|-----------|---------------------------|
| `defer_loading: true` on tool defs | Tool omitted from `tools/list` until bundle activated |
| `tool_search_tool_regex` / BM25 | `search_continuum_tools` |
| Search expands defs into model context | `activate_tool_group` + host refreshes list |
| MCP server `default_config.defer_loading` | Per-group defer in catalog (`deferDefault`) |
| Programmatic Tool Calling | Out of scope |
| `input_examples` | Out of scope (use MCP resources + skills today) |

**Caveat:** Anthropic optimizations apply inside Claude’s context window. MCP deferred loading reduces what **hosts expose** to the model, but only if the host honors dynamic lists.

---

## 12. Implementation phases

| Phase | Scope | Default mode |
|-------|-------|--------------|
| **A** | Catalog inventory script; tool→group map; this doc | — |
| **B** | DeFi-only defer + discovery tools; flag wiring | Legacy |
| **C** | `mpc_read`/`mpc_write`, `agent`, `registry`, `keygen` bundles | Legacy |
| **D** | SDK v2 `enable`/`disable` migration | Legacy |

**Phase B acceptance criteria:**

- `MCP_DEFER_LOADING=0` → unchanged tool list and DeFi errors.
- `MCP_DEFER_LOADING=1` → DeFi protocol tools hidden until `load_defi_protocol` / `activate_tool_group`.
- `list_changed` fired on activate/deactivate.

---

## 13. Configuration API (planned code)

Extend `CreateContinuumMcpServerOptions` in `src/mcp/defi/context.ts` (or a dedicated `src/mcp/options.ts`):

```typescript
export type CreateContinuumMcpServerOptions = {
  defiContext?: DefiProtocolContext;
  /** When true, hide deferred bundles from tools/list until activated. Default false. */
  deferLoading?: boolean;
  /** Override pinned group ids for defer mode. */
  pinnedGroups?: string[];
};
```

Wire from `nodeSdkConfigFromEnv()` or a dedicated `mcpOptionsFromEnv()` reading `MCP_DEFER_LOADING`.

---

## 14. Open questions / future work

1. **Unload semantics:** Prefer `disable()` (reversible, keeps handler) vs `remove()` (cleaner list, re-register on load)? Recommendation: `disable` when available; `remove` as fallback.
2. **MPC split granularity:** Single `mpc` bundle vs `mpc_read`/`mpc_write` — defer to Phase C inventory.
3. **Tool `_meta`:** Expose `{ "continuum/group": "defi:aave-v4", "continuum/deferred": true }` for hosts that learn to filter client-side if server-side hide is insufficient.
4. **Search quality:** Add protocol/action synonyms to catalog `tags` (e.g. “supply” → “deposit”).
5. **Cross-session preload:** Should mpc-config define default activated groups for operator profiles?
6. **Agent node catalog:** `list_mcp_servers` / `add_mcp_server_from_catalog` remains separate — not merged with continuum-mcp deferred catalog.

---

## 15. Summary

| Item | Decision |
|------|----------|
| Default behavior | **Deferred on** (`MCP_DEFER_LOADING=0` for legacy) |
| Trial flag | `MCP_DEFER_LOADING` / `deferLoading` |
| Primary win | Hide DeFi + large bundles from `tools/list` |
| Discovery | `list_tool_groups`, `search_continuum_tools`, `activate_tool_group` |
| DeFi compatibility | Keep `load_defi_protocol` / `unload_defi_protocol` |
| MCP SDK pattern | Dynamic visibility + `list_changed`; verify v1.29 `RegisteredTool` |
| Session scope | Per HTTP initialize (existing transport model) |

This design keeps continuum-mcp-server compatible with existing operators while enabling an Anthropic-style **search → activate → use** loop entirely within MCP.
