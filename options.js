const $ = (id) => document.getElementById(id);
const SVG_NS = 'http://www.w3.org/2000/svg'; // used by the tag editors and the usage chart; must be defined before either runs

let statusTimer = null;
function setStatus(message, isError = false) {
  const el = $('status');
  el.textContent = message;
  el.className = `show${isError ? ' err' : ''}`;
  clearTimeout(statusTimer);
  statusTimer = setTimeout(() => (el.className = ''), isError ? 6000 : 3500);
}

// The header shows "Unsaved changes" from the first edit until the next load or save.
const setDirty = (dirty) => document.body.classList.toggle('is-dirty', dirty);
for (const type of ['input', 'change']) document.querySelector('main').addEventListener(type, () => setDirty(true));
$('enabled').addEventListener('change', () => setDirty(true));

// One entry per line; trims, drops blanks, and removes case-insensitive duplicates.
function parseList(text) {
  const seen = new Set();
  const out = [];
  for (const line of text.split('\n')) {
    const name = line.replace(/\s+/g, ' ').trim();
    const key = name.toLowerCase();
    if (name && !seen.has(key)) {
      seen.add(key);
      out.push(name);
    }
  }
  return out;
}

// --- Setup guides -------------------------------------------------------------------------------------
// Links to the step-by-step guides in docs/ come from one place (YTFF.DOCS in shared.js).
for (const link of document.querySelectorAll('[data-doc]')) link.href = YTFF.DOCS[link.dataset.doc];

// The "?" buttons open a short guide on hover or focus (CSS); keep the expanded state in sync for screen readers.
for (const wrap of document.querySelectorAll('.pop-wrap')) {
  const button = wrap.querySelector('.qmark');
  const set = (open) => button.setAttribute('aria-expanded', String(open));
  wrap.addEventListener('mouseenter', () => set(true));
  wrap.addEventListener('mouseleave', () => set(wrap.contains(document.activeElement)));
  wrap.addEventListener('focusin', () => set(true));
  wrap.addEventListener('focusout', () => set(false));
}

// --- Tag editors -----------------------------------------------------------------------------------
// The six list settings are edited as removable pills. One input searches the existing pills while you type; the
// Enter creates a new entry (nothing happens when that exact entry already exists). Several entries can be added at
// once by separating them with commas.

const TAG_FIELDS = ['allowChannels', 'blockChannels', 'blockKeywords', 'blockChannelPatterns', 'studyWords', 'blockCategories'];
const tidy = (s) => s.replace(/\s+/g, ' ').trim();

