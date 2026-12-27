import assert from "node:assert/strict";
import test from "node:test";

import {
  DictionaryError,
  lookupWord,
  normalizeDictionaryResponse,
  normalizeWord,
} from "../background.js";

const samplePayload = [
  {
    word: "serendipity",
    phonetics: [
      { text: "/ˌsɛ.ɹən.ˈdɪ.pɪ.ti/", audio: "//example.com/serendipity.mp3" },
    ],
    meanings: [
      {
        partOfSpeech: "noun",
        definitions: [
          {
            definition: "The occurrence of a fortunate discovery by accident.",
            example: "Meeting her was pure serendipity.",
            synonyms: ["chance", "luck"],
            antonyms: [],
          },
        ],
      },
    ],
    sourceUrls: ["https://en.wiktionary.org/wiki/serendipity"],
  },
];

function createStorage(initial = {}) {
  const data = structuredClone(initial);
  return {
    data,
    async get(key) {
      return { [key]: data[key] };
    },
    async set(values) {
      Object.assign(data, structuredClone(values));
    },
  };
}

function jsonResponse(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

test("normalizeWord accepts ordinary English word forms", () => {
  assert.equal(normalizeWord("  Serendipity  "), "serendipity");
  assert.equal(normalizeWord("MOTHER-IN-LAW"), "mother-in-law");
  assert.equal(normalizeWord("ROCK’S"), "rock's");
  assert.equal(normalizeWord("café"), "café");
});

test("normalizeWord rejects phrases, numbers, punctuation, and long input", () => {
  for (const value of ["", "two words", "hello!", "abc123", "a".repeat(46), null]) {
    assert.equal(normalizeWord(value), null);
  }
});

test("normalizeDictionaryResponse extracts a safe, compact definition", () => {
  const result = normalizeDictionaryResponse(samplePayload, "serendipity");

  assert.equal(result.word, "serendipity");
  assert.equal(result.phonetic, "/ˌsɛ.ɹən.ˈdɪ.pɪ.ti/");
  assert.equal(result.audio, "https://example.com/serendipity.mp3");
  assert.equal(result.meanings[0].partOfSpeech, "noun");
  assert.equal(result.meanings[0].definitions[0].example, "Meeting her was pure serendipity.");
  assert.deepEqual(result.meanings[0].definitions[0].synonyms, ["chance", "luck"]);
  assert.equal(result.sourceUrl, "https://en.wiktionary.org/wiki/serendipity");
});

test("normalizeDictionaryResponse tolerates missing optional fields", () => {
  const result = normalizeDictionaryResponse(
    [{ meanings: [{ definitions: [{ definition: "A test definition." }] }] }],
    "test",
  );

  assert.deepEqual(result, {
    word: "test",
    phonetic: null,
    audio: null,
    meanings: [
      {
        partOfSpeech: "meaning",
        definitions: [
          { definition: "A test definition.", example: null, synonyms: [], antonyms: [] },
        ],
      },
    ],
    sourceUrl: null,
  });
});

test("normalizeDictionaryResponse rejects responses without definitions", () => {
  assert.equal(normalizeDictionaryResponse([], "unknown"), null);
  assert.equal(normalizeDictionaryResponse({ title: "No Definitions Found" }, "unknown"), null);
});

test("lookupWord fetches, normalizes, and caches a definition", async () => {
  const storage = createStorage();
  let requests = 0;
  const fetchImpl = async () => {
    requests += 1;
    return jsonResponse(samplePayload);
  };

  const first = await lookupWord("Serendipity", { storage, fetchImpl });
  const second = await lookupWord("serendipity", {
    storage,
    fetchImpl: async () => {
      throw new Error("The cached lookup should not use the network");
    },
  });

  assert.equal(first.word, "serendipity");
  assert.deepEqual(second, first);
  assert.equal(requests, 1);
  assert.ok(storage.data.vocablyCache.entries.serendipity);
});

test("lookupWord uses an existing cached definition without fetch", async () => {
  const definition = normalizeDictionaryResponse(samplePayload, "serendipity");
  const storage = createStorage({
    vocablyCache: {
      entries: { serendipity: { definition, cachedAt: 1 } },
    },
  });

  const result = await lookupWord("serendipity", { storage });
  assert.deepEqual(result, definition);
});

test("lookupWord exposes a friendly not-found error", async () => {
  await assert.rejects(
    lookupWord("nonexistent", {
      storage: createStorage(),
      fetchImpl: async () => jsonResponse({ title: "No Definitions Found" }, 404),
    }),
    (error) => error instanceof DictionaryError && error.code === "NOT_FOUND",
  );
});

test("lookupWord exposes a friendly timeout error", async () => {
  const fetchImpl = async (_url, { signal }) =>
    new Promise((_resolve, reject) => {
      signal.addEventListener("abort", () => {
        reject(new DOMException("Aborted", "AbortError"));
      });
    });

  await assert.rejects(
    lookupWord("serendipity", {
      storage: createStorage(),
      fetchImpl,
      timeoutMs: 1,
    }),
    (error) => error instanceof DictionaryError && error.code === "TIMEOUT",
  );
});

test("lookupWord still returns a definition when cache writes fail", async () => {
  const storage = {
    async get() {
      throw new Error("Storage unavailable");
    },
    async set() {
      throw new Error("Storage unavailable");
    },
  };

  const result = await lookupWord("serendipity", {
    storage,
    fetchImpl: async () => jsonResponse(samplePayload),
  });
  assert.equal(result.word, "serendipity");
});

test("cache is bounded to 200 entries", async () => {
  const storage = createStorage();
  let timestamp = 0;

  for (let index = 0; index < 201; index += 1) {
    let value = index;
    let word = "";
    do {
      word = String.fromCharCode(97 + (value % 26)) + word;
      value = Math.floor(value / 26) - 1;
    } while (value >= 0);

    await lookupWord(word, {
      storage,
      now: () => ++timestamp,
      fetchImpl: async () => jsonResponse(samplePayload),
    });
  }

  const entries = storage.data.vocablyCache.entries;
  assert.equal(Object.keys(entries).length, 200);
  assert.equal(entries.a, undefined);
});
