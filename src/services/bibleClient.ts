import { bibleBooks, BibleBookId } from "../data/bibleBooks";
export const bibleEdition = {
  id: "bpm",
  name: "Bíblia Portuguesa Mundial",
  language: "Português (Brasil)",
  license: "Domínio público (informado pelo provedor)",
  source: "https://bible-api.com",
} as const;
export type BibleReference = {
  bookId: BibleBookId;
  chapter: number;
  verseStart?: number;
  verseEnd?: number;
};
export type BibleVerse = {
  book_id: string;
  book: string;
  chapter: number;
  verse: number;
  text: string;
};
export type BiblePassage = {
  verses: BibleVerse[];
  reference: string;
  sourceUrl: string;
  cached: boolean;
  savedAt: number;
};
type Storage = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<unknown>;
};
type Options = {
  storage?: Storage;
  fetcher?: typeof fetch;
  now?: () => number;
  timeoutMs?: number;
};
type Entry = { verses: BibleVerse[]; savedAt: number };
const CACHE_KEY = "powerkids-bible-bpm-v1";
const TTL = 24 * 60 * 60 * 1000;
export function validateReference(ref: BibleReference) {
  const book = bibleBooks.find((b) => b.id === ref.bookId);
  if (
    !book ||
    !Number.isInteger(ref.chapter) ||
    ref.chapter < 1 ||
    ref.chapter > book.chapters
  )
    throw Error("Escolha um livro e um capítulo válidos.");
  if (ref.verseEnd !== undefined && ref.verseStart === undefined)
    throw Error("Informe o primeiro versículo.");
  for (const n of [ref.verseStart, ref.verseEnd])
    if (n !== undefined && (!Number.isInteger(n) || n < 1 || n > 200))
      throw Error("Informe versículos válidos.");
  if (
    ref.verseStart !== undefined &&
    ref.verseEnd !== undefined &&
    ref.verseEnd < ref.verseStart
  )
    throw Error("O último versículo deve vir depois do primeiro.");
  return book;
}
export function parseBibleChapter(
  value: unknown,
  ref: BibleReference,
): BibleVerse[] {
  const body = value as {
    translation?: { identifier?: string };
    verses?: unknown;
  };
  if (
    !body ||
    body.translation?.identifier !== bibleEdition.id ||
    !Array.isArray(body.verses) ||
    !body.verses.length ||
    body.verses.length > 200
  )
    throw Error("A API não retornou a tradução esperada.");
  let previous = 0;
  return body.verses.map((item) => {
    if (!item || typeof item !== "object")
      throw Error("O texto retornado pela API não pôde ser validado.");
    const v = item as BibleVerse;
    if (
      v.book_id !== ref.bookId ||
      v.chapter !== ref.chapter ||
      !Number.isInteger(v.verse) ||
      v.verse <= previous ||
      typeof v.text !== "string" ||
      !v.text.trim() ||
      v.text.length > 10000
    )
      throw Error("O texto retornado pela API não pôde ser validado.");
    previous = v.verse;
    return { ...v, text: v.text.trim() };
  });
}
export function createBibleClient({
  storage,
  fetcher = fetch,
  now = Date.now,
  timeoutMs = 10000,
}: Options = {}) {
  const memory = new Map<string, Entry>();
  const pending = new Map<string, Promise<Entry>>();
  let loaded = false;
  let loadTask: Promise<void> | undefined;
  let saveTask = Promise.resolve();
  async function load() {
    if (loaded) return;
    if (!loadTask)
      loadTask = (async () => {
        try {
          const raw = await storage?.getItem(CACHE_KEY);
          if (raw) {
            const items = JSON.parse(raw) as unknown;
            if (Array.isArray(items))
              for (const item of items.slice(0, 12)) {
                try {
                  const [key, entry] = item;
                  const [bookId, chapter] = key.split(":");
                  const ref = {
                    bookId,
                    chapter: Number(chapter),
                  } as BibleReference;
                  validateReference(ref);
                  if (
                    typeof entry.savedAt === "number" &&
                    Number.isFinite(entry.savedAt) &&
                    entry.savedAt <= now()
                  )
                    memory.set(key, {
                      savedAt: entry.savedAt,
                      verses: parseBibleChapter(
                        {
                          translation: { identifier: bibleEdition.id },
                          verses: entry.verses,
                        },
                        ref,
                      ),
                    });
                } catch {}
              }
          }
        } catch {
        } finally {
          loaded = true;
        }
      })();
    await loadTask;
  }
  async function persist() {
    const entries = [...memory.entries()]
      .sort((a, b) => b[1].savedAt - a[1].savedAt)
      .slice(0, 12);
    memory.clear();
    for (const [k, v] of entries) memory.set(k, v);
    saveTask = saveTask.then(async () => {
      try {
        await storage?.setItem(CACHE_KEY, JSON.stringify(entries));
      } catch {}
    });
    await saveTask;
  }
  async function request(ref: BibleReference): Promise<Entry> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetcher(
        `${bibleEdition.source}/data/${bibleEdition.id}/${ref.bookId}/${ref.chapter}`,
        {
          signal: controller.signal,
          headers: { Accept: "application/json" },
          referrerPolicy: "no-referrer",
        },
      );
      if (response.status === 429)
        throw Error(
          "Muitas consultas em pouco tempo. Aguarde 30 segundos e tente novamente.",
        );
      if (!response.ok)
        throw Error(
          "Não foi possível buscar esta passagem. Tente novamente mais tarde.",
        );
      const entry = {
        verses: parseBibleChapter(await response.json(), ref),
        savedAt: now(),
      };
      memory.set(`${ref.bookId}:${ref.chapter}`, entry);
      await persist();
      return entry;
    } catch (error) {
      if (controller.signal.aborted)
        throw Error(
          "A consulta demorou demais. Confira sua conexão e tente novamente.",
        );
      if (error instanceof SyntaxError)
        throw Error(
          "A API retornou uma resposta inválida. Tente novamente mais tarde.",
        );
      if (error instanceof TypeError)
        throw Error(
          "Não foi possível conectar à Bíblia. Confira sua internet.",
        );
      throw error;
    } finally {
      clearTimeout(timer);
    }
  }
  return {
    async getPassage(
      ref: BibleReference,
      { refresh = false }: { refresh?: boolean } = {},
    ): Promise<BiblePassage> {
      const book = validateReference(ref);
      await load();
      const key = `${ref.bookId}:${ref.chapter}`;
      const old = memory.get(key);
      let entry = old;
      let cached = false;
      if (!old || now() - old.savedAt >= TTL || refresh) {
        try {
          if (!pending.has(key))
            pending.set(
              key,
              request(ref).finally(() => pending.delete(key)),
            );
          entry = await pending.get(key)!;
        } catch (error) {
          if (!old) throw error;
          entry = old;
          cached = true;
        }
      }
      if (!entry) throw Error("Passagem indisponível.");
      const end = ref.verseEnd ?? ref.verseStart;
      const verses = entry.verses.filter(
        (v) =>
          (ref.verseStart === undefined || v.verse >= ref.verseStart) &&
          (end === undefined || v.verse <= end),
      );
      if (
        !verses.length ||
        (ref.verseStart !== undefined &&
          !verses.some((v) => v.verse === ref.verseStart)) ||
        (end !== undefined && !verses.some((v) => v.verse === end)) ||
        (ref.verseStart !== undefined &&
          end !== undefined &&
          verses.length !== end - ref.verseStart + 1)
      )
        throw Error(
          "Os versículos solicitados não estão disponíveis neste capítulo.",
        );
      return {
        verses,
        reference: `${book.name} ${ref.chapter}${ref.verseStart ? ":" + ref.verseStart + (ref.verseEnd && ref.verseEnd !== ref.verseStart ? "-" + ref.verseEnd : "") : ""}`,
        sourceUrl: `${bibleEdition.source}/data/${bibleEdition.id}/${ref.bookId}/${ref.chapter}`,
        cached,
        savedAt: entry.savedAt,
      };
    },
  };
}
