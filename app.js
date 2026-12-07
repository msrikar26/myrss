/* Feed URLs can be routed through different public CORS relays by editing this list. */
const PROXIES = [
  url => `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`,
  url => `https://corsproxy.io/?url=${encodeURIComponent(url)}`,
  url => `https://proxy.cors.dev/raw?url=${encodeURIComponent(url)}`
];

const HACKER_NEWS_URL = "https://hnrss.org/frontpage";
const FEED_MIGRATION_KEY = "dailybrief.feeds.migration.v3";
const INDIAN_FEEDS = [
  { name: "Indian Express", url: "https://indianexpress.com/section/india/feed/" },
  { name: "India Today", url: "https://www.indiatoday.in/rss/1206514" },
  { name: "Times of India", url: "https://timesofindia.indiatimes.com/rssfeeds/-2128936835.cms" }
];
const TELUGU_FEEDS = [
  { name: "ABP Desam (Telugu)", url: "https://telugu.abplive.com/news/feed" },
  { name: "Oneindia Telugu", url: "https://telugu.oneindia.com/rss/feeds/oneindia-telugu-fb.xml" }
];

const DEFAULT_FEEDS = [
  { name: "BBC News", url: "https://feeds.bbci.co.uk/news/rss.xml" },
  { name: "The Hindu", url: "https://www.thehindu.com/news/national/feeder/default.rss" },
  { name: "NDTV", url: "https://feeds.feedburner.com/ndtvnews-top-stories" },
  ...INDIAN_FEEDS.map(feed => ({ ...feed })),
  ...TELUGU_FEEDS.map(feed => ({ ...feed })),
  { name: "TechCrunch", url: "https://techcrunch.com/feed/" }
];

const FEED_STORAGE_KEY = "dailybrief.feeds.v1";
const CACHE_STORAGE_KEY = "dailybrief.cache.v2";
const THEME_STORAGE_KEY = "dailybrief.theme.v1";
const CACHE_TTL = 5 * 60 * 1000;
const REQUEST_TIMEOUT = 10 * 1000;
const PROXY_TIMEOUTS = [3300, 1400, 5300]; // Keep the per-feed budget at 10 seconds.
const PAGE_SIZE = 24;

const elements = {
  todayLabel: document.getElementById("today-label"),
  search: document.getElementById("search-input"),
  refresh: document.getElementById("refresh-button"),
  theme: document.getElementById("theme-button"),
  chips: document.getElementById("source-chips"),
  storyGrid: document.getElementById("story-grid"),
  storyCount: document.getElementById("story-count"),
  updateNote: document.getElementById("update-note"),
  warning: document.getElementById("feed-warning"),
  statePanel: document.getElementById("state-panel"),
  scrollSentinel: document.getElementById("scroll-sentinel"),
  managerDetails: document.getElementById("feed-manager-details"),
  managerCount: document.getElementById("manager-count"),
  sourceList: document.getElementById("source-list"),
  addFeedForm: document.getElementById("add-feed-form"),
  feedUrl: document.getElementById("feed-url-input"),
  formMessage: document.getElementById("form-message")
};

const state = {
  feeds: readFeeds(),
  items: [],
  filter: "all",
  query: "",
  visibleCount: PAGE_SIZE,
  loading: false,
  initialLoading: false,
  failedFeeds: [],
  feedErrors: [],
  lastUpdated: 0,
  lastAttemptFailed: false
};

// Observe the bottom sentinel and append another page before the reader reaches it.
let scrollObserver = null;
let scrollCheckPending = false;
let appendingBatch = false;
if ("IntersectionObserver" in window) {
  scrollObserver = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting)) appendNextBatch();
  }, { rootMargin: "700px 0px" });
}

