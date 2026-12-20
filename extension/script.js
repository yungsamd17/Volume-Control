document.addEventListener('DOMContentLoaded', async function() {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const rangeInput = document.querySelector('.volume-range');
    const valueDiv = document.querySelector('.value');

    let domain = null;
    try {
        domain = new URL(tab.url).hostname || null;
    } catch {
        domain = null;
    }

    function updateVolume(value) {
        valueDiv.textContent = value + '%';
        chrome.runtime.sendMessage({ type: 'set-volume', id: tab.id, volume: value });
        chrome.action.setBadgeText({ text: value === 100 ? '' : String(value), tabId: tab.id });
        if (domain) {
            chrome.storage.sync.set({ [domain]: value });
        }
    }

    rangeInput.addEventListener('input', function() {
        updateVolume(parseInt(this.value, 10));
    });

    document.getElementById('resetBtn').addEventListener('click', function() {
        rangeInput.value = 100;
        updateVolume(100);
        window.close();
    });

    let volume = 100;
    if (domain) {
        const items = await chrome.storage.sync.get(domain);
        if (typeof items[domain] === 'number') {
            volume = items[domain];
        }
    }
    rangeInput.value = volume;
    valueDiv.textContent = volume + '%';
    if (volume !== 100) {
        updateVolume(volume);
    }
});
