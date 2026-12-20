# Contributing

Thanks for helping with Volume Control. It is a small, dependency-free
Manifest V3 Chrome extension that sets per-tab volume up to 200% and
remembers the level per domain.

## Getting started

1. Fork and clone the repo.
2. Open `chrome://extensions/` (or the equivalent in a Chromium-based
   browser), turn on **Developer mode**, and click **Load unpacked**.
3. Select the `extension/` folder.
4. After changing code, click the reload icon on the extension card and
   reopen the popup.

There is no build step and nothing to install for the extension itself.

## Project layout

- `extension/manifest.json`: MV3 manifest and permissions.
- `extension/background.js`: service worker coordinating tab capture.
- `extension/offscreen.html` / `extension/offscreen.js`: offscreen
  document that processes captured tab audio.
- `extension/popup.html` / `extension/script.js`: the slider popup.
- `extension/shared.js`: helpers shared by the extension and tests.
- `extension/options/`: static options page.
- `tests/`: Node test suite.

## Tests

Run the test suite before opening a pull request:

```sh
npm test
```

Tests cover the gain curve, domain parsing, manifest shape, and the
offscreen capture lifecycle with mocked Chrome APIs. Actual tab audio
still needs a manual check: load the extension unpacked, open a video
tab, and try 0%, 100%, 200%, reset, and closing the tab.

## Guidelines

- Manifest V3 only. No remotely hosted code, styles, or fonts; bundle
  everything the extension loads.
- Keep it dependency-free. New pure logic goes in
  `extension/shared.js` so it stays testable, with a test alongside.
- Do not add permissions without explaining why in the pull request.
- Always stop captured tracks and close the AudioContext when volume
  returns to 100% or the tab closes.

## Commits and pull requests

Use Conventional Commits:

```
type(scope): short imperative summary
```

Types: `feat`, `fix`, `refactor`, `style`, `test`, `docs`, `chore`,
`ci`, `release`. Scopes name the area touched, for example `popup`,
`background`, `offscreen`, `manifest`, `options`, `ci`.

- Branch names follow `<type>/<short-description>`, for example
  `feat/manifest-v3`.
- Keep each pull request to one concern.
- The pull request title follows the commit format, since it becomes
  the squash-merge commit message.
- Describe what changed and why, list the areas touched, and say how
  you tested. Include a screenshot for UI changes.
- CI must pass before merging.

## Releases

Maintainers bump `version` in `extension/manifest.json` and
`package.json` together, then tag `vX.Y.Z`. The release workflow runs
the tests, zips the extension, and publishes the GitHub release.