function createTagEditor(root) {
  let items = [];
  const noun = root.dataset.noun || 'entries';
  const lower = (s) => s.toLowerCase();

  const input = document.createElement('input');
  input.type = 'text';
  input.autocomplete = 'off';
  input.maxLength = 100;
  input.placeholder = root.dataset.placeholder || 'Search or add';
  input.setAttribute('aria-label', `Search or add: ${root.getAttribute('aria-label') || noun}`);
  const info = el('div', '', 'tag-info');
  info.setAttribute('aria-live', 'polite');
  const clearAll = el('button', 'Clear all', 'tag-clear');
  clearAll.type = 'button';
  const meta = el('div', '', 'tag-meta');
  meta.append(info, clearAll);
  const list = el('div', '', 'tag-list');
  list.setAttribute('role', 'list');
  // Laid out like YouTube's search bar: a pill-shaped field, a clear button while there is text, and a magnifier capsule.
  const field = el('div', '', 'yt-search-field');
  const clearBtn = el('button', '×', 'yt-search-clear');
  clearBtn.type = 'button';
  clearBtn.hidden = true;
  clearBtn.setAttribute('aria-label', 'Clear search');
  const icon = el('span', '', 'yt-search-icon');
  icon.setAttribute('aria-hidden', 'true');
  const glass = svgEl('svg', { viewBox: '0 0 24 24', width: '20', height: '20' });
  glass.append(svgEl('path', { fill: 'currentColor', d: 'M20.87 20.17l-5.59-5.59A6.96 6.96 0 0 0 17 10c0-3.87-3.13-7-7-7s-7 3.13-7 7 3.13 7 7 7c1.66 0 3.18-.59 4.38-1.57l5.59 5.59.9-.84zM10 16c-3.31 0-6-2.69-6-6s2.69-6 6-6 6 2.69 6 6-2.69 6-6 6z' }));
  icon.append(glass);
  icon.addEventListener('click', () => input.focus());
  field.append(input, clearBtn);
  const row = el('div', '', 'yt-search');
  row.append(field, icon);
  root.classList.add('tag-editor');
  root.replaceChildren(row, meta, list);

  const has = (text) => items.some((t) => lower(t) === lower(text));
  // What the input holds, as entries: split on commas and new lines, tidied, without repeats.
  const typed = () => parseList(input.value.split(/[,\n]/).map(tidy).join('\n'));

  function render() {
    if (!items.length) list.replaceChildren(el('div', `No ${noun} yet.`, 'tag-empty'));
    else {
      list.replaceChildren(
        ...items.map((text) => {
          const pill = el('span', '', 'tag');
          pill.setAttribute('role', 'listitem');
          pill.title = text;
          pill.dataset.key = lower(text);
          const remove = el('button', '×', 'tag-x');
          remove.type = 'button';
          remove.setAttribute('aria-label', `Remove ${text}`);
          remove.addEventListener('click', () => {
            items = items.filter((t) => t !== text);
            changed();
          });
          pill.append(el('span', text, 'tag-text'), remove);
          return pill;
        })
      );
    }
    refresh();
  }

  // Filters the pills by what is typed and updates the hint line.
  function refresh() {
    clearBtn.hidden = !input.value;
    clearAll.hidden = !items.length;
    const parts = typed();
    const fresh = parts.filter((p) => !has(p));
    const q = parts.length === 1 ? lower(parts[0]) : '';
    let shown = 0;
    for (const pill of list.querySelectorAll('.tag')) {
      const match = !q || pill.dataset.key.includes(q);
      pill.hidden = !match;
      pill.classList.toggle('dup', !!q && pill.dataset.key === q);
      if (match) shown++;
    }
    if (!parts.length) info.textContent = items.length ? `${items.length} ${noun}. Type to search, press Enter to add.` : '';
    else if (parts.length > 1) info.textContent = fresh.length ? `Press Enter to create ${fresh.length} new ${noun}.` : 'All of these are already in the list.';
    else if (!fresh.length) info.textContent = `"${parts[0]}" is already in the list.`;
    else if (shown) info.textContent = `${shown} similar. Press Enter to create "${parts[0]}" as new.`;
    else info.textContent = `No similar entry. Press Enter to create "${parts[0]}".`;
  }

  function changed() {
    render();
    root.dispatchEvent(new Event('input', { bubbles: true })); // marks the page as having unsaved changes
  }

  function add() {
    const fresh = typed().filter((p) => !has(p));
    if (!fresh.length) return;
    items = [...fresh, ...items]; // newest first, so the new entry is visible without scrolling
    input.value = '';
    changed();
    input.focus();
  }

  clearAll.addEventListener('click', () => {
    if (!items.length) return;
    if (!confirm(`Remove all ${items.length} ${noun}? Nothing is saved until you press Save.`)) return;
    items = [];
    input.value = '';
    changed();
  });
  clearBtn.addEventListener('click', () => {
    input.value = '';
    refresh();
    input.focus();
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      add();
    } else if (e.key === 'Escape' && input.value) {
      e.preventDefault();
      input.value = '';
      refresh();
    }
  });
  // Typing in the search box is not a change to the settings.
  for (const type of ['input', 'change']) input.addEventListener(type, (e) => {
    e.stopPropagation();
    if (type === 'input') refresh();
  });

  return {
    set(values) {
      items = parseList((values || []).join('\n'));
      input.value = '';
      render();
    },
    get: () => items.slice(),
  };
}

const editors = Object.fromEntries(TAG_FIELDS.map((id) => [id, createTagEditor($(id))]));