function readFeeds() {
  const defaults = () => DEFAULT_FEEDS.map(feed => ({ ...feed }));
  try {
    const saved = localStorage.getItem(FEED_STORAGE_KEY);
    if (saved === null) {
      try { localStorage.setItem(FEED_MIGRATION_KEY, "done"); } catch { /* Keep defaults usable if storage is blocked. */ }
      return defaults();
    }
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed)) return defaults();
    let feeds = parsed.filter(feed => feed && typeof feed.url === "string" && typeof feed.name === "string");

    // Migrate existing readers once: remove Hacker News, add Indian publishers, and keep custom sources.
    if (localStorage.getItem(FEED_MIGRATION_KEY) !== "done") {
      feeds = feeds.filter(feed => normalizeLink(feed.url) !== normalizeLink(HACKER_NEWS_URL));
      for (const feed of [...INDIAN_FEEDS, ...TELUGU_FEEDS]) {
        if (!feeds.some(current => normalizeLink(current.url) === normalizeLink(feed.url))) feeds.push({ ...feed });
      }
      try {
        localStorage.setItem(FEED_STORAGE_KEY, JSON.stringify(feeds));
        localStorage.setItem(FEED_MIGRATION_KEY, "done");
      } catch { /* Keep the migrated list for this page view if storage is unavailable. */ }
    }
    return feeds;
  } catch {
    return defaults();
  }
}

function saveFeeds() {
  try { localStorage.setItem(FEED_STORAGE_KEY, JSON.stringify(state.feeds)); } catch { /* Storage can be disabled in private browsing. */ }
}

function readCache() {
  try {
    const parsed = JSON.parse(localStorage.getItem(CACHE_STORAGE_KEY) || "null");
    if (!parsed || typeof parsed !== "object" || !parsed.feedItems || typeof parsed.feedItems !== "object") return null;
    return parsed;
  } catch {
    return null;
  }
}

function saveCache(cache) {
  try { localStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(cache)); } catch { /* Keep the reader usable if storage is full or unavailable. */ }
}

function setTheme(theme) {
  const dark = theme === "dark";
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  elements.theme.querySelector(".theme-glyph").textContent = dark ? "☀" : "☾";
  const label = dark ? "Switch to light mode" : "Switch to dark mode";
  elements.theme.setAttribute("aria-label", label);
  elements.theme.title = label;
  try { localStorage.setItem(THEME_STORAGE_KEY, dark ? "dark" : "light"); } catch { /* Theme still applies for this page view. */ }
}

function initializeTheme() {
  let preferred = "light";
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === "light" || saved === "dark") preferred = saved;
    else if (window.matchMedia?.("(prefers-color-scheme: dark)").matches) preferred = "dark";
  } catch { /* Use the light theme if storage is unavailable. */ }
  setTheme(preferred);
}

function feedSignature(feeds) {
  return feeds.map(feed => feed.url).sort().join("\n");
}

function isFreshCache(cache) {
  return Boolean(cache && Number.isFinite(cache.savedAt) && Date.now() - cache.savedAt < CACHE_TTL &&
    (!Array.isArray(cache.failedUrls) || cache.failedUrls.length === 0) &&
    cache.feedSignature === feedSignature(state.feeds));
}

function getCachedItems(cache, feeds = state.feeds) {
  if (!cache) return [];
  const items = [];
  for (const feed of feeds) {
    const stored = cache.feedItems?.[feed.url];
    if (stored && Array.isArray(stored.items)) items.push(...stored.items);
  }
  return mergeAndSort(items);
}

function setTodayLabel() {
  const today = new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric" }).format(new Date());
  elements.todayLabel.textContent = `YOUR DAILY EDITION · ${today.toUpperCase()}`;
}

function normalizeFeedUrl(raw) {
  const parsed = new URL(raw);
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") throw new Error("Use a web feed URL that starts with http:// or https://.");
  return parsed.href;
}

function displayNameFromUrl(url) {
  try {
    return new URL(url).hostname.replace(/^www\./i, "").split(".")[0]
      .replace(/[-_]/g, " ").replace(/\b\w/g, letter => letter.toUpperCase());
  } catch { return "New source"; }
}

