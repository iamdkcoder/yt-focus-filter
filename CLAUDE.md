# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A Manifest V3 Chrome extension (no build step, no dependencies, no package.json, no linter or test suite) that hides YouTube tiles that aren't about tech or learning. Plain JavaScript files are loaded directly by Chrome.

## Running and testing

- Load: `chrome://extensions` → Developer mode → **Load unpacked** → select this folder. After editing, click the extension's reload icon, then refresh the YouTube tab and the options tab (open tabs keep running the old scripts).
- No automated tests. Check content-script changes on youtube.com (home, `/results`, `/watch`). The `debug` setting (on by default) logs every local-rule hit and AI verdict to the page console, prefixed `[YouTube Focus Filter]`.
- Options page: the browser is the real test, but a failed `$('id')` lookup or a `const` used before its declaration stops the whole script silently (the lists and chart just stay empty). After editing `options.js`, run `node --check options.js` and confirm every `$('…')` id exists in `options.html`.
- `node scripts/make-icons.mjs` regenerates `icons/` (a dependency-free rasterizer; edit the constants at its top).
- `scripts/compare-*.mjs` are standalone experiments, not part of the extension: `OPENAI_API_KEY=... node scripts/compare-batch.mjs [titles.txt]` and `node scripts/compare-responses.mjs [labeled.tsv]` (TSV rows: `show|hide|skip<TAB>title`). The key comes from the environment only.

## Cross-file contracts

- One global, `YTFF`, in `shared.js`, loaded by the content script, the service worker (`importScripts`), the options page and the Node scripts. It holds `DEFAULTS` for every setting, `getSettings()` (stored settings spread over defaults), the whole-word matcher, usage-stat helpers, and `DOCS` (paths of the setup guides). A new setting needs a default, a control in `options.html`/`options.js`, and use in `content.js`.
- `chrome.storage.local` keys: `settings`, `apiKey`, `ytApiKey`, `stats`, `hiddenVideos`, `cacheEpoch`, `v:<videoId>` (AI probability), `d:<videoId>` (description, tags, category). Saving settings bumps `cacheEpoch`; content scripts listen for it and reset.
- Content script → service worker messages: `classify` (batched OpenAI Decisions calls, `v:` cache) and `descriptions` (YouTube Data API, ≤50 ids per call, `d:` cache). Each pauses for 60 s after a key or HTTP error.
- `content.js` sets `data-ytff="pending|show|hide"` on tiles and `content.css` does the hiding. All YouTube DOM selectors are the constant arrays at the top of `content.js`.

### Decision order (per video, `localRule()` in `content.js`)

manually hidden → blocked channel → allowed channel → study word present (skip the rules below, the AI decides) → hide word → blocked category → channel name pattern → otherwise the AI. Hide words and study words match the title, plus description and tags when `useDescription` is on (the default; like `debug`, it no longer has a UI control, so the stored value is kept) (tags and most descriptions need the YouTube key). Study words never reach the AI; they are a local exemption. The README's "How a video is decided" and "What needs what" are the user-facing copies: keep them in sync.

## Options page (`options.html`, `options.js`, `options.css`)

- The six list settings (`TAG_FIELDS`) are `<div id="…">` containers turned into pill editors by `createTagEditor()`. Read and write them through `editors[id].get()/set()`, never `.value`. A change dispatches a bubbling `input` event to mark the page unsaved; the editor's own search box stops its events so typing doesn't.
- One Save path: the Save button, Ctrl/Cmd+S, and Enter inside a key field all end up in the `#save` click handler. The label shows the OS shortcut.
- Each key has an on/off switch (`settings.aiEnabled`, `settings.youtubeEnabled`), disabled until that key is saved. `content.js` honours them: AI off skips the OpenAI step and the `v:` cache (the tile stays visible, via `failed`); YouTube off skips `descriptions` lookups and ignores `descCache`.
- Badges (`data-needs="ai|yt"`) turn amber when that key is missing or switched off. Only mark a feature when it really calls that API. Info icons and the `?` key help are CSS-only popovers (`.pop-wrap`); their text goes in as static HTML.
- The usage tile draws an SVG column chart from `stats.days`; the price per 1M tokens is `settings.inputPricePerMillion` and has no UI field. Build tooltip and label text with `textContent`, never `innerHTML`.
- `docs/*.html` are the setup guides. They ship inside the extension and reuse the theme tokens by linking `../options.css`. They contain no scripts, and their reference videos are plain links: YouTube refuses to play an embed inside an extension page (error 153), so do not switch them back to an iframe. Keep the steps in the README in step with them.

## Things that are easy to get wrong

- **Fail open**: missing key, API error, or unclassifiable video → the tile is shown (`failed` set); the failure is not cached. So the OpenAI key is optional: local rules still work without it.
- **`epoch`** in `content.js` is bumped by `resetAll()`. Discard async results from an older epoch: check `myEpoch !== epoch || dead` after every `await`.
- **Extension-context invalidation**: after a reload, orphaned content scripts throw on any `chrome.*` call. Wrap new calls like existing code (`isInvalidated(err)` → `shutdown()`).
- **Untrusted text**: video titles and channels go into the OpenAI `input` as data, never into `instructions`.
- **Keys and privacy**: keys live only in `chrome.storage.local`; never log them or put them in a URL (the YouTube key goes in the `x-goog-api-key` header). Only title and channel go to OpenAI.
- Phrase matching uses `YTFF.containsPhrase` (Unicode-aware whole word), not `\b` or `includes`. Lower-case inputs first (`norm()`).
- Stats count input tokens only; daily buckets older than `STATS_KEEP_DAYS` are pruned.