async function load() {
  const settings = await YTFF.getSettings();
  const { apiKey } = await chrome.storage.local.get('apiKey');
  $('enabled').checked = settings.enabled;
  $('focus').value = settings.focus;
  for (const id of TAG_FIELDS) editors[id].set(settings[id]);
  $('threshold').value = settings.threshold;
  $('thresholdValue').textContent = settings.threshold;
  const hidden = (await chrome.storage.local.get(YTFF.HIDDEN_KEY))[YTFF.HIDDEN_KEY] || {};
  $('hiddenHint').textContent = Object.keys(hidden).length;
  const { ytApiKey } = await chrome.storage.local.get('ytApiKey');
  // A green dot next to the label once a key is saved; the field then invites a replacement.
  for (const [dotId, inputId, saved, empty] of [
    ['keyHint', 'apiKey', apiKey, 'Optional. Paste your key'],
    ['ytKeyHint', 'ytApiKey', ytApiKey, 'Optional. Paste your key'],
  ]) {
    $(dotId).classList.toggle('ok', !!saved);
    $(dotId).title = saved ? 'Key saved' : 'No key saved';
    $(inputId).placeholder = saved ? '•••••••• Saved. Paste a new key to replace' : empty;
  }

  $('aiEnabled').checked = settings.aiEnabled;
  $('youtubeEnabled').checked = settings.youtubeEnabled;
  savedKeys = { ai: !!apiKey, yt: !!ytApiKey };
  renderKeyState();
  setDirty(false);
}

// Each key has an on/off switch (disabled until the key is saved). Features that need a key carry a badge, which
// turns amber, with an explanation, while that key is missing or switched off.
let savedKeys = { ai: false, yt: false };
function renderKeyState() {
  const on = { ai: $('aiEnabled').checked, yt: $('youtubeEnabled').checked };
  $('aiEnabled').disabled = !savedKeys.ai;
  $('youtubeEnabled').disabled = !savedKeys.yt;
  const keyName = { ai: 'OpenAI key', yt: 'YouTube key' };
  for (const badge of document.querySelectorAll('[data-needs]')) {
    const need = badge.dataset.needs;
    badge.classList.toggle('missing', !(savedKeys[need] && on[need]));
    badge.title = !savedKeys[need]
      ? `Needs your ${keyName[need]}, which has not been added yet`
      : !on[need]
        ? `Your ${keyName[need]} is switched off in Settings`
        : `Uses your ${keyName[need]}`;
  }
}
$('aiEnabled').addEventListener('change', renderKeyState);
$('youtubeEnabled').addEventListener('change', renderKeyState);

async function clearCache() {
  const all = await chrome.storage.local.get(null);
  const keys = Object.keys(all).filter((k) => k.startsWith(YTFF.CACHE_PREFIX));
  if (keys.length) await chrome.storage.local.remove(keys);
  return keys.length;
}

// The Save button names the shortcut for this computer: Ctrl+S on Windows and Linux, ⌘S on a Mac.
const isMac = /mac|iphone|ipad/i.test((navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '');
$('save').textContent = isMac ? 'Save (⌘S)' : 'Save (Ctrl+S)';
$('save').setAttribute('aria-keyshortcuts', isMac ? 'Meta+S' : 'Control+S');

// Ctrl+S (Cmd+S on a Mac) saves from anywhere on the page, instead of the browser's "save page" dialog.
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 's') {
    e.preventDefault();
    $('save').click();
  }
});

// Pasting a key and pressing Enter saves, like any form field.
for (const id of ['apiKey', 'ytApiKey']) {
  $(id).addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    $('save').click();
  });
}

$('threshold').addEventListener('input', (e) => {
  $('thresholdValue').textContent = e.target.value;
});

$('save').addEventListener('click', async () => {
  const focus = $('focus').value.trim();
  if (!focus) return setStatus('The topics field cannot be empty.', true);

  const previous = await YTFF.getSettings();
  const settings = {
    enabled: $('enabled').checked,
    debug: previous.debug, // no longer edited here; kept as stored
    useDescription: previous.useDescription,
    aiEnabled: $('aiEnabled').checked,
    youtubeEnabled: $('youtubeEnabled').checked,
    ...Object.fromEntries(TAG_FIELDS.map((id) => [id, editors[id].get()])),
    focus,
    threshold: Math.min(0.95, Math.max(0.05, Number($('threshold').value))),
    inputPricePerMillion: previous.inputPricePerMillion, // no longer edited here; kept so the estimate stays the same
  };

  // Cached probabilities depend on the focus text, so drop them if it changed.
  if (focus !== previous.focus) await clearCache();

  const newKey = $('apiKey').value.trim();
  if (newKey) await chrome.storage.local.set({ apiKey: newKey });
  $('apiKey').value = '';

  const newYtKey = $('ytApiKey').value.trim();
  if (newYtKey) await chrome.storage.local.set({ ytApiKey: newYtKey });
  $('ytApiKey').value = '';

  await chrome.storage.local.set({ settings, cacheEpoch: Date.now() });
  await load();
  setStatus('Saved. Open YouTube tabs update automatically.');
});

