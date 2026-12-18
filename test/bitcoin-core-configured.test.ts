import assert from 'node:assert/strict';
import {test} from 'node:test';
import {bitcoinCoreConfigured} from '../dist/core/mpc/bitcoin-security-default.js';

test('a local Bitcoin Core or a saved address turns the transfer check on', () => {
	const blank = {localInstalled: false, localRunning: false, activeSource: 'none', externalUrl: ''};
	assert.equal(bitcoinCoreConfigured(blank), false);
	assert.equal(bitcoinCoreConfigured({...blank, localInstalled: true}), true);
	assert.equal(bitcoinCoreConfigured({...blank, activeSource: 'external', externalUrl: 'http://core:8332'}), true);
	assert.equal(bitcoinCoreConfigured({...blank, activeSource: 'config'}), true);
});