function clearChildren(node) {
  while (node.firstChild) node.removeChild(node.firstChild);
}

function makeElement(tagName, className, text) {
  const node = document.createElement(tagName);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function renderSourceControls() {
  clearChildren(elements.chips);
  const allCount = countItemsForFilter("all");
  elements.chips.append(makeChip("all", "All stories", allCount));
  for (const feed of state.feeds) {
    elements.chips.append(makeChip(feed.url, feed.name, countItemsForFilter(feed.url)));
  }

  clearChildren(elements.sourceList);
  elements.managerCount.textContent = `${state.feeds.length} ${state.feeds.length === 1 ? "source" : "sources"}`;
  if (state.feeds.length === 0) {
    const empty = makeElement("li", "source-list-empty", "No sources yet. Add a feed URL above to get started.");
    empty.style.cssText = "grid-column: 1 / -1; padding: 10px 2px; color: var(--muted); font-size: 12px;";
    elements.sourceList.append(empty);
    return;
  }

  for (const feed of state.feeds) {
    const row = makeElement("li", "source-row");
    const avatar = makeElement("span", "source-avatar", initials(feed.name));
    avatar.setAttribute("aria-hidden", "true");
    const details = makeElement("span", "source-details");
    details.append(makeElement("strong", "", feed.name));
    details.append(makeElement("small", "", feed.url));
    const remove = makeElement("button", "remove-feed-button", "×");
    remove.type = "button";
    remove.setAttribute("aria-label", `Remove ${feed.name}`);
    remove.title = `Remove ${feed.name}`;
    remove.addEventListener("click", () => removeFeed(feed.url));
    row.append(avatar, details, remove);
    elements.sourceList.append(row);
  }
}

function makeChip(value, label, count) {
  const button = makeElement("button", "source-chip");
  button.type = "button";
  button.setAttribute("aria-pressed", String(state.filter === value));
  button.append(document.createTextNode(label));
  const countNode = makeElement("span", "chip-count", String(count));
  countNode.setAttribute("aria-hidden", "true");
  button.append(countNode);
  button.addEventListener("click", () => {
    state.filter = value;
    state.visibleCount = PAGE_SIZE;
    render();
  });
  return button;
}

function countItemsForFilter(filter) {
  return filter === "all" ? state.items.length : state.items.filter(item => item.feedUrl === filter).length;
}

function renderManagerOnly() {
  renderSourceControls();
}

function render() {
  renderSourceControls();
  renderWarning();
  renderStories();
  if (state.lastUpdated) {
    elements.updateNote.textContent = `Updated ${relativeTime(state.lastUpdated)}`;
  } else if (state.loading) {
    elements.updateNote.textContent = "Checking your sources…";
  } else {
    elements.updateNote.textContent = "Ready when you are";
  }
  elements.refresh.classList.toggle("is-loading", state.loading);
  elements.refresh.disabled = state.loading;
}

function renderWarning() {
  clearChildren(elements.warning);
  if (!state.failedFeeds.length) {
    elements.warning.hidden = true;
    return;
  }
  const names = state.failedFeeds.map(feed => feed.name);
  const label = names.length === 1 ? `${names[0]} couldn't be reached` : `${names.length} sources couldn't be reached`;
  const failedUrls = new Set(state.failedFeeds.map(feed => feed.url));
  const hasSavedStories = state.items.some(item => failedUrls.has(item.feedUrl));
  const detail = state.feedErrors[0]?.message;
  elements.warning.textContent = `${label}. Other available stories are shown${hasSavedStories ? ", along with saved stories for unavailable sources" : ""}.${detail ? ` Last error: ${detail}` : ""}`;
  elements.warning.hidden = false;
}

function filteredItems() {
  const query = state.query.trim().toLocaleLowerCase();
  return state.items.filter(item => {
    if (state.filter !== "all" && item.feedUrl !== state.filter) return false;
    if (!query) return true;
    return `${item.title} ${item.summary}`.toLocaleLowerCase().includes(query);
  });
}

function renderStories() {
  clearChildren(elements.storyGrid);
  clearChildren(elements.statePanel);
  elements.storyGrid.hidden = false;
  elements.statePanel.hidden = true;
  elements.scrollSentinel.hidden = true;
  scrollObserver?.unobserve(elements.scrollSentinel);

  const matches = filteredItems();
  elements.storyCount.textContent = String(matches.length);

  if (state.initialLoading && state.items.length === 0) {
    for (let index = 0; index < 6; index += 1) elements.storyGrid.append(makeSkeleton());
    return;
  }

  if (matches.length === 0) {
    elements.storyGrid.hidden = true;
    const hasFilters = state.query.trim() || state.filter !== "all";
    if (state.feeds.length === 0) {
      showState("＋", "Your newsroom starts here", "Add an RSS or Atom feed above to bring your favorite sources together.");
    } else if (state.lastAttemptFailed && state.items.length === 0) {
      showState("↻", "We couldn't reach your feeds", "Check your connection or try again in a moment. Your feed list is saved in this browser.", "Try again");
    } else if (hasFilters) {
      showState("⌕", "No stories match", "Try a different search or choose another source.");
    } else {
      showState("✳", "Nothing new just yet", "There are no stories in these feeds right now. Try refreshing in a little while.", "Refresh feeds");
    }
    return;
  }

  const firstPageEnd = Math.min(state.visibleCount, matches.length);
  for (const item of matches.slice(0, firstPageEnd)) elements.storyGrid.append(makeStoryCard(item));
  if (matches.length > firstPageEnd) {
    elements.scrollSentinel.hidden = false;
    if (scrollObserver) scrollObserver.observe(elements.scrollSentinel);
    else scheduleScrollCheck();
  }
}

function appendNextBatch() {
  if (appendingBatch || elements.scrollSentinel.hidden) return;
  const matches = filteredItems();
  const start = Math.min(state.visibleCount, matches.length);
  const end = Math.min(start + PAGE_SIZE, matches.length);
  if (start >= end) {
    elements.scrollSentinel.hidden = true;
    scrollObserver?.unobserve(elements.scrollSentinel);
    return;
  }

  appendingBatch = true;
  for (const item of matches.slice(start, end)) elements.storyGrid.append(makeStoryCard(item));
  state.visibleCount = end;
  appendingBatch = false;

  if (end >= matches.length) {
    elements.scrollSentinel.hidden = true;
    scrollObserver?.unobserve(elements.scrollSentinel);
    return;
  }

  if (scrollObserver) {
    scrollObserver.unobserve(elements.scrollSentinel);
    requestAnimationFrame(() => {
      if (!elements.scrollSentinel.hidden) scrollObserver.observe(elements.scrollSentinel);
    });
  } else {
    scheduleScrollCheck();
  }
}

function scheduleScrollCheck() {
  if (scrollCheckPending || elements.scrollSentinel.hidden) return;
  scrollCheckPending = true;
  requestAnimationFrame(() => {
    scrollCheckPending = false;
    if (!elements.scrollSentinel.hidden && elements.scrollSentinel.getBoundingClientRect().top <= window.innerHeight + 700) {
      appendNextBatch();
    }
  });
}
function showState(icon, title, description, actionLabel) {
  const iconNode = makeElement("span", "state-icon", icon);
  iconNode.setAttribute("aria-hidden", "true");
  elements.statePanel.append(iconNode, makeElement("h3", "state-title", title), makeElement("p", "state-description", description));
  if (actionLabel) {
    const action = makeElement("button", "state-action", actionLabel);
    action.type = "button";
    action.addEventListener("click", () => refreshFeeds());
    elements.statePanel.append(action);
  }
  elements.statePanel.hidden = false;
}

function makeSkeleton() {
  const card = makeElement("div", "skeleton-card");
  card.setAttribute("aria-hidden", "true");
  const image = makeElement("div", "skeleton-image");
  const lines = makeElement("div", "skeleton-lines");
  lines.append(makeElement("div", "skeleton-line short"), makeElement("div", "skeleton-line medium"), makeElement("div", "skeleton-line long"), makeElement("div", "skeleton-line long"));
  card.append(image, lines);
  return card;
}

function makeStoryCard(item) {
  const article = makeElement("article", "story-card");
  article.setAttribute("role", "listitem");
  const frame = makeElement("div", "image-frame");
  const placeholder = makeElement("div", "image-placeholder");
  placeholder.setAttribute("aria-hidden", "true");
  const wordmark = makeElement("span", "placeholder-wordmark");
  wordmark.append(document.createTextNode("DAILY"), makeElement("span", "", " BRIEF"));
  placeholder.append(wordmark);
  frame.append(placeholder);

  if (item.image) {
    const image = makeElement("img", "story-image");
    image.alt = "";
    image.loading = "lazy";
    image.decoding = "async";
    const revealImage = () => { placeholder.hidden = true; };
    image.addEventListener("load", revealImage, { once: true });
    image.addEventListener("error", () => { image.remove(); }, { once: true });
    frame.append(image);
    image.src = item.image;
    if (image.complete && image.naturalWidth > 0) revealImage();
  }
  frame.append(makeElement("span", "image-source", item.source));

  const body = makeElement("div", "card-body");
  const meta = makeElement("p", "card-meta");
  meta.append(makeElement("span", "source-name", item.source), makeElement("span", "meta-separator"));
  const time = makeElement("time", "", relativeTime(item.date));
  if (item.date) time.dateTime = item.date;
  if (item.date) time.title = new Date(item.date).toLocaleString();
  meta.append(time);

  const heading = makeElement("h3", "card-title");
  if (item.link) {
    const titleLink = makeElement("a", "", item.title || "Untitled story");
    titleLink.href = item.link;
    titleLink.target = "_blank";
    titleLink.rel = "noopener noreferrer";
    heading.append(titleLink);
  } else {
    heading.append(makeElement("span", "", item.title || "Untitled story"));
  }
  const summary = makeElement("p", "card-summary", item.summary || "Open the story to read the full article.");
  body.append(meta, heading, summary);

  if (item.link) {
    const readLink = makeElement("a", "read-link");
    readLink.href = item.link;
    readLink.target = "_blank";
    readLink.rel = "noopener noreferrer";
    readLink.append(document.createTextNode("Read story "), makeElement("span", "", "↗"));
    body.append(readLink);
  }

  article.append(frame, body);
  return article;
}

function relativeTime(value) {
  const timestamp = Date.parse(value || "");
  if (!Number.isFinite(timestamp)) return "Time unknown";
  const seconds = Math.round((timestamp - Date.now()) / 1000);
  const units = [
    [31536000, "year"], [2592000, "month"], [604800, "week"],
    [86400, "day"], [3600, "hour"], [60, "minute"]
  ];
  const formatter = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });
  for (const [length, unit] of units) {
    if (Math.abs(seconds) >= length) return formatter.format(Math.round(seconds / length), unit);
  }
  return formatter.format(seconds, "second");
}

