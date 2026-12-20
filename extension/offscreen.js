// Offscreen document: owns one AudioContext per captured tab.

const tabs = new Map();

// Map slider percent to gain. The old squared curve made 200% into 4x
// gain and clipped hard, so use a gentler curve plus a limiter below.
function volumeToGain(volume) {
    return Math.pow(volume / 100, 1.5);
}

async function startCapture(tabId, streamId, volume) {
    stopCapture(tabId);
    const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
            mandatory: {
                chromeMediaSource: 'tab',
                chromeMediaSourceId: streamId
            }
        },
        video: false
    });
    const audioContext = new AudioContext();
    const source = audioContext.createMediaStreamSource(stream);
    const gainFilter = audioContext.createGain();
    gainFilter.gain.value = volumeToGain(volume);
    const limiter = audioContext.createDynamicsCompressor();
    limiter.threshold.value = -3;
    limiter.knee.value = 0;
    limiter.ratio.value = 20;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.25;
    source.connect(gainFilter);
    gainFilter.connect(limiter);
    limiter.connect(audioContext.destination);
    tabs.set(tabId, { audioContext, stream, gainFilter });
}

function stopCapture(tabId) {
    const entry = tabs.get(tabId);
    if (!entry) return;
    entry.stream.getTracks().forEach((track) => track.stop());
    entry.audioContext.close().catch(() => {});
    tabs.delete(tabId);
}

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.target !== 'offscreen') return;
    if (request.type === 'start') {
        startCapture(request.tabId, request.streamId, request.volume)
            .then(() => sendResponse({ ok: true }))
            .catch((error) => sendResponse({ ok: false, error: String(error) }));
        return true;
    }
    if (request.type === 'set-gain') {
        const entry = tabs.get(request.tabId);
        if (!entry) {
            sendResponse({ ok: false });
            return;
        }
        entry.gainFilter.gain.value = volumeToGain(request.volume);
        sendResponse({ ok: true });
        return;
    }
    if (request.type === 'stop') {
        stopCapture(request.tabId);
        sendResponse({ ok: true });
    }
});
