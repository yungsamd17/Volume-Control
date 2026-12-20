const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..', 'extension');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));

test('manifest is V3 with service worker and action', () => {
    assert.strictEqual(manifest.manifest_version, 3);
    assert.strictEqual(manifest.background.service_worker, 'background.js');
    assert.ok(manifest.action.default_popup);
    assert.strictEqual(manifest.browser_action, undefined);
});

test('manifest declares needed permissions', () => {
    for (const permission of ['activeTab', 'storage', 'tabCapture', 'offscreen']) {
        assert.ok(manifest.permissions.includes(permission), permission);
    }
});

test('all files referenced by the manifest exist', () => {
    const referenced = [
        manifest.background.service_worker,
        manifest.action.default_popup,
        manifest.options_ui.page,
        ...Object.values(manifest.icons)
    ];
    for (const file of referenced) {
        assert.ok(fs.existsSync(path.join(root, file)), file);
    }
});

test('no remote code or styles are loaded', () => {
    for (const file of ['popup.html', 'options/options.html', 'offscreen.html']) {
        const html = fs.readFileSync(path.join(root, file), 'utf8');
        assert.ok(!/src="https?:|href="https?:[^"]*\.css/.test(html), file);
    }
});

test('no MV2 APIs remain in extension code', () => {
    for (const file of ['background.js', 'offscreen.js', 'script.js', 'shared.js']) {
        const code = fs.readFileSync(path.join(root, file), 'utf8');
        assert.ok(!code.includes('browserAction'), file);
        assert.ok(!code.includes('tabCapture.capture'), file);
    }
});
