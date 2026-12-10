/* Feed URLs can be routed through different public CORS relays by editing this list. */
const PROXIES = [
  url => `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`,
  url => `https://corsproxy.io/?url=${encodeURIComponent(url)}`,
  url => `https://proxy.cors.dev/raw?url=${encodeURIComponent(url)}`
];

const HACKER_NEWS_URL = "https://hnrss.org/frontpage";
const FEED_MIGRATION_KEY = "dailybrief.feeds.migration.v7";
const INDIAN_FEEDS = [
  { name: "Indian Express", url: "https://indianexpress.com/section/india/feed/" },
  { name: "Times of India", url: "https://timesofindia.indiatimes.com/rssfeeds/-2128936835.cms" }
];
const TELUGU_FEEDS = [
  { name: "Oneindia Telugu", url: "https://telugu.oneindia.com/rss/feeds/oneindia-telugu-fb.xml" }
];
const ADDITIONAL_FEEDS = [
  { name: "CNN", url: "https://feeds.cnn.com/feed/faurecia/all.rss" },
  { name: "Al Jazeera", url: "https://www.aljazeera.com/xml/rss/all.xml" },
  { name: "LiveMint Markets", url: "https://www.livemint.com/rss/markets" },
  { name: "LiveMint Technology", url: "https://www.livemint.com/rss/technology" },
  { name: "LiveMint Science", url: "https://www.livemint.com/rss/science" },
  { name: "LiveMint Sports", url: "https://www.livemint.com/rss/sports" },
  { name: "ESPNcricinfo", url: "https://www.cricinfo.com/rss/content/story/feeds/0.xml" },
  { name: "BBC Weather - Hyderabad", url: "https://weather-broker-cdn.api.bbci.co.uk/en/forecast/rss/3day/1269843" }
];

const DEFAULT_FEEDS = [
  { name: "BBC News", url: "https://feeds.bbci.co.uk/news/rss.xml" },
  { name: "The Hindu", url: "https://www.thehindu.com/news/national/feeder/default.rss" },
  { name: "NDTV", url: "https://feeds.feedburner.com/ndtvnews-top-stories" },
  ...INDIAN_FEEDS.map(feed => ({ ...feed })),
  ...TELUGU_FEEDS.map(feed => ({ ...feed })),
  ...ADDITIONAL_FEEDS.map(feed => ({ ...feed })),
  { name: "TechCrunch", url: "https://techcrunch.com/feed/" }
];

const FEED_STORAGE_KEY = "dailybrief.feeds.v1";
const CACHE_STORAGE_KEY = "dailybrief.cache.v2";
const THEME_STORAGE_KEY = "dailybrief.theme.v1";
const CACHE_TTL = 5 * 60 * 1000;
const REQUEST_TIMEOUT = 10 * 1000;
const PROXY_HEDGE_DELAYS = [0, 1200, 2800]; // Start fallbacks early within the 10-second per-feed limit.
const PAGE_SIZE = 24;

