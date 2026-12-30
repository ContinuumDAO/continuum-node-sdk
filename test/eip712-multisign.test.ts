import assert from 'node:assert/strict';
import {describe, it} from 'node:test';
import {
	eip712MultisignFollowUp,
	HYPERLIQUID_STATIC_EIP712_MULTISIGN_TOOLS,
	shouldStripCustomGasForMultisignBuild,
} from '../dist/mcp/defi/eip712-multisign.js';
import {EIP712_SIGN_REQUEST_KIND} from '../dist/core/mpc/eip712-sign-request.js';

describe('shouldStripCustomGasForMultisignBuild', () => {
	it('strips gas for Uniswap limit order build', () => {
		assert.equal(
			shouldStripCustomGasForMultisignBuild('ctm_uniswap_v4_build_limit_order_multisign', {}),
			true,
		);
	});

	it('strips gas for Hyperliquid update leverage and bridge withdraw', () => {
		for (const tool of HYPERLIQUID_STATIC_EIP712_MULTISIGN_TOOLS) {
			assert.equal(shouldStripCustomGasForMultisignBuild(tool, {}), true);
		}
	});

	it('strips gas for Hyperliquid limit only when TP/SL or trailing is set', () => {
		const tool = 'ctm_hyperliquid_build_limit_order_multisign';
		assert.equal(shouldStripCustomGasForMultisignBuild(tool, {}), false);
		assert.equal(
			shouldStripCustomGasForMultisignBuild(tool, {takeProfitTriggerPxHuman: '100000'}),
			true,
		);
		assert.equal(
			shouldStripCustomGasForMultisignBuild(tool, {stopLossTriggerPxHuman: '90000'}),
			true,
		);
		assert.equal(
			shouldStripCustomGasForMultisignBuild(tool, {trailingOffsetHuman: '2'}),
			true,
		);
	});

	it('strips gas for Core spot HYPE to HyperEVM and keeps gas for the reverse', () => {
		assert.equal(
			shouldStripCustomGasForMultisignBuild(
				'ctm_hyperliquid_build_core_to_evm_hype_multisign',
				{},
			),
			true,
		);
		assert.equal(
			shouldStripCustomGasForMultisignBuild(
				'ctm_hyperliquid_build_evm_to_core_hype_multisign',
				{},
			),
			false,
		);
	});

	it('includes trailing stop in static EIP-712 tools', () => {
		assert.equal(
			HYPERLIQUID_STATIC_EIP712_MULTISIGN_TOOLS.has(
				'ctm_hyperliquid_build_trailing_stop_multisign',
			),
			true,
		);
		assert.equal(
			shouldStripCustomGasForMultisignBuild('ctm_hyperliquid_build_trailing_stop_multisign', {}),
			true,
		);
	});

	it('strips gas for Rysk EIP-712 confirms and keeps it on approves', () => {
		assert.equal(shouldStripCustomGasForMultisignBuild('ctm_rysk_build_confirm_multisign', {}), true);
		assert.equal(shouldStripCustomGasForMultisignBuild('ctm_rysk_build_maker_transfer_multisign', {}), true);
		assert.equal(shouldStripCustomGasForMultisignBuild('ctm_rysk_build_quote_multisign', {}), true);
		assert.equal(
			shouldStripCustomGasForMultisignBuild('ctm_rysk_build_approve_collateral_multisign', {}),
			false,
		);
		assert.equal(shouldStripCustomGasForMultisignBuild('ctm_rysk_build_approve_margin_multisign', {}), false);
	});

	it('does not strip gas for GMX increase with TP/SL', () => {
		assert.equal(
			shouldStripCustomGasForMultisignBuild('ctm_gmx_build_increase_multisign', {
				takeProfitPriceUsdHuman: '3100',
				stopLossPriceUsdHuman: '2850',
			}),
			false,
		);
	});
});

describe('eip712MultisignFollowUp', () => {
	it('returns Hyperliquid exchange follow-up for update leverage', () => {
		const followUp = eip712MultisignFollowUp(
			'ctm_hyperliquid_build_update_leverage_multisign',
			{},
		);
		assert.match(followUp ?? '', /Hyperliquid \/exchange/);
		assert.match(followUp ?? '', /no gas/i);
	});

	it('returns bracket follow-up when limit order body is EIP-712', () => {
		const followUp = eip712MultisignFollowUp('ctm_hyperliquid_build_limit_order_multisign', {
			extraJSON: {
				signRequestKind: EIP712_SIGN_REQUEST_KIND,
				eip712: [{primaryType: 'Agent', delivery: {kind: 'hyperliquid_exchange'}}],
			},
		});
		assert.match(followUp ?? '', /normalTpsl/);
	});

	it('tells Derive orders to POST with the session key', () => {
		const followUp = eip712MultisignFollowUp('ctm_derive_build_place_order_multisign', {});
		assert.match(followUp ?? '', /login session key/);
	});

	it('tells Derive withdraw and transfer to POST with a fresh owner login', () => {
		for (const tool of [
			'ctm_derive_build_withdraw_multisign',
			'ctm_derive_build_transfer_spot_multisign',
			'ctm_derive_build_transfer_positions_multisign',
			'ctm_derive_build_set_session_key_multisign',
		]) {
			const followUp = eip712MultisignFollowUp(tool, {});
			assert.match(followUp ?? '', /fresh owner login/);
			assert.match(followUp ?? '', /ctm_derive_build_owner_login_multisign/);
		}
	});
});