function initials(name) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0].toUpperCase()).join("") || "RSS";
}

function safeHttpUrl(candidate, baseUrl) {
  if (!candidate) return "";
  try {
    const resolved = new URL(candidate.trim(), baseUrl);
    return resolved.protocol === "http:" || resolved.protocol === "https:" ? resolved.href : "";
  } catch { return ""; }
}

function directChildrenByName(parent, names) {
  const wanted = new Set(names.map(name => name.toLowerCase()));
  return Array.from(parent.children || []).filter(child => wanted.has((child.localName || child.nodeName).toLowerCase()));
}

function findDirectText(parent, names) {
  const nodes = directChildrenByName(parent, names);
  return nodes.length ? nodes[0].textContent.trim() : "";
}

function findDescendantsByName(parent, name) {
  return Array.from(parent.getElementsByTagName("*")).filter(node => (node.localName || node.nodeName).toLowerCase() === name.toLowerCase());
}

function getLink(node, baseUrl) {
  const links = directChildrenByName(node, ["link"]);
  const alternate = links.find(link => (link.getAttribute("rel") || "alternate").toLowerCase() === "alternate");
  if (alternate) {
    const value = alternate.getAttribute("href") || alternate.textContent.trim();
    const safe = safeHttpUrl(value, baseUrl);
    if (safe) return safe;
  }
  const guid = findDirectText(node, ["guid", "id"]);
  return safeHttpUrl(guid, baseUrl);
}

