import { bibleBooks } from "../data/bibleBooks";
import { BibleReference, validateReference } from "../services/bibleClient";
export type LessonPlan = {
  id: string;
  class_id: string;
  title: string;
  body: string;
  activity: string;
  scripture: BibleReference | null;
  published_at: string | null;
};
export type LessonInput = {
  classId: string;
  title: string;
  body: string;
  activity: string;
  reference: string;
  id?: string;
};
export type Enrollment = { child_id: string; class_id: string };
const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
export function parseLessonReference(value: string): BibleReference | null {
  if (!value.trim()) return null;
  const match = value
    .trim()
    .match(/^(.+?)\s+(\d+)(?::(\d+)(?:\s*[-–]\s*(\d+))?)?$/);
  const book =
    match && bibleBooks.find((b) => normalize(b.name) === normalize(match[1]));
  if (!match || !book)
    throw Error("Use uma referência como Lucas 10:25-37 ou Gênesis 1.");
  const ref: BibleReference = {
    bookId: book.id,
    chapter: Number(match[2]),
    ...(match[3] ? { verseStart: Number(match[3]) } : {}),
    ...(match[4] ? { verseEnd: Number(match[4]) } : {}),
  };
  validateReference(ref);
  return ref;
}
export function formatLessonReference(ref: BibleReference | null) {
  if (!ref) return "";
  return `${bibleBooks.find((b) => b.id === ref.bookId)?.name || ref.bookId} ${ref.chapter}${ref.verseStart ? ":" + ref.verseStart + (ref.verseEnd ? "-" + ref.verseEnd : "") : ""}`;
}
export function prepareLesson(input: LessonInput) {
  if (!input.classId || !input.title.trim() || !input.body.trim())
    throw Error("Escolha uma turma e preencha o título e o texto da lição.");
  if (
    input.title.length > 120 ||
    input.body.length > 20000 ||
    input.activity.length > 2000
  )
    throw Error(
      "Limites: título 120, texto 20.000 e atividade 2.000 caracteres.",
    );
  return {
    class_id: input.classId,
    title: input.title.trim(),
    body: input.body.trim(),
    activity: input.activity.trim(),
    scripture: parseLessonReference(input.reference),
  };
}
export function publishedForChild(
  plans: LessonPlan[],
  childId: string,
  enrollments: Enrollment[],
  demo: boolean,
) {
  return plans
    .filter(
      (p) =>
        !!p.published_at &&
        (demo
          ? p.class_id === "demo-class"
          : enrollments.some(
              (e) => e.child_id === childId && e.class_id === p.class_id,
            )),
    )
    .sort((a, b) => b.published_at!.localeCompare(a.published_at!));
}
export function normalizePlan(
  plan: Partial<LessonPlan> & {
    id: string;
    class_id: string;
    title: string;
    body: string;
  },
): LessonPlan {
  return {
    ...plan,
    activity: plan.activity || "",
    scripture: plan.scripture || null,
    published_at: plan.published_at || null,
  };
}