const fmtInt = (n) => n.toLocaleString();

function fmtCost(cost) {
  if (cost === 0) return '$0.00';
  if (cost < 0.0001) return '<$0.0001';
  return cost < 1 ? `$${cost.toFixed(4)}` : `$${cost.toFixed(2)}`;
}

// --- Token usage tile ---------------------------------------------------------------------------
// One column chart of input tokens per day (the Decisions API does not charge for output tokens), plus a
// headline cost for the chosen range. Data comes from stats.days, which YTFF.addUsage keeps for 400 days.

const CHART_HEIGHT = 220;
const MARGIN = { top: 20, right: 8, bottom: 26, left: 44 };
let usageRange = 30; // days shown
let usageData = null; // { stats, price }

function svgEl(tag, attrs = {}, text) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (text !== undefined) node.textContent = text;
  return node;
}

// Axis numbers: in full under 10,000, compact (10K, 1.5M) above.
function fmtCompact(n) {
  if (n >= 1_000_000) return `${+(n / 1_000_000).toFixed(1)}M`;
  if (n >= 10_000) return `${+(n / 1000).toFixed(n >= 100_000 ? 0 : 1)}K`;
  return n.toLocaleString();
}

// Rounds the top of the axis up to 1, 2, 5 or 10 times a power of ten (at least 4, so the middle tick is whole).
function niceMax(value) {
  if (value <= 4) return 4;
  const exp = 10 ** Math.floor(Math.log10(value));
  const f = value / exp;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * exp;
}

// The last `n` calendar days in the browser's time zone, oldest first, with that day's counters.
function usageDays(n) {
  const now = new Date();
  return Array.from({ length: n }, (_, i) => {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (n - 1 - i));
    const day = usageData.stats.days[YTFF.dayKey(date)] || {};
    return { date, tokens: day.tokens || 0, videos: day.videos || 0, requests: day.requests || 0 };
  });
}

const fmtDate = (date, withWeekday = false) =>
  date.toLocaleDateString(undefined, withWeekday ? { weekday: 'short', month: 'short', day: 'numeric' } : { month: 'short', day: 'numeric' });

