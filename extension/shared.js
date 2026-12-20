// Shared helpers used by the service worker, offscreen document, popup,
// and the Node test suite.
(function (global) {
    // Map slider percent to gain. A gentler curve than the old squared
    // one, so 200% is about 2.8x gain instead of 4x.
    function volumeToGain(volume) {
        return Math.pow(volume / 100, 1.5);
    }

    function domainFromUrl(url) {
        try {
            const parsed = new URL(url);
            if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
            return parsed.hostname || null;
        } catch {
            return null;
        }
    }

    const api = { volumeToGain, domainFromUrl };
    global.VolumeControlShared = api;
    if (typeof module !== 'undefined' && module.exports) {
        module.exports = api;
    }
})(typeof self !== 'undefined' ? self : globalThis);
