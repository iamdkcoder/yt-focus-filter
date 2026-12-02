<p align="center" style="text-align: center;">
  <img src="icons/icon-128.png" alt="YouTube Focus Filter icon" width="96" height="96">
</p>

<h1 align="center" style="text-align: center;">YouTube Focus Filter</h1>

<p align="center" style="text-align: center;"><b>Your YouTube feed, with only the videos worth your time.<br>Free to start. A few cents if you want it spotless from day one.</b></p>

YouTube Focus Filter hides the videos that pull you away from learning, such as music, movies, comedy and gaming, and keeps the tech, software engineering and tutorials you came for. It works on the home feed, search results and the watch-page sidebar.

**Free from the start.** There is no account, no subscription and nothing to set up. Built-in rules already hide the usual distractions. When one slips through, click **Hide…** on it: tick the box to hide that channel for good, or add the words you don't want, and similar videos stay away. Do that for a few videos as you scroll and, within a few days, your feed stops showing what you don't want.

**Want it clean from day one? Turn on the AI.** It is optional. Add your own OpenAI key and the filter judges each video's title and channel the moment it appears, so there is nothing to teach it. That costs a fraction of a cent per video: about **$0.02 per 1,000 videos**, and $5 of credit covers roughly 200,000.

| Before | After |
|:---:|:---:|
| ![YouTube home feed with no filter](docs/images/feed-before.jpg) | ![The same feed with Focus Filter on](docs/images/feed-after.jpg) |
| Every kind of video | Only what you asked for |

| | Free | With AI (optional) |
|---|---|---|
| Cost | $0 | About $0.02 per 1,000 videos |
| Setup | None. Install and go | Add an OpenAI key (about 5 minutes) |
| How it filters | Built-in rules, plus everything you hide | The same rules, plus an AI judging each video's title and channel |
| How soon your feed is clean | Within a few days, as you hide videos | From day one |

## Install