function srcsetCandidates(value) {
  if (!value) return [];
  return value.split(",")
    .map((candidate, index) => {
      const parts = candidate.trim().split(/\\s+/);
      const descriptor = parts[1] || "";
      const score = Number.parseFloat(descriptor) || 0;
      return { url: parts[0] || "", score, index };
    })
    .filter(candidate => candidate.url)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map(candidate => candidate.url);
}

function imageTagCandidates(image) {
  return [
    image.getAttribute("data-lazy-src"),
    image.getAttribute("data-original"),
    image.getAttribute("data-src"),
    ...srcsetCandidates(image.getAttribute("data-srcset")),
    ...srcsetCandidates(image.getAttribute("srcset")),
    image.getAttribute("src")
  ].filter(Boolean);
}

function extractImage(node, descriptionValues, baseUrl) {
  const candidates = [];
  for (const name of ["content", "thumbnail", "enclosure"]) {
    for (const media of findDescendantsByName(node, name)) {
      const medium = (media.getAttribute("medium") || "").toLowerCase();
      const type = (media.getAttribute("type") || "").toLowerCase();
      if (medium === "video" || type.startsWith("video/")) continue;
      if (name === "enclosure" && type && !type.startsWith("image/")) continue;
      candidates.push(media.getAttribute("url") || media.getAttribute("href") || media.getAttribute("src") || "");
    }
  }

  // Atom XHTML may contain real <img> nodes, while RSS often embeds HTML as text.
  for (const image of findDescendantsByName(node, "img")) candidates.push(...imageTagCandidates(image));
  const descriptions = Array.isArray(descriptionValues) ? descriptionValues : [descriptionValues];
  for (const description of descriptions) {
    if (!description) continue;
    let markup = description;
    for (let pass = 0; pass < 2; pass += 1) {
      const parsed = new DOMParser().parseFromString(markup, "text/html");
      const images = Array.from(parsed.querySelectorAll("img"));
      for (const image of images) candidates.push(...imageTagCandidates(image));
      if (images.length) break;
      const decoded = parsed.body?.textContent || "";
      if (!decoded || decoded === markup) break;
      markup = decoded;
    }
  }

  for (const candidate of candidates) {
    const safe = safeHttpUrl(candidate, baseUrl);
    if (safe) return safe;
  }
  return "";
}
function stripHtml(value) {
  if (!value) return "";
  const parsed = new DOMParser().parseFromString(value, "text/html");
  return (parsed.body?.textContent || "").replace(/\s+/g, " ").trim();
}

