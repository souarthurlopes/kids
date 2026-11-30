import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createBibleClient,
  parseBibleChapter,
  validateReference,
  BibleReference,
} from "../src/services/bibleClient";
const ref: BibleReference = {
  bookId: "LUK",
  chapter: 10,
  verseStart: 25,
  verseEnd: 37,
};
const payload = (chapter = 10) => ({
  translation: { identifier: "bpm" },
  verses: Array.from({ length: 40 }, (_, i) => ({
    book_id: "LUK",
    book: "Lucas",
    chapter,
    verse: i + 1,
    text: `Texto de teste ${i + 1}.`,
  })),
});
const ok = (value = payload()) =>
  new Response(JSON.stringify(value), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
test("valida referência antes de chamar a API e não aceita intervalos invertidos", async () => {
  let calls = 0;
  const client = createBibleClient({
    fetcher: async () => {
      calls++;
      return ok();
    },
  });
  await assert.rejects(client.getPassage({ ...ref, chapter: 25 }));
  assert.throws(() => validateReference({ ...ref, verseEnd: 2 }));
  assert.equal(calls, 0);
});
test("resposta de outro capítulo ou tradução é rejeitada", () => {
  assert.throws(() => parseBibleChapter(payload(11), ref));
  assert.throws(() =>
    parseBibleChapter(
      { ...payload(), translation: { identifier: "web" } },
      ref,
    ),
  );
  assert.throws(() =>
    parseBibleChapter(
      { translation: { identifier: "bpm" }, verses: [null] },
      ref,
    ),
  );
});
test("recorta apenas o intervalo, deduplica consultas e não inventa versículos ausentes", async () => {
  let calls = 0;
  const client = createBibleClient({
    fetcher: async () => {
      calls++;
      return ok();
    },
  });
  const [a, b] = await Promise.all([
    client.getPassage(ref),
    client.getPassage(ref),
  ]);
  assert.equal(calls, 1);
  assert.equal(a.reference, "Lucas 10:25-37");
  assert.equal(a.verses.length, 13);
  assert.deepEqual(a, b);
  assert.equal(a.verses[0].verse, 25);
  await assert.rejects(
    client.getPassage({ ...ref, verseEnd: 41 }),
    /não estão disponíveis/,
  );
  assert.equal(calls, 1);
});
test("cache persistente mantém tradução e informa cópia antiga após falha da rede", async () => {
  let value: string | null = null;
  const storage = {
    getItem: async () => value,
    setItem: async (_k: string, v: string) => {
      value = v;
    },
  };
  const clock = 100000;
  await createBibleClient({
    storage,
    now: () => clock,
    fetcher: async () => ok(),
  }).getPassage(ref);
  const offline = createBibleClient({
    storage,
    now: () => clock + 86400001,
    fetcher: async () => {
      throw new TypeError("offline");
    },
  });
  const result = await offline.getPassage(ref);
  assert.equal(result.cached, true);
  assert.equal(result.savedAt, clock);
  assert.equal(result.verses.length, 13);
});
test("limite de consultas e tempo excedido geram mensagens claras sem texto fictício", async () => {
  const limited = createBibleClient({
    fetcher: async () => new Response("", { status: 429 }),
  });
  await assert.rejects(limited.getPassage(ref), /30 segundos/);
  const slow = createBibleClient({
    timeoutMs: 5,
    fetcher: (_url, options) =>
      new Promise((_resolve, reject) =>
        options?.signal?.addEventListener("abort", () =>
          reject(new Error("aborted")),
        ),
      ),
  });
  await assert.rejects(slow.getPassage(ref), /demorou demais/);
});

test("intervalo incompleto não é apresentado como passagem completa", async () => {
  const incomplete = payload();
  incomplete.verses = incomplete.verses.filter((v) => v.verse !== 30);
  const client = createBibleClient({ fetcher: async () => ok(incomplete) });
  await assert.rejects(client.getPassage(ref), /não estão disponíveis/);
});
