// Service worker: coordinates tab capture and the offscreen audio document.
// AudioContext does not exist in a service worker, so actual audio
// processing lives in offscreen.js.

const OFFSCREEN_URL = 'offscreen.html';
let creatingOffscreen = null;

async function ensureOffscreen() {
    const contexts = await chrome.runtime.getContexts({
        contextTypes: ['OFFSCREEN_DOCUMENT'],
        documentUrls: [chrome.runtime.getURL(OFFSCREEN_URL)]
    });
    if (contexts.length > 0) return;
    if (!creatingOffscreen) {
        creatingOffscreen = chrome.offscreen.createDocument({
            url: OFFSCREEN_URL,
            reasons: ['USER_MEDIA'],
            justification: 'Process captured tab audio to adjust its volume.'
        }).finally(() => { creatingOffscreen = null; });
    }
    await creatingOffscreen;
}

function sendToOffscreen(message) {
    return chrome.runtime.sendMessage({ target: 'offscreen', ...message });
}

async function setVolume(tabId, volume) {
    if (volume === 100) {
        await ensureOffscreen().catch(() => {});
        await sendToOffscreen({ type: 'stop', tabId }).catch(() => {});
        return;
    }
    await ensureOffscreen();
    // Ask the offscreen document first: if this tab is already captured,
    // it only needs the new gain value, no new stream id.
    const existing = await sendToOffscreen({ type: 'set-gain', tabId, volume }).catch(() => null);
    if (existing && existing.ok) return;
    const streamId = await chrome.tabCapture.getMediaStreamId({ targetTabId: tabId });
    await sendToOffscreen({ type: 'start', tabId, streamId, volume });
}

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.target === 'offscreen') return;
    if (request.type === 'set-volume' && typeof request.id === 'number') {
        setVolume(request.id, request.volume)
            .then(() => sendResponse({ ok: true }))
            .catch((error) => sendResponse({ ok: false, error: String(error) }));
        return true;
    }
});

// Clean up captured audio when a tab closes.
chrome.tabs.onRemoved.addListener((tabId) => {
    sendToOffscreen({ type: 'stop', tabId }).catch(() => {});
});

// Reapply a remembered per-domain volume after navigation. Tab capture
// needs an activeTab grant, so this succeeds only while the grant for
// the tab is still valid; failures are ignored silently.
chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
    if (changeInfo.status !== 'complete' || !tab.url) return;
    let domain;
    try {
        domain = new URL(tab.url).hostname;
    } catch {
        return;
    }
    if (!domain) return;
    const items = await chrome.storage.sync.get(domain);
    const volume = items[domain];
    if (typeof volume === 'number' && volume !== 100) {
        setVolume(tabId, volume).catch(() => {});
        chrome.action.setBadgeText({ text: String(volume), tabId }).catch(() => {});
    }
});