function makeSummary(value) {
  const text = stripHtml(value);
  if (text.length <= 250) return text;
  const cut = text.slice(0, 247).replace(/\s+\S*$/, "");
  return `${cut || text.slice(0, 247)}…`;
}

function parseFeed(xmlText, feed) {
  const documentXml = new DOMParser().parseFromString(xmlText, "application/xml");
  if (documentXml.querySelector("parsererror")) throw new Error("The feed returned invalid XML.");
  const entries = Array.from(documentXml.getElementsByTagName("*"))
    .filter(node => ["item", "entry"].includes((node.localName || node.nodeName).toLowerCase()));
  if (!entries.length && !documentXml.documentElement) throw new Error("The feed was empty.");

  return entries.map(entry => {
    const title = findDirectText(entry, ["title"]) || "Untitled story";
    const descriptionValues = directChildrenByName(entry, ["description", "encoded", "summary", "content", "subtitle"])
      .map(node => node.textContent.trim());
    const summaryRaw = descriptionValues.find(Boolean) || "";
    const dateText = findDirectText(entry, ["pubdate", "published", "updated", "date", "issued"]);
    const timestamp = Date.parse(dateText);
    const link = getLink(entry, feed.url);
    return {
      title: stripHtml(title),
      summary: makeSummary(summaryRaw),
      link,
      image: extractImage(entry, descriptionValues, feed.url),
      date: Number.isFinite(timestamp) ? new Date(timestamp).toISOString() : "",
      source: feed.name,
      feedUrl: feed.url
    };
  }).filter(item => item.title || item.link);
}