const LANGUAGE_STORAGE_KEY = "dailybrief.language.v1";
const TRANSLATION_CACHE_KEY = "dailybrief.translations.te.v1";
// Best-effort public endpoint used by Google's web translator; successful results are cached in this browser.
const TRANSLATION_ENDPOINT = "https://translate.googleapis.com/translate_a/single";
const UI_TEXT = {"en":{"documentTitle":"Daily Brief — RSS News Reader","homeLabel":"Daily Brief home","searchLabel":"Search titles and summaries","searchPlaceholder":"Search the headlines…","refreshFeeds":"Refresh feeds","switchToTelugu":"Switch language to Telugu","switchToEnglish":"Switch language to English","switchToDark":"Switch to dark mode","switchToLight":"Switch to light mode","editionPrefix":"YOUR DAILY EDITION","welcomeLead":"A little more","welcomeEm":"informed.","welcomeNote":"The stories worth your attention, gathered from the sources you trust.","stampTop":"A CLEARER VIEW","stampBottom":"YOUR NEWS, YOUR WAY","newsroom":"YOUR NEWSROOM","latestStories":"Latest stories","ready":"Ready when you are","checking":"Checking your sources…","filterBySource":"Filter by source","newsSources":"News sources","manageFeeds":"Manage news feeds","manageSources":"Manage your sources","managerIntro":"Add any RSS or Atom feed. Your source list stays in this browser.","feedUrlLabel":"RSS or Atom feed URL","feedUrlPlaceholder":"Paste an RSS or Atom feed URL","addSource":"Add source","newsStories":"News stories","footerCalm":"A calmer way to keep up.","autoRefresh":"Feeds refresh automatically every 5 minutes","allStories":"All stories","sourceOne":"{count} source","sourceMany":"{count} sources","noSources":"No sources yet. Add a feed URL above to get started.","removeSource":"Remove {name}","updated":"Updated {time}","oneFeedFailed":"{name} couldn't be reached.","manyFeedsFailed":"{count} sources couldn't be reached.","otherStoriesShown":"Other available stories are shown","savedStoriesShown":"along with saved stories for unavailable sources","lastError":"Last error:","noSourcesTitle":"Your newsroom starts here","noSourcesDescription":"Add an RSS or Atom feed above to bring your favorite sources together.","feedErrorTitle":"We couldn't reach your feeds","feedErrorDescription":"Check your connection or try again in a moment. Your feed list is saved in this browser.","tryAgain":"Try again","noMatchesTitle":"No stories match","noMatchesDescription":"Try a different search or choose another source.","nothingNewTitle":"Nothing new just yet","nothingNewDescription":"There are no stories in these feeds right now. Try refreshing in a little while.","refreshNow":"Refresh feeds","translating":"Translating…","untitledStory":"Untitled story","openStoryHint":"Open the story to read the full article.","readStory":"Read story","timeUnknown":"Time unknown","invalidFeedUrl":"Use a web feed URL that starts with http:// or https://.","invalidFeed":"Enter a valid RSS or Atom feed URL.","duplicateFeed":"That feed is already in your sources.","translatedNote":"Machine translated to Telugu","translationPartial":"Some text remains in its original language."},"te":{"documentTitle":"డైలీ బ్రీఫ్ — వార్తల పాఠకుడు","homeLabel":"డైలీ బ్రీఫ్ హోమ్","searchLabel":"శీర్షికలు, సారాంశాల్లో వెతకండి","searchPlaceholder":"వార్తల్లో వెతకండి…","refreshFeeds":"వార్తలను మళ్లీ పొందండి","switchToTelugu":"భాషను తెలుగుకు మార్చండి","switchToEnglish":"భాషను ఇంగ్లీష్‌కు మార్చండి","switchToDark":"డార్క్ మోడ్‌కు మార్చండి","switchToLight":"లైట్ మోడ్‌కు మార్చండి","editionPrefix":"ఈరోజు వార్తల సంచిక","welcomeLead":"మరింత","welcomeEm":"అవగాహనతో.","welcomeNote":"మీరు నమ్మే వార్తా మూలాల నుంచి ముఖ్యమైన కథనాలు—ఒకే చోట.","stampTop":"స్పష్టమైన దృక్కోణం","stampBottom":"మీ వార్తలు, మీ ఇష్టం","newsroom":"మీ వార్తా గది","latestStories":"తాజా వార్తలు","ready":"తాజా వార్తల కోసం సిద్ధంగా ఉంది","checking":"మీ వార్తా మూలాలను చూస్తున్నాం…","filterBySource":"వార్తా మూలం ద్వారా వడపోసి","newsSources":"వార్తా మూలాలు","manageFeeds":"వార్తా ఫీడ్‌లను నిర్వహించండి","manageSources":"మీ వార్తా మూలాలను నిర్వహించండి","managerIntro":"ఏదైనా RSS లేదా Atom ఫీడ్‌ను జోడించండి. మీ మూలాల జాబితా ఈ బ్రౌజర్‌లో సేవ్ అవుతుంది.","feedUrlLabel":"RSS లేదా Atom ఫీడ్ URL","feedUrlPlaceholder":"RSS లేదా Atom ఫీడ్ URLను ఇక్కడ అతికించండి","addSource":"మూలాన్ని జోడించండి","newsStories":"వార్తా కథనాలు","footerCalm":"ప్రశాంతంగా వార్తలు తెలుసుకోండి.","autoRefresh":"ఫీడ్‌లు ప్రతి 5 నిమిషాలకు ఆటోమేటిక్‌గా అప్‌డేట్ అవుతాయి","allStories":"అన్ని వార్తలు","sourceOne":"{count} మూలం","sourceMany":"{count} మూలాలు","noSources":"ఇంకా వార్తా మూలాలు లేవు. ప్రారంభించడానికి పైన ఫీడ్ URLను జోడించండి.","removeSource":"{name}ను తొలగించండి","updated":"{time} అప్‌డేట్ అయ్యింది","oneFeedFailed":"{name} వార్తా మూలాన్ని చేరుకోలేకపోయాం.","manyFeedsFailed":"{count} వార్తా మూలాలను చేరుకోలేకపోయాం.","otherStoriesShown":"అందుబాటులో ఉన్న ఇతర వార్తలను చూపిస్తున్నాం","savedStoriesShown":"చేరుకోలేని మూలాల కోసం సేవ్ చేసిన వార్తలతో సహా","lastError":"చివరి లోపం:","noSourcesTitle":"మీ వార్తా గది ఇక్కడ మొదలవుతుంది","noSourcesDescription":"మీకు ఇష్టమైన మూలాల వార్తలను ఒకచోట చూడటానికి పైన RSS లేదా Atom ఫీడ్‌ను జోడించండి.","feedErrorTitle":"మీ వార్తా మూలాలను చేరుకోలేకపోయాం","feedErrorDescription":"మీ ఇంటర్నెట్‌ను తనిఖీ చేసి మళ్లీ ప్రయత్నించండి. మీ ఫీడ్‌ల జాబితా ఈ బ్రౌజర్‌లో సేవ్ అయింది.","tryAgain":"మళ్లీ ప్రయత్నించండి","noMatchesTitle":"వార్తలు దొరకలేదు","noMatchesDescription":"వేరే పదంతో వెతకండి లేదా మరో వార్తా మూలాన్ని ఎంచుకోండి.","nothingNewTitle":"ఇప్పుడే కొత్త వార్తలు లేవు","nothingNewDescription":"ప్రస్తుతం ఈ ఫీడ్‌లలో వార్తలు లేవు. కొద్దిసేపటి తర్వాత మళ్లీ చూడండి.","refreshNow":"వార్తలను మళ్లీ పొందండి","translating":"తెలుగులోకి అనువదిస్తున్నాం…","untitledStory":"శీర్షిక లేదు","openStoryHint":"పూర్తి కథనాన్ని చదవడానికి తెరవండి.","readStory":"కథనాన్ని చదవండి","timeUnknown":"సమయం తెలియదు","invalidFeedUrl":"http:// లేదా https://తో ప్రారంభమయ్యే RSS లేదా Atom ఫీడ్ URL ఇవ్వండి.","invalidFeed":"చెల్లుబాటు అయ్యే RSS లేదా Atom ఫీడ్ URLను ఇవ్వండి.","duplicateFeed":"ఈ ఫీడ్ ఇప్పటికే మీ వార్తా మూలాల్లో ఉంది.","translatedNote":"తెలుగులోకి ఆటోమేటిక్ అనువాదం","translationPartial":"కొంత సమాచారం అసలు భాషలోనే ఉంది."}};
let currentLanguage = "en";
const translationQueue = [];
const translationPromises = new Map();
let activeTranslations = 0;
let translationCache = {};


