const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// Load offscreen.js with mocked chrome, AudioContext, and getUserMedia,
// then drive it through its runtime message listener like the service
// worker would.
function loadOffscreen() {
    const listeners = [];
    const tracks = [{ stop() { this.stopped = true; } }];
    const contexts = [];
    class FakeAudioContext {
        constructor() {
            this.destination = {};
            this.closed = false;
            contexts.push(this);
        }
        createMediaStreamSource() { return { connect() {} }; }
        createGain() { return { gain: { value: 1 }, connect() {} }; }
        createDynamicsCompressor() {
            return { threshold: {}, knee: {}, ratio: {}, attack: {}, release: {}, connect() {} };
        }
        close() { this.closed = true; return Promise.resolve(); }
    }
    const sandbox = {
        console,
        AudioContext: FakeAudioContext,
        navigator: {
            mediaDevices: {
                getUserMedia: async () => ({ getTracks: () => tracks })
            }
        },
        chrome: {
            runtime: { onMessage: { addListener: (fn) => listeners.push(fn) } }
        }
    };
    sandbox.self = sandbox;
    vm.createContext(sandbox);
    for (const file of ['shared.js', 'offscreen.js']) {
        vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'extension', file), 'utf8'), sandbox);
    }
    const send = (message) => new Promise((resolve) => {
        for (const listener of listeners) listener(message, {}, resolve);
    });
    return { send, tracks, contexts };
}

test('start captures, set-gain adjusts, stop cleans up', async () => {
    const { send, tracks, contexts } = loadOffscreen();
    const miss = await send({ target: 'offscreen', type: 'set-gain', tabId: 1, volume: 150 });
    assert.strictEqual(miss.ok, false);

    const started = await send({ target: 'offscreen', type: 'start', tabId: 1, streamId: 'x', volume: 200 });
    assert.strictEqual(started.ok, true);
    assert.strictEqual(contexts.length, 1);

    const adjusted = await send({ target: 'offscreen', type: 'set-gain', tabId: 1, volume: 0 });
    assert.strictEqual(adjusted.ok, true);

    const stopped = await send({ target: 'offscreen', type: 'stop', tabId: 1 });
    assert.strictEqual(stopped.ok, true);
    assert.strictEqual(tracks[0].stopped, true);
    assert.strictEqual(contexts[0].closed, true);
});