async function fetchFeed(feed) {
  const deadline = Date.now() + REQUEST_TIMEOUT;
  let lastError = new Error("No proxy returned a response.");

  for (let index = 0; index < PROXIES.length; index += 1) {
    const makeProxyUrl = PROXIES[index];
    const remaining = deadline - Date.now();
    if (remaining <= 0) break;

    const controller = new AbortController();
    const attemptTimeout = Math.min(PROXY_TIMEOUTS[index] ?? remaining, remaining);
    let timeoutId;
    const timeout = new Promise((_, reject) => {
      timeoutId = window.setTimeout(() => {
        controller.abort();
        reject(new Error(`Proxy timed out after ${(attemptTimeout / 1000).toFixed(1)} seconds.`));
      }, attemptTimeout);
    });
    const request = (async () => {
      const response = await fetch(makeProxyUrl(feed.url), {
        signal: controller.signal,
        cache: "no-store",
        credentials: "omit"
      });
      if (!response.ok) throw new Error(`Proxy returned HTTP ${response.status}.`);
      return parseFeed(await response.text(), feed);
    })();

    try {
      return await Promise.race([request, timeout]);
    } catch (error) {
      lastError = error;
    } finally {
      window.clearTimeout(timeoutId);
    }
  }

  if (Date.now() >= deadline) throw new Error(`Feed timed out after 10 seconds. Last proxy error: ${lastError.message}`);
  throw new Error(`All proxies failed. Last proxy error: ${lastError.message}`);
}

function normalizeLink(link) {
  if (!link) return "";
  try {
    const parsed = new URL(link);
    parsed.hash = "";
    return parsed.href.replace(/\/$/, "");
  } catch { return link.trim().toLowerCase(); }
}

