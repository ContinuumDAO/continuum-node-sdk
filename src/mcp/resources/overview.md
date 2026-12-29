# Continuum MCP Server Overview

This server helps an MCP client operate a Continuum node through safe, structured tools over the management API.

## MCP convention (prompt vs resource)

- MCP servers do not typically force a universal "system prompt" into every client session.
- The standard pattern is to expose guidance as MCP resources and let the client load them at startup.
- For this server, `overview.md` is the high-level onboarding resource, while other resource files contain step-specific detail.

## What this server is for

- Discover node state and health (`version`, `get_machine_info`, `get_node_id`, `health`, `connectivity_health`, `logs`).
- Path A node config (`node-config.md`): topology (prefer 2-of-3+ with nodes in different regions and VPS providers), tunnel to `:8446`, `set_configured_nodes`, MQTT TLS and login get/set, host compose restart. User attach + optional Provider stay with the operator. To **provision** a new VPS node, first `search_continuum_docs` / `get_continuum_doc` path `ContinuumDAO/MPAWallet/AgentProvision`.
- Manage EdDSA management keys and signer selection (`list_management_keys`, `create_eddsa_management_keypair`, `add_eddsa_management_key`, `set_preferred_management_key`, `get_preferred_management_key`).
- Coordinate group lifecycle (`list_available_node_ids`, `list_valid_group_node_sets`, `create_group_request`, `accept_group_request`).
- Coordinate MPC key generation (`create_key_gen_request`, `accept_key_gen_request`, `list_key_gen_requests`, `fetch_key_gen_result`, `get_preferred_key_gen`, `post_preferred_key_gen`, and related tools in `keygen.md`).
- KeyGen channel messaging (`send_key_gen_message`, `list_key_gen_messages`, `get_key_gen_message_by_id`, `get_key_gen_message_thread`, `mark_key_gen_message_read`, `multi_mark_key_gen_messages_read`, `delete_key_gen_message`, `multi_delete_key_gen_messages`) — see `keygen.md`.
- Manage the address book registry (`get_address_book_registry`, `add_to_address_book_registry`, `remove_from_address_book_registry`).
- Manage the token registry (`get_token_registry`, `add_to_token_registry`, `remove_from_token_registry`). Display ERC721 `tokenURI` / stored `symbolURL` with `resolve_token_image` (group `media:display`; host-native `agent_show_image` for search URLs).
- Manage the chain registry (`get_chain_registry`, `add_to_chain_registry`, `remove_from_chain_registry`).
- Manage agent MCP servers on the node (`list_mcp_servers`, `add_mcp_server_from_catalog`, `get_mcp_server`, `add_mcp_server`, `remove_mcp_server`) — see `agent-mcp-servers.md`.
- Manage agent LLM config from mpc-config defaults — activate deferred group **`agent_llm_config`** (skills, cron, host YAML; not env vars) — see `agent-llm-config.md`, `agent-skills.md`, `agent-cron-jobs.md`.
- Manage user_folder workspace files (`list_user_folder`, `get_user_folder_file`, `write_user_folder_file`) — see `user-folder.md`.
- Encrypted MongoDB backup/restore and management key files (`list_database_backups`, `backup_database`, `restore_database`, bootstrap/added key tools) — activate deferred group **`node_database`**; see `node-database.md`.
- **`prepare_chart`** — build `continuum/chart/v1` payloads for agent chat charts (multi-series OHLCV, lines, overlays) — see `chart.md`.
- Optional **Technical indicators** MCP (catalog id `technical-indicators`, not loaded by default): add from catalog and enable **Initial load** when needed — `list_technical_indicators`, `calculate_technical_indicator`.
- Optional **VPN** MCP (catalog id `vpn`, not loaded by default): admin WireGuard and peer egress tools — add from catalog and enable **Initial load** when needed. MPA VPN billing multisign tools remain on this server (`mpc.md`).
- Provide signed management route tools that handle signing internally (never expose manual signing/plan steps to clients).

## Common node-operator loop

1. Ensure management signing is available.
   - Use `list_management_keys`.
   - If needed: generate and add a key via `create_eddsa_management_keypair` + `add_eddsa_management_key`.
   - Optionally pin default signer via `set_preferred_management_key`.
   - If EdDSA is not configured yet, configure bootstrap management key material via node setup/browser flow.

2. Form a group with other nodes (unanimous agreement required).
   - Discover candidates with `list_available_node_ids` or `list_valid_group_node_sets`.
   - Submit with `create_group_request`.
   - Other members confirm with `accept_group_request` (originator is auto-agreed).

3. Generate one or more MPC keys in that group (unanimous agreement required).
   - Start with `create_key_gen_request`.
   - Other members confirm with `accept_key_gen_request` (originator is auto-agreed).
   - For the preferred KeyGen’s EVM executor address: `get_preferred_key_gen` then `fetch_key_gen_result` (see `keygen.md`).

4. Use generated MPC key(s) for transaction signing workflows.
   - Members propose sign requests.
   - At least `gate` members must agree/sign for MPC SIGNATURE generation (with API threshold = gate - 1). This gate applies to sign requests only; group creation and keygen creation require all requested members to agree.

5. Repeat for additional groups, keys, and signing operations.

## Tool discovery (external MCP clients)

- **Wire catalog:** `tools/list` is static — Continuum tools (node config, chart, MPC, registry, etc.) are callable immediately.
- **Search:** `list_tool_groups` and `search_continuum_tools` find tools by keyword; `loaded` is bookkeeping only, not a call gate. Skip `activate_tool_group`.
- **DeFi (required):** call `load_defi_protocol({ protocolId })` before any `ctm_<protocol>_` tool — they error until loaded. Browse with `list_defi_protocols`. Do not use `activate_tool_group` to load a venue.
- **Charts / live ticks (this Path A / raw MCP session only):** do **not** render `continuum/chart/v1`, draw overlays in a browser or TradingView, or poll the `live` binding. Tell the operator to use **AI Agent** on the attached node (or Telegram **Open chart** if they already use the bot). Hosted mpc-auth turns — node AI Agent chat **and** Telegram Mini App — still call `prepare_chart*` / `apply_*`; the host renders. Text summaries of `analyze_*` JSON are fine here.
- **Images:** `resolve_token_image` and host `agent_show_image` return `continuum/image/v1`. Raw MCP clients should not render; hosted AI Agent / Telegram **View image** (paid ngrok) do.
- **On-node agent only:** mpc-auth uses `activate_tool_group` to expand its LLM filter. That does not change `tools/list`.

## Client orchestration guidance

- Keep user interaction simple: fetch options first, then ask for concrete selection, then execute.
- Prefer explicit tool inputs for business data (e.g., concrete node IDs), not signer index.
- For signed tools, rely on preferred signer (or automatic local-key fallback) rather than requesting signer selection each time.
- Use one route tool per signed action. Do not call `build_signed_request_plan` or `sign_management_message` (not available on this server).
- Treat tool output as source of truth; avoid guessing route payload shape.
- Load detailed docs by topic:
  - keygen (including EVM executor address): `keygen.md`
  - signing: `sign.md`
  - groups: `group.md`
  - management signer: `management-signer.md`
  - address book: `registry/address-book.md`
  - tokens: `registry/tokens.md`
  - chains: `registry/networks.md`
  - MPC operations: `mpc.md`
  - Path A node config (peers, relay, MQTT, restart, attach): `node-config.md`
