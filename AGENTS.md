# AGENTS.md

Volume Control is a small Manifest V3 Chrome extension that sets per-tab
volume up to 200% and remembers the level per domain. It is a fork of
RedKenrok/Browser-TabVolume, kept small and dependency-free.

## Layout

- `extension/manifest.json`: MV3 manifest. Permissions are `activeTab`,
  `storage`, `tabCapture`, and `offscreen`. Do not add host permissions
  or new permissions without a clear reason.
- `extension/background.js`: service worker. Coordinates tab capture and
  the offscreen document, reapplies remembered per-domain volume after
  navigation, and cleans up when a tab closes. No DOM or AudioContext
  here, service workers do not have them.
- `extension/offscreen.html` / `extension/offscreen.js`: offscreen
  document that owns one AudioContext per captured tab, applies gain,
  and runs a dynamics compressor limiter so boosted volume clips less.
- `extension/popup.html` / `extension/script.js`: the slider popup.
  Writes per-domain volume to `chrome.storage.sync` and sets the badge.
- `extension/shared.js`: helpers shared by the service worker, offscreen
  document, popup, and tests (`volumeToGain`, `domainFromUrl`). Put new
  pure logic here so it stays testable.
- `extension/options/`: static options page.
- `tests/`: Node test suite, no dependencies.

## Rules

- Manifest V3 only. No `browserAction`, no background pages, no
  `tabCapture.capture`, no remotely hosted code, styles, or fonts.
  Bundle everything the extension loads.
- Keep it dependency-free: no build step, no npm packages in the
  extension itself. `package.json` exists only for `npm test`.
- Volume is a slider percent from 0 to 200 in steps of 5. Gain mapping
  lives in `volumeToGain` in `extension/shared.js`; 100% must stay
  exactly 1 and 0% exactly 0.
- Per-domain memory uses `chrome.storage.sync` keyed by hostname.
  Internal pages (`chrome://`, `about:`) have no domain and must be
  handled without throwing.
- Tab capture needs an activeTab grant, so reapplying a remembered
  volume after navigation is best effort and must fail silently.
- Always stop captured tracks and close the AudioContext when volume
  returns to 100% or the tab closes.
- Do not use the user's real name in code, comments, docs, commit
  messages, branch names, or PR text. Write "the user" instead.

## Verify

- Run `npm test` before committing. Tests cover the gain curve, domain
  parsing, manifest shape and referenced files, no remote code, no MV2
  APIs, and the offscreen capture lifecycle with mocked Chrome APIs.
- Actual tab audio cannot be tested in CI. After audio changes, load
  the `extension/` folder unpacked in Chrome or Brave, open a video
  tab, and check 0%, 100%, and 200%, reset, and closing the tab.
- Bump `version` in `extension/manifest.json` and `package.json`
  together for releases, and update the README download notes if the
  install steps change.