function normalizeTitle(title) {
  return (title || "").toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

function mergeAndSort(items) {
  const ordered = items.filter(item => item && typeof item.title === "string")
    .sort((a, b) => (Date.parse(b.date || "") || 0) - (Date.parse(a.date || "") || 0));
  const seenLinks = new Set();
  const seenTitles = new Set();
  const result = [];
  for (const item of ordered) {
    const linkKey = normalizeLink(item.link);
    const titleKey = normalizeTitle(item.title);
    if ((linkKey && seenLinks.has(linkKey)) || (titleKey && seenTitles.has(titleKey))) continue;
    if (linkKey) seenLinks.add(linkKey);
    if (titleKey) seenTitles.add(titleKey);
    result.push(item);
  }
  return result;
}

async function refreshFeeds() {
  if (state.loading) return;
  if (state.feeds.length === 0) {
    state.items = [];
    state.failedFeeds = [];
    state.feedErrors = [];
    state.lastUpdated = Date.now();
    state.lastAttemptFailed = false;
    state.initialLoading = false;
    render();
    return;
  }

  const requestedFeeds = [...state.feeds];
  const requestedSignature = feedSignature(requestedFeeds);
  const existingCache = readCache();
  state.loading = true;
  state.initialLoading = state.items.length === 0;
  render();

  const results = await Promise.allSettled(requestedFeeds.map(feed => fetchFeed(feed)));
  const cache = existingCache || { feedItems: {}, failedUrls: [], savedAt: 0, feedSignature: "" };
  if (!cache.feedItems || typeof cache.feedItems !== "object") cache.feedItems = {};
  const failed = [];
  const errors = [];

  results.forEach((result, index) => {
    const feed = requestedFeeds[index];
    if (result.status === "fulfilled") {
      cache.feedItems[feed.url] = { items: result.value, updatedAt: Date.now() };
    } else {
      failed.push(feed);
      errors.push({
        feedUrl: feed.url,
        message: result.reason instanceof Error ? result.reason.message : String(result.reason)
      });
    }
  });

  state.items = getCachedItems(cache);
  state.failedFeeds = failed.filter(feed => state.feeds.some(current => current.url === feed.url));
  const failedUrls = new Set(state.failedFeeds.map(feed => feed.url));
  state.feedErrors = errors.filter(error => failedUrls.has(error.feedUrl));
  state.lastAttemptFailed = state.failedFeeds.length === state.feeds.length && state.feeds.length > 0 && requestedSignature === feedSignature(state.feeds);
  state.lastUpdated = Date.now();
  state.visibleCount = PAGE_SIZE;
  state.initialLoading = false;
  state.loading = false;

  cache.savedAt = Date.now();
  cache.feedSignature = requestedSignature;
  cache.failedUrls = failed.map(feed => feed.url);
  saveCache(cache);
  render();
  if (requestedSignature !== feedSignature(state.feeds)) await refreshFeeds();
}

function useFreshCacheIfAvailable() {
  const cache = readCache();
  if (!isFreshCache(cache)) return false;
  state.items = getCachedItems(cache);
  state.failedFeeds = state.feeds.filter(feed => (cache.failedUrls || []).includes(feed.url));
  state.feedErrors = [];
  state.lastAttemptFailed = state.failedFeeds.length === state.feeds.length && state.feeds.length > 0;
  state.lastUpdated = cache.savedAt;
  state.initialLoading = false;
  render();
  return true;
}

async function addFeed(event) {
  event.preventDefault();
  elements.formMessage.textContent = "";
  let url;
  try { url = normalizeFeedUrl(elements.feedUrl.value.trim()); }
  catch (error) {
    elements.formMessage.textContent = error.message || "Enter a valid RSS or Atom feed URL.";
    return;
  }
  if (state.feeds.some(feed => feed.url === url)) {
    elements.formMessage.textContent = "That feed is already in your sources.";
    return;
  }
  state.feeds.push({ name: displayNameFromUrl(url), url });
  saveFeeds();
  elements.feedUrl.value = "";
  elements.managerDetails.open = true;
  state.filter = "all";
  state.visibleCount = PAGE_SIZE;
  renderManagerOnly();
  await refreshFeeds(false);
}

async function removeFeed(url) {
  state.feeds = state.feeds.filter(feed => feed.url !== url);
  if (state.filter === url) state.filter = "all";
  saveFeeds();
  renderManagerOnly();
  await refreshFeeds(false);
}

elements.search.addEventListener("input", () => {
  state.query = elements.search.value;
  state.visibleCount = PAGE_SIZE;
  renderStories();
});

elements.refresh.addEventListener("click", () => refreshFeeds());
elements.theme.addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  setTheme(next);
});
elements.addFeedForm.addEventListener("submit", addFeed);
if (!scrollObserver) {
  window.addEventListener("scroll", scheduleScrollCheck, { passive: true });
  window.addEventListener("resize", scheduleScrollCheck);
}

document.addEventListener("keydown", event => {
  if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey) return;
  const target = event.target;
  if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target.isContentEditable) return;
  event.preventDefault();
  elements.search.focus();
});

async function start() {
  setTodayLabel();
  initializeTheme();
  renderManagerOnly();
  if (!useFreshCacheIfAvailable()) {
    state.loading = true;
    state.initialLoading = true;
    render();
    state.loading = false;
    await refreshFeeds(false);
  }
  window.setInterval(() => refreshFeeds(false), CACHE_TTL);
}

start();

