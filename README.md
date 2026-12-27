# Vocably

A dependency-free Chrome extension that shows a word's definition beside the selected text. It uses Manifest V3, the key-free [Free Dictionary API](https://dictionaryapi.dev/), and a bounded local cache.

## Install for personal use (free)

1. Open `chrome://extensions` in Chrome.
2. Turn on **Developer mode**.
3. Click **Load unpacked**.
4. Select this project folder (the folder containing `manifest.json`).
5. Open or refresh a normal HTTP/HTTPS webpage.

No build step, account, API key, backend, or package installation is required.

## Use

- Double-click a word, or highlight it with the mouse, to look it up.
- Click the Vocably icon in Chrome's extension menu to enable or disable word lookup. The setting applies immediately to all open tabs.
- Select text with **Shift + arrow keys** to look it up with the keyboard.
- Use **Show more** for additional definitions.
- Click **Source** to open the dictionary source.
- Click outside the card or press **Escape** to close it.

Version 1 supports single English words containing letters, apostrophes, or hyphens. New lookups require internet access; cached definitions also work offline.

Chrome does not allow content scripts on protected pages such as `chrome://` pages and the Chrome Web Store. Refresh already-open pages after installing or reloading the extension.

## Development

Run the checks with Node.js 22 or later:

```sh
npm run check
npm test
```

There are no runtime or development package dependencies. After changing files, click **Reload** for Vocably on `chrome://extensions`, then refresh the test webpage.

### Files

- `manifest.json`: extension registration and minimum permissions
- `content.js`: selection detection, popup lifecycle, and safe rendering
- `styles.js`: isolated Shadow DOM styles with a teal and paper-yellow light theme
- `popup/`: toolbar settings interface and enable/disable control
- `fonts/`: locally bundled Inter variable font and its SIL Open Font License
- `background.js`: API client, response normalization, errors, and local cache
- `tests/`: dictionary, cache, and toolbar settings unit tests

The background worker caches up to 200 definitions in `chrome.storage.local`. API responses are normalized before caching, and remote text is rendered using `textContent`, not `innerHTML`.

## Privacy

Only the selected word is sent to `api.dictionaryapi.dev`. The extension does not collect page URLs, surrounding page text, browsing history, analytics, or personal information. Definitions remain in Chrome's extension-local storage until the extension data is cleared or the extension is removed.

## Cost and publishing

Personal use through **Load unpacked** and dictionary lookups are free. Publishing to the Chrome Web Store separately requires Google's one-time developer registration fee.

The Free Dictionary API is donation-supported and has no availability guarantee. The extension handles missing words, network failures, rate limiting, and timeouts with a readable error and a web-search fallback.
# vocably