const elements = {
  todayLabel: document.getElementById("today-label"),
  search: document.getElementById("search-input"),
  refresh: document.getElementById("refresh-button"),
  theme: document.getElementById("theme-button"),
  language: document.getElementById("language-button"),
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

    // Remove requested sources once, add new feeds, and preserve custom sources.
    if (localStorage.getItem(FEED_MIGRATION_KEY) !== "done") {
      const removedNames = new Set([
        "hacker news", "abp desam", "abp desam (telugu)", "india today",
        "pti news", "ians live", "indian stock market news", "business standard markets", "imd weather alerts"
      ]);
      const removedUrls = [
        HACKER_NEWS_URL,
        "https://telugu.abplive.com/news/feed",
        "https://www.indiatoday.in/rss/1206514",
        "https://news.google.com/rss/search?q=site%3Aptinews.com&hl=en-IN&gl=IN&ceid=IN%3Aen",
        "https://news.google.com/rss/search?q=site%3Aianslive.in&hl=en-IN&gl=IN&ceid=IN%3Aen",
        "https://news.google.com/rss/search?q=India%20stock%20market%20NSE%20BSE&hl=en-IN&gl=IN&ceid=IN%3Aen",
        "https://www.business-standard.com/rss/markets-106.rss",
        "https://mausam.imd.gov.in/imd_latest/contents/dist_nowcast_rss.php"
      ].map(normalizeLink);
      feeds = feeds.filter(feed =>
        !removedNames.has(feed.name.trim().toLowerCase()) &&
        !removedUrls.includes(normalizeLink(feed.url))
      );
      for (const feed of [...INDIAN_FEEDS, ...TELUGU_FEEDS, ...ADDITIONAL_FEEDS]) {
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

function currentLocale() {
  return currentLanguage === "te" ? "te-IN" : undefined;
}

function t(key, values = {}) {
  let text = UI_TEXT[currentLanguage]?.[key] || UI_TEXT.en[key] || key;
  for (const [name, value] of Object.entries(values)) text = text.split("{" + name + "}").join(String(value));
  return text;
}

function readLanguage() {
  try { return localStorage.getItem(LANGUAGE_STORAGE_KEY) === "te" ? "te" : "en"; }
  catch { return "en"; }
}

function applyStaticTranslations() {
  document.documentElement.lang = currentLanguage;
  document.title = t("documentTitle");
  document.querySelectorAll("[data-i18n]").forEach(node => { node.textContent = t(node.dataset.i18n); });
  document.querySelectorAll("[data-i18n-placeholder]").forEach(node => { node.placeholder = t(node.dataset.i18nPlaceholder); });
  document.querySelectorAll("[data-i18n-aria]").forEach(node => { node.setAttribute("aria-label", t(node.dataset.i18nAria)); });
  document.querySelectorAll("[data-i18n-title]").forEach(node => {
    if (node.tagName !== "TITLE") node.title = t(node.dataset.i18nTitle);
  });
  elements.language.textContent = currentLanguage === "te" ? "English" : "తెలుగు";
  elements.language.setAttribute("aria-label", t(currentLanguage === "te" ? "switchToEnglish" : "switchToTelugu"));
  elements.language.title = t(currentLanguage === "te" ? "switchToEnglish" : "switchToTelugu");
}

function readTranslationCache() {
  try {
    const parsed = JSON.parse(localStorage.getItem(TRANSLATION_CACHE_KEY) || "{}");
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch { return {}; }
}

function saveTranslationCache() {
  try {
    translationCache = Object.fromEntries(Object.entries(translationCache).slice(-300));
    localStorage.setItem(TRANSLATION_CACHE_KEY, JSON.stringify(translationCache));
  } catch { /* Translations remain available for this page view if storage is unavailable. */ }
}

function queueTranslation(text) {
  return new Promise((resolve, reject) => {
    translationQueue.push({ text, resolve, reject });
    processTranslationQueue();
  });
}

function processTranslationQueue() {
  while (activeTranslations < 3 && translationQueue.length) {
    const job = translationQueue.shift();
    if (currentLanguage !== "te") {
      job.resolve(null);
      continue;
    }
    activeTranslations += 1;
    const endpoint = new URL(TRANSLATION_ENDPOINT);
    endpoint.searchParams.set("client", "gtx");
    endpoint.searchParams.set("sl", "auto");
    endpoint.searchParams.set("tl", "te");
    endpoint.searchParams.set("dt", "t");
    endpoint.searchParams.set("q", job.text);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 9000);
    fetch(endpoint.href, { signal: controller.signal, cache: "force-cache", credentials: "omit" })
      .then(response => {
        if (!response.ok) throw new Error("Translation service returned HTTP " + response.status + ".");
        return response.json();
      })
      .then(payload => {
        const translated = Array.isArray(payload?.[0])
          ? payload[0].map(part => Array.isArray(part) ? part[0] || "" : "").join("").trim()
          : "";
        if (!translated) throw new Error("Translation service returned no text.");
        job.resolve(translated);
      })
      .catch(job.reject)
      .finally(() => {
        window.clearTimeout(timeoutId);
        activeTranslations -= 1;
        processTranslationQueue();
      });
  }
}

function getTranslatedText(value) {
  const original = String(value || "").trim();
  if (!original || currentLanguage !== "te") return Promise.resolve({ value: original, translated: false });
  if (Object.prototype.hasOwnProperty.call(translationCache, original)) {
    return Promise.resolve({ value: translationCache[original], translated: true });
  }
  if (translationPromises.has(original)) return translationPromises.get(original);
  const promise = queueTranslation(original)
    .then(translated => {
      if (!translated) return { value: original, translated: false };
      translationCache[original] = translated;
      saveTranslationCache();
      return { value: translated, translated: true };
    })
    .catch(() => ({ value: original, translated: false }))
    .finally(() => translationPromises.delete(original));
  translationPromises.set(original, promise);
  return promise;
}

function setTheme(theme) {
  const dark = theme === "dark";
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  elements.theme.querySelector(".theme-glyph").textContent = dark ? "☀" : "☾";
  const label = t(dark ? "switchToLight" : "switchToDark");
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
  const today = new Intl.DateTimeFormat(currentLocale(), { weekday: "long", month: "long", day: "numeric" }).format(new Date());
  elements.todayLabel.textContent = `${t("editionPrefix")} · ${currentLanguage === "en" ? today.toUpperCase() : today}`;
}

function normalizeFeedUrl(raw) {
  const parsed = new URL(raw);
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") throw new Error(t("invalidFeedUrl"));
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
  elements.chips.append(makeChip("all", t("allStories"), allCount));
  for (const feed of state.feeds) {
    elements.chips.append(makeChip(feed.url, feed.name, countItemsForFilter(feed.url)));
  }

  clearChildren(elements.sourceList);
  elements.managerCount.textContent = t(state.feeds.length === 1 ? "sourceOne" : "sourceMany", { count: state.feeds.length });
  if (state.feeds.length === 0) {
    const empty = makeElement("li", "source-list-empty", t("noSources"));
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
    remove.setAttribute("aria-label", t("removeSource", { name: feed.name }));
    remove.title = t("removeSource", { name: feed.name });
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
    elements.updateNote.textContent = t("updated", { time: relativeTime(state.lastUpdated) });
  } else if (state.loading) {
    elements.updateNote.textContent = t("checking");
  } else {
    elements.updateNote.textContent = t("ready");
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
  const label = names.length === 1 ? t("oneFeedFailed", { name: names[0] }) : t("manyFeedsFailed", { count: names.length });
  const failedUrls = new Set(state.failedFeeds.map(feed => feed.url));
  const hasSavedStories = state.items.some(item => failedUrls.has(item.feedUrl));
  const errorRecord = state.feedErrors[0];
  const failedSource = state.feeds.find(feed => feed.url === errorRecord?.feedUrl)?.name;
  const detail = currentLanguage === "te" ? "" : errorRecord?.message;
  const sourceList = ` (${names.join(", ")})`;
  const errorDetail = detail ? ` ${t("lastError")} ${failedSource ? `${failedSource}: ` : ""}${detail}` : "";
  elements.warning.textContent = `${label}${sourceList}. ${t("otherStoriesShown")}${hasSavedStories ? ` ${t("savedStoriesShown")}` : ""}.${errorDetail}`;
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
      showState("＋", t("noSourcesTitle"), t("noSourcesDescription"));
    } else if (state.lastAttemptFailed && state.items.length === 0) {
      showState("↻", t("feedErrorTitle"), t("feedErrorDescription"), t("tryAgain"));
    } else if (hasFilters) {
      showState("⌕", t("noMatchesTitle"), t("noMatchesDescription"));
    } else {
      showState("✳", t("nothingNewTitle"), t("nothingNewDescription"), t("refreshNow"));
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
  if (item.date) time.title = new Date(item.date).toLocaleString(currentLocale());
  meta.append(time);

  const heading = makeElement("h3", "card-title");
  const originalTitle = item.title || t("untitledStory");
  const originalSummary = item.summary || t("openStoryHint");
  const titleNode = makeElement(item.link ? "a" : "span", "", currentLanguage === "te" ? t("translating") : originalTitle);
  if (item.link) {
    titleNode.href = item.link;
    titleNode.target = "_blank";
    titleNode.rel = "noopener noreferrer";
  }
  heading.append(titleNode);
  const summary = makeElement("p", "card-summary", currentLanguage === "te" ? t("translating") : originalSummary);
  const translationNote = currentLanguage === "te" ? makeElement("p", "translation-note", t("translating")) : null;
  body.append(meta, heading, summary);
  if (translationNote) body.append(translationNote);

  // Translate only displayed cards, using a small queue and a local cache to limit requests.
  if (currentLanguage === "te") {
    Promise.all([getTranslatedText(originalTitle), getTranslatedText(originalSummary)]).then(([translatedTitle, translatedSummary]) => {
      if (!article.isConnected || currentLanguage !== "te") return;
      titleNode.textContent = translatedTitle.value;
      summary.textContent = translatedSummary.value;
      translationNote.textContent = translatedTitle.translated && translatedSummary.translated
        ? t("translatedNote")
        : t("translationPartial");
    });
  }

  if (item.link) {
    const readLink = makeElement("a", "read-link");
    readLink.href = item.link;
    readLink.target = "_blank";
    readLink.rel = "noopener noreferrer";
    readLink.append(document.createTextNode(t("readStory") + " "), makeElement("span", "", "↗"));
    body.append(readLink);
  }

  article.append(frame, body);
  return article;
}

function relativeTime(value) {
  const timestamp = Date.parse(value || "");
  if (!Number.isFinite(timestamp)) return t("timeUnknown");
  const seconds = Math.round((timestamp - Date.now()) / 1000);
  const units = [
    [31536000, "year"], [2592000, "month"], [604800, "week"],
    [86400, "day"], [3600, "hour"], [60, "minute"]
  ];
  const formatter = new Intl.RelativeTimeFormat(currentLocale(), { numeric: "auto" });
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

  return new Promise((resolve, reject) => {
    const started = PROXIES.map(() => false);
    const controllers = new Set();
    const timers = new Set();
    let completed = 0;
    let settled = false;

    const clearPending = () => {
      for (const timer of timers) window.clearTimeout(timer);
      timers.clear();
      for (const controller of controllers) controller.abort();
      controllers.clear();
    };

    const finish = (callback, value) => {
      if (settled) return;
      settled = true;
      clearPending();
      callback(value);
    };

    const startNext = () => {
      const nextIndex = started.findIndex(wasStarted => !wasStarted);
      if (nextIndex >= 0) startAttempt(nextIndex);
    };

    const startAttempt = index => {
      if (settled || started[index]) return;
      const remaining = deadline - Date.now();
      if (remaining <= 0) return;

      started[index] = true;
      const controller = new AbortController();
      controllers.add(controller);

      fetch(PROXIES[index](feed.url), {
        signal: controller.signal,
        cache: "no-store",
        credentials: "omit"
      })
        .then(response => {
          if (!response.ok) throw new Error(`Proxy returned HTTP ${response.status}.`);
          return response.text();
        })
        .then(xmlText => parseFeed(xmlText, feed))
        .then(items => finish(resolve, items))
        .catch(error => {
          controllers.delete(controller);
          if (settled) return;

          lastError = error;
          completed += 1;
          if (completed >= PROXIES.length) {
            const message = Date.now() >= deadline ? "Feed timed out after 10 seconds." : "All proxies failed.";
            finish(reject, new Error(`${message} Last proxy error: ${lastError.message}`));
            return;
          }
          startNext();
        });
    };

    const schedule = (callback, delay) => {
      const timer = window.setTimeout(() => {
        timers.delete(timer);
        if (!settled) callback();
      }, delay);
      timers.add(timer);
    };

    for (let index = 1; index < PROXIES.length; index += 1) {
      schedule(() => startAttempt(index), PROXY_HEDGE_DELAYS[index] ?? index * 1200);
    }

    schedule(() => {
      lastError = new Error("Proxy requests exceeded their shared deadline.");
      finish(reject, new Error(`Feed timed out after 10 seconds. Last proxy error: ${lastError.message}`));
    }, REQUEST_TIMEOUT);

    startAttempt(0);
  });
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
    elements.formMessage.textContent = error.message || t("invalidFeed");
    return;
  }
  if (state.feeds.some(feed => feed.url === url)) {
    elements.formMessage.textContent = t("duplicateFeed");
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
elements.language.addEventListener("click", () => {
  currentLanguage = currentLanguage === "te" ? "en" : "te";
  try { localStorage.setItem(LANGUAGE_STORAGE_KEY, currentLanguage); } catch { /* Language still applies for this page view. */ }
  applyStaticTranslations();
  setTodayLabel();
  setTheme(document.documentElement.dataset.theme || "light");
  render();
  processTranslationQueue();
});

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
  currentLanguage = readLanguage();
  translationCache = readTranslationCache();
  applyStaticTranslations();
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