1. Open `chrome://extensions` and turn on **Developer mode**.
2. Click **Load unpacked** and select this folder.
3. Open YouTube. The built-in rules start working straight away.
4. Optional, for the AI: click the extension icon to open settings, paste your **OpenAI API key** next to **OpenAI**, and press **Enter** (or **Ctrl+S**) to save. [How to get a key](#get-your-keys).

Both keys are optional. Without an OpenAI key only your own rules (hide words, channels and so on) hide videos, and everything else is shown. A YouTube Data API key adds descriptions, tags and categories.

## Get your keys

In settings, hover the **?** next to each key for the short version, or open the step-by-step guide (also in the `docs/` folder).

![Hover help next to the API key field](docs/images/api-key-help.png)

**OpenAI API key (optional, recommended)** · [guide](docs/openai-api-key.html) · [video walkthrough](https://www.youtube.com/watch?v=VRKnUF5EZuM)

1. Sign in at [platform.openai.com](https://platform.openai.com). API use is billed separately from a ChatGPT subscription.
2. Add prepaid credit under [Billing](https://platform.openai.com/account/billing). Your balance is the most you can spend. Turn auto-reload off if you don't want top-ups.
3. Create a secret key under [API keys](https://platform.openai.com/api-keys) and copy it right away. It is shown only once.
4. Paste it in settings and press Enter.

**YouTube Data API key (optional)** · [guide](docs/youtube-api-key.html) · [video walkthrough](https://www.youtube.com/watch?v=WpcbckHiHn8)

1. Open [Google Cloud](https://console.cloud.google.com) and create a project.
2. In the [API Library](https://console.cloud.google.com/apis/library), enable **YouTube Data API v3**.
3. Under [Credentials](https://console.cloud.google.com/apis/credentials), create an **API key**.
4. Restrict the key to **YouTube Data API v3** only.
5. Paste it in settings and press Enter.

The menus on those sites change from time to time. Look for the same words if a step doesn't match.

![The in-extension setup guide](docs/images/setup-guide.png)

## What it costs

Free mode costs nothing. The OpenAI key is the only part that costs money, and it is pay-as-you-go. The price used is **$0.10 per 1M input tokens** (OpenAI's price when this was written; check [OpenAI pricing](https://openai.com/api/pricing/)). In testing, a video took about 240 input tokens, so roughly **$0.02 per 1,000 videos**, and **$5 of credit judges about 200,000 videos**. Each video is judged once because the verdict is cached, and your own rules hide many videos before the AI sees them. Settings shows your real numbers under **Token usage**. The YouTube Data API has a free daily quota.

## What needs what

Features marked with a badge in settings need a key. The badge turns amber while that key hasn't been added. Everything else works without any key.

| Feature | Needs |
|---|---|
| Topics you want and the match threshold | OpenAI key (✦ AI) |
| Token usage and cost estimate | OpenAI key (✦ AI) |
| Hide words and study words also checking descriptions and tags, not just titles | YouTube key |
| Hide YouTube categories | YouTube key (▶ YouTube) |
| Allow Channels, Hide Channels, hide words, study words, channel name patterns, the **Hide…** button | No key |

![Badges show which features need a key](docs/images/key-badges.png)

## Settings

Click the toolbar icon. The page follows your light or dark system theme.

![The settings dashboard](docs/images/settings-dashboard.png)

- **Token usage:** a daily chart of the input tokens sent to OpenAI, with the estimated cost for the last 7, 30 or 90 days. Hover a day for its numbers. Under the chart, a pricing line shows what it costs per 1,000 videos, and **Reset usage** clears the chart and totals.
- **API keys:** a green dot shows a key is saved. The key fields save on Enter. The small switch at the end of each row turns a saved key off without deleting it: with OpenAI off, only your own rules hide videos; with YouTube off, descriptions, tags and categories are no longer looked up. Features that depend on a switched-off key show an amber badge.
- **Topics and threshold:** describe what you want to see, and how strict the match should be.
- **Lists:** channels to allow or hide, hide words, study words, channel name patterns, and categories to hide. Each is a set of pills. Type to search the list, press **Enter** to add what you typed (separate several with commas), hover a pill and click **×** to remove it, or use **Clear all**.
- **Data:** **Clear cache** forgets the AI's saved verdicts so videos are judged again. **Clear hidden** shows the videos you hid by hand again (channels and keywords you added stay in the lists).
- **Saving:** nothing changes until you save. Use **Save** at the top or **Ctrl+S** (**⌘S** on a Mac). "Unsaved changes" appears in the header until you do.
- **ⓘ icons** next to each title explain that card when you hover them.

| 1. Search | 2. Add | 3. Remove |
|:---:|:---:|:---:|
| ![Typing filters the list](docs/images/pills-search.png) | ![Enter adds a new word](docs/images/pills-add.png) | ![Hover a pill to remove it](docs/images/pills-remove.png) |
| Type to filter the list | Press Enter to add what you typed | Hover a pill and click × |

## Use

- **Hide a video yourself:** hover over it and click **Hide…**. Pick tags or type words you don't want, optionally block the channel, and confirm. **Undo** is available for 10 seconds.
- **Tune it in settings:** see above.

![The Hide panel on a video](docs/images/hide-panel.png)

## How a video is decided

1. You hid it by hand: hidden.
2. Channel in *Hide Channels* or *Allow Channels*: hidden or shown.
3. Title, description, or tags contain a study word (tutorial, react, python…): the AI decides. Study words are a local check; they are never sent to the AI.
4. Contains a hide word, the category is blocked, or the channel name matches a pattern: hidden.
5. Otherwise the AI decides.

Words match whole words in any language, ignoring case. Descriptions and tags are checked too when a YouTube key is saved and switched on, because most of them come from it. Each verdict, and the rule that fired, is logged to the page console (F12 on YouTube).

## Privacy

- Titles and channel names go to OpenAI. Descriptions, tags, and categories are not sent to OpenAI.
- With a YouTube key, video IDs go to `googleapis.com`.
- Both keys are stored only in this browser (`chrome.storage.local`). Use restricted keys with low spend limits, and don't share the extension with keys inside it.
- No account, history, or cookie data is read or sent.

## Notes

- If a key is missing or an API fails, videos your own rules don't hide are shown unfiltered.
- The home feed is short when most videos are hidden. Refresh, widen your topics, or lower the threshold.
- Settings shows estimated OpenAI usage and cost. The OpenAI dashboard is the source of truth.
- `scripts/` holds optional experiments that compare API approaches (they read `OPENAI_API_KEY` from the environment and aren't part of the extension), and `make-icons.mjs`, which regenerates the icons.

## Files

`content.js` / `content.css` (page), `background.js` (API calls), `shared.js` (settings and helpers), `options.html` / `options.js` / `options.css` (settings page), `docs/` (setup guides), `icons/`.
