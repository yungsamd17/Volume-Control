const test = require('node:test');
const assert = require('node:assert');
const { volumeToGain, domainFromUrl } = require('../extension/shared.js');

test('volumeToGain maps slider percent to gain', () => {
    assert.strictEqual(volumeToGain(0), 0);
    assert.strictEqual(volumeToGain(100), 1);
    assert.ok(Math.abs(volumeToGain(200) - 2.828) < 0.001);
    assert.ok(volumeToGain(50) > 0 && volumeToGain(50) < 0.5);
});

test('domainFromUrl extracts hostname', () => {
    assert.strictEqual(domainFromUrl('https://www.youtube.com/watch?v=x'), 'www.youtube.com');
    assert.strictEqual(domainFromUrl('http://example.com:8080/a'), 'example.com');
});

test('domainFromUrl returns null for internal or invalid urls', () => {
    assert.strictEqual(domainFromUrl('chrome://extensions/'), null);
    assert.strictEqual(domainFromUrl('about:blank'), null);
    assert.strictEqual(domainFromUrl('not a url'), null);
    assert.strictEqual(domainFromUrl(undefined), null);
});