function drawChart(days) {
  const host = $('usageChart');
  const tip = $('usageTip');
  host.querySelector('svg')?.remove();
  tip.hidden = true;

  const width = Math.max(host.clientWidth, 280);
  const plotW = width - MARGIN.left - MARGIN.right;
  const plotH = CHART_HEIGHT - MARGIN.top - MARGIN.bottom;
  const peak = Math.max(...days.map((d) => d.tokens));
  const top = niceMax(peak);
  const y = (v) => MARGIN.top + plotH - (v / top) * plotH;
  const slot = plotW / days.length;
  const total = days.reduce((sum, d) => sum + d.tokens, 0);
  const peakIndex = days.findIndex((d) => d.tokens === peak);

  const svg = svgEl('svg', {
    viewBox: `0 0 ${width} ${CHART_HEIGHT}`,
    role: 'img',
    tabindex: '0',
    'aria-label':
      `Input tokens per day for the last ${days.length} days. ` +
      (total ? `Total ${fmtInt(total)}, highest ${fmtInt(peak)} on ${fmtDate(days[peakIndex].date)}. ` : 'No usage yet. ') +
      'Use the arrow keys to read each day.',
  });

  // Hairline gridlines at 0, half and full, with the values in the left margin.
  for (const v of [0, top / 2, top]) {
    svg.append(svgEl('line', { class: v === 0 ? 'axis-line' : 'grid-line', x1: MARGIN.left, x2: width - MARGIN.right, y1: y(v), y2: y(v) }));
    svg.append(svgEl('text', { x: MARGIN.left - 8, y: y(v) + 4, 'text-anchor': 'end' }, fmtCompact(v)));
  }

  // Columns: up to 24px wide, a 4px rounded top, square on the baseline, with air between neighbours.
  const bars = days.map((d, i) => {
    if (!d.tokens) return null;
    const w = Math.min(24, Math.max(2, slot - 2));
    const x = MARGIN.left + i * slot + (slot - w) / 2;
    const h = (d.tokens / top) * plotH;
    const r = Math.min(4, w / 2, h);
    const bar = svgEl('path', {
      class: 'bar',
      d: `M${x},${y(0)} v${-(h - r)} a${r},${r} 0 0 1 ${r},${-r} h${w - 2 * r} a${r},${r} 0 0 1 ${r},${r} v${h - r} z`,
    });
    svg.append(bar);
    return bar;
  });

  // One direct label, on the highest day. Everything else is in the tooltip and the table.
  if (peak > 0) {
    const cx = MARGIN.left + (peakIndex + 0.5) * slot;
    const anchor = cx < MARGIN.left + 18 ? 'start' : cx > width - MARGIN.right - 18 ? 'end' : 'middle';
    svg.append(svgEl('text', { class: 'peak', x: cx, y: y(peak) - 6, 'text-anchor': anchor }, fmtCompact(peak)));
  } else {
    svg.append(svgEl('text', { class: 'empty', x: MARGIN.left + plotW / 2, y: MARGIN.top + plotH / 2 }, 'No usage yet. Counts appear after videos are judged by the AI.'));
  }

  // Date labels: every day for a week, otherwise every 5th or 15th day counted back from today.
  const step = days.length <= 7 ? 1 : days.length <= 30 ? 5 : 15;
  days.forEach((d, i) => {
    if ((days.length - 1 - i) % step) return;
    const last = i === days.length - 1 && slot < 24;
    svg.append(svgEl('text', { x: MARGIN.left + (i + 0.5) * slot + (last ? slot / 2 : 0), y: CHART_HEIGHT - 6, 'text-anchor': last ? 'end' : 'middle' }, fmtDate(d.date, days.length <= 7)));
  });

  // Tooltip: one per column, found from the pointer's x position so the target is the whole slot, not the bar.
  let active = -1;
  const show = (i) => {
    if (active >= 0 && bars[active]) bars[active].classList.remove('on');
    active = i;
    if (bars[i]) bars[i].classList.add('on');
    const d = days[i];
    const cost = YTFF.estimateCost(d.tokens, usageData.price);
    const value = el('div', '', 'tip-value');
    value.append(el('i', '', 'tip-key'), document.createTextNode(fmtInt(d.tokens)), el('small', 'tokens'));
    const rows = el('div', '', 'tip-rows');
    for (const [name, text] of [['Videos', fmtInt(d.videos)], ['Requests', fmtInt(d.requests)], ['Est. cost', fmtCost(cost)]]) {
      rows.append(el('span', name), el('span', text));
    }
    tip.replaceChildren(el('div', fmtDate(d.date, true), 'tip-date'), value, rows);
    tip.hidden = false;
    const cx = MARGIN.left + (i + 0.5) * slot;
    const left = cx + 14 + tip.offsetWidth > width ? cx - 14 - tip.offsetWidth : cx + 14;
    tip.style.left = `${Math.max(0, left)}px`;
    tip.style.top = `${MARGIN.top}px`;
  };
  const hide = () => {
    if (active >= 0 && bars[active]) bars[active].classList.remove('on');
    active = -1;
    tip.hidden = true;
  };
  svg.addEventListener('pointermove', (e) => {
    const i = Math.floor((e.clientX - svg.getBoundingClientRect().left - MARGIN.left) / slot);
    if (i >= 0 && i < days.length) show(i);
    else hide();
  });
  svg.addEventListener('pointerleave', hide);
  svg.addEventListener('focus', () => show(active >= 0 ? active : days.length - 1));
  svg.addEventListener('blur', hide);
  svg.addEventListener('keydown', (e) => {
    const next = { ArrowLeft: active - 1, ArrowRight: active + 1, Home: 0, End: days.length - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    show(Math.min(days.length - 1, Math.max(0, next)));
  });

  host.prepend(svg);
}

// Small DOM helper: <tag class="cls">text</tag>. Text always goes in as textContent.
function el(tag, text = '', cls = '') {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  node.textContent = text;
  return node;
}

// A plain-language cost line so a new user can tell whether this is affordable: the price, the cost per 1,000 videos,
// and how many videos $5 of credit covers. It uses the user's own average once they have judged enough videos.
function fmtMoney(n) {
  return n >= 0.01 ? `$${n.toFixed(2)}` : n >= 0.001 ? `$${n.toFixed(3)}` : `$${n.toFixed(4)}`;
}
function roundSig(n, digits = 2) {
  if (!(n > 0)) return 0;
  const step = 10 ** (Math.floor(Math.log10(n)) - digits + 1);
  return Math.round(n / step) * step;
}
function renderPricing() {
  const price = usageData.price;
  const { videos, tokens } = usageData.stats.total;
  const measured = videos >= 20 && tokens > 0;
  const perVideo = measured ? tokens / videos : YTFF.TYPICAL_TOKENS_PER_VIDEO;
  $('priceLine').textContent = `$${price.toFixed(price >= 0.1 ? 2 : 3)} per 1M input tokens.`;
  if (price > 0) {
    const per1000 = YTFF.estimateCost(perVideo * 1000, price);
    const covered = roundSig(5 / (per1000 / 1000));
    $('priceExample').textContent = `About ${fmtMoney(per1000)} per 1,000 videos, so $5 of credit covers roughly ${covered.toLocaleString()}.`;
  } else {
    $('priceExample').textContent = 'No cost at this price.';
  }
  $('priceBasis').textContent = measured
    ? `Based on your own usage: about ${Math.round(perVideo)} tokens per video.`
    : `Based on a typical ${perVideo} tokens per video. It switches to your own average after 20 videos.`;
}

function renderUsageView() {
  if (!usageData) return;
  const days = usageDays(usageRange);
  const sum = (field) => days.reduce((s, d) => s + d[field], 0);
  const tokens = sum('tokens');
  $('usageLabel').textContent = `Estimated cost, last ${usageRange} days`;
  $('usageLabel').title = `Estimate: input tokens at $${usageData.price} per 1M. The OpenAI dashboard has the exact bill.`;
  renderPricing();
  $('usageCost').textContent = fmtCost(YTFF.estimateCost(tokens, usageData.price));
  $('usageTokens').textContent = fmtInt(tokens);
  $('usageVideos').textContent = fmtInt(sum('videos'));
  $('usageRequests').textContent = fmtInt(sum('requests'));
  $('usageTotal').textContent = fmtCost(YTFF.estimateCost(usageData.stats.total.tokens, usageData.price));
  drawChart(days);
}

async function renderUsage() {
  const [{ stats }, settings] = await Promise.all([chrome.storage.local.get('stats'), YTFF.getSettings()]);
  usageData = { stats: stats || YTFF.emptyStats(), price: settings.inputPricePerMillion };
  renderUsageView();
}

for (const button of document.querySelectorAll('[data-range]')) {
  button.addEventListener('click', () => {
    usageRange = Number(button.dataset.range);
    for (const b of document.querySelectorAll('[data-range]')) b.setAttribute('aria-pressed', String(b === button));
    renderUsageView();
  });
}

// Redraw when the tile changes width (window resize, layout switch), keeping the same data.
let lastChartWidth = 0;
new ResizeObserver(() => {
  const width = $('usageChart').clientWidth;
  if (width !== lastChartWidth) {
    lastChartWidth = width;
    renderUsageView();
  }
}).observe($('usageChart'));

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && (changes.stats || changes.settings)) renderUsage();
});

$('resetUsage').addEventListener('click', async () => {
  if (!confirm('Reset all usage statistics? This only clears the counters in this browser.')) return;
  await chrome.storage.local.remove('stats');
  setStatus('Usage statistics reset.');
});

$('clearHidden').addEventListener('click', async () => {
  if (!confirm('Show all videos you hid by hand again? Channels and keywords you added stay in the lists.')) return;
  await chrome.storage.local.remove(YTFF.HIDDEN_KEY);
  await load();
  setStatus('Hidden videos cleared.');
});

$('clearCache').addEventListener('click', async () => {
  const removed = await clearCache();
  await chrome.storage.local.set({ cacheEpoch: Date.now() });
  setStatus(`Cleared ${removed} cached verdicts.`);
});

load();
renderUsage();
