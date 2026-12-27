const API_BASE_URL = "https://api.dictionaryapi.dev/api/v2/entries/en";
const CACHE_KEY = "vocablyCache";
const MAX_CACHE_ENTRIES = 200;
const REQUEST_TIMEOUT_MS = 10_000;

export class DictionaryError extends Error {
  constructor(code, message) {
    super(message);
    this.name = "DictionaryError";
    this.code = code;
  }
}

export function normalizeWord(input) {
  if (typeof input !== "string") return null;

  const word = input
    .trim()
    .toLocaleLowerCase("en")
    .replace(/[’‘‛′]/g, "'");

  if (
    word.length === 0 ||
    word.length > 45 ||
    !/^[\p{L}]+(?:['-][\p{L}]+)*$/u.test(word)
  ) {
    return null;
  }

  return word;
}

function cleanText(value) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function cleanStringList(values) {
  if (!Array.isArray(values)) return [];
  return values.map(cleanText).filter(Boolean).slice(0, 8);
}

function safeHttpsUrl(value) {
  const url = cleanText(value);
  if (!url) return null;

  try {
    const parsed = new URL(url, "https://dictionaryapi.dev");
    return parsed.protocol === "https:" ? parsed.href : null;
  } catch {
    return null;
  }
}

export function normalizeDictionaryResponse(payload, requestedWord) {
  if (!Array.isArray(payload)) return null;

  const entries = payload.filter(
    (entry) => entry && typeof entry === "object" && !Array.isArray(entry),
  );
  const meanings = [];

  for (const entry of entries) {
    if (!Array.isArray(entry.meanings)) continue;

    for (const meaning of entry.meanings) {
      if (!meaning || !Array.isArray(meaning.definitions)) continue;

      const definitions = meaning.definitions
        .map((definition) => {
          const text = cleanText(definition?.definition);
          if (!text) return null;

          return {
            definition: text,
            example: cleanText(definition.example),
            synonyms: cleanStringList(definition.synonyms),
            antonyms: cleanStringList(definition.antonyms),
          };
        })
        .filter(Boolean);

      if (definitions.length > 0) {
        meanings.push({
          partOfSpeech: cleanText(meaning.partOfSpeech) || "meaning",
          definitions,
        });
      }
    }
  }

  if (meanings.length === 0) return null;

  let phonetic = entries.map((entry) => cleanText(entry.phonetic)).find(Boolean) || null;
  let audio = null;

  for (const entry of entries) {
    if (!Array.isArray(entry.phonetics)) continue;

    for (const item of entry.phonetics) {
      if (!item || typeof item !== "object") continue;
      phonetic ||= cleanText(item.text);
      audio ||= safeHttpsUrl(item.audio);
    }
  }

  const sourceUrl = entries
    .flatMap((entry) => (Array.isArray(entry.sourceUrls) ? entry.sourceUrls : []))
    .map(safeHttpsUrl)
    .find(Boolean) || null;

  return {
    word: entries.map((entry) => cleanText(entry.word)).find(Boolean) || requestedWord,
    phonetic,
    audio,
    meanings,
    sourceUrl,
  };
}

async function getCachedDefinition(word, storage) {
  if (!storage) return null;

  try {
    const data = await storage.get(CACHE_KEY);
    return data[CACHE_KEY]?.entries?.[word]?.definition || null;
  } catch {
    // Cache failures should not prevent a network lookup.
    return null;
  }
}

async function cacheDefinition(word, definition, storage, now) {
  if (!storage) return;

  try {
    const data = await storage.get(CACHE_KEY);
    const entries = data[CACHE_KEY]?.entries || {};
    entries[word] = { definition, cachedAt: now() };

    const boundedEntries = Object.fromEntries(
      Object.entries(entries)
        .sort(([, a], [, b]) => b.cachedAt - a.cachedAt)
        .slice(0, MAX_CACHE_ENTRIES),
    );

    await storage.set({
      [CACHE_KEY]: { entries: boundedEntries },
    });
  } catch {
    // A definition is still useful when storage is unavailable or full.
  }
}

export async function lookupWord(input, options = {}) {
  const word = normalizeWord(input);
  if (!word) {
    throw new DictionaryError(
      "INVALID_WORD",
      "Select a single English word using letters, apostrophes, or hyphens.",
    );
  }

  const fetchImpl = options.fetchImpl || globalThis.fetch;
  const storage = options.storage ?? globalThis.chrome?.storage?.local;
  const now = options.now || Date.now;
  const timeoutMs = options.timeoutMs || REQUEST_TIMEOUT_MS;

  const cached = await getCachedDefinition(word, storage);
  if (cached) return cached;

  if (typeof fetchImpl !== "function") {
    throw new DictionaryError(
      "NETWORK_ERROR",
      "The dictionary is unavailable. Check your connection and try again.",
    );
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  let response;

  try {
    response = await fetchImpl(`${API_BASE_URL}/${encodeURIComponent(word)}`, {
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });
  } catch (error) {
    if (error?.name === "AbortError") {
      throw new DictionaryError(
        "TIMEOUT",
        "The dictionary took too long to respond. Please try again.",
      );
    }

    throw new DictionaryError(
      "NETWORK_ERROR",
      "Could not reach the dictionary. Check your connection and try again.",
    );
  } finally {
    clearTimeout(timeout);
  }

  if (response.status === 404) {
    throw new DictionaryError("NOT_FOUND", `No definition found for “${word}”.`);
  }

  if (response.status === 429) {
    throw new DictionaryError(
      "RATE_LIMIT",
      "The dictionary is busy right now. Please try again shortly.",
    );
  }

  if (!response.ok) {
    throw new DictionaryError(
      "SERVICE_ERROR",
      "The dictionary is temporarily unavailable. Please try again later.",
    );
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new DictionaryError(
      "SERVICE_ERROR",
      "The dictionary returned an unreadable response. Please try again later.",
    );
  }

  const definition = normalizeDictionaryResponse(payload, word);
  if (!definition) {
    throw new DictionaryError("NOT_FOUND", `No definition found for “${word}”.`);
  }

  await cacheDefinition(word, definition, storage, now);
  return definition;
}

if (globalThis.chrome?.runtime?.onMessage) {
  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type !== "LOOKUP_WORD") return false;

    lookupWord(message.word)
      .then((definition) => sendResponse({ ok: true, definition }))
      .catch((error) => {
        const knownError = error instanceof DictionaryError;
        sendResponse({
          ok: false,
          error: {
            code: knownError ? error.code : "UNKNOWN_ERROR",
            message: knownError
              ? error.message
              : "Something went wrong. Please try again.",
          },
        });
      });

    return true;
  });
}
