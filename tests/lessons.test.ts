import { test } from "node:test";
import assert from "node:assert/strict";
import {
  prepareLesson,
  parseLessonReference,
  publishedForChild,
  LessonPlan,
} from "../src/types/lessons";
const base: LessonPlan = {
  id: "one",
  class_id: "class-a",
  title: "Título de teste",
  body: "Texto de teste",
  activity: "",
  scripture: null,
  published_at: "2026-11-30T12:00:00Z",
};
test("rascunhos e outras turmas não aparecem para a criança", () => {
  const plans = [
    base,
    { ...base, id: "draft", published_at: null },
    { ...base, id: "other", class_id: "class-b" },
  ];
  assert.deepEqual(
    publishedForChild(
      plans,
      "lia",
      [
        { child_id: "lia", class_id: "class-a" },
        { child_id: "noah", class_id: "class-b" },
      ],
      false,
    ).map((p) => p.id),
    ["one"],
  );
  assert.deepEqual(publishedForChild(plans, "outsider", [], false), []);
});
test("valida publicação e referência sem exigir passagem bíblica", () => {
  assert.throws(() =>
    prepareLesson({
      classId: "",
      title: "",
      body: "",
      activity: "",
      reference: "",
    }),
  );
  assert.equal(
    prepareLesson({
      classId: "a",
      title: " Lição ",
      body: " Texto ",
      activity: "",
      reference: "",
    }).title,
    "Lição",
  );
  assert.deepEqual(parseLessonReference("Lucas 10:25-37"), {
    bookId: "LUK",
    chapter: 10,
    verseStart: 25,
    verseEnd: 37,
  });
  assert.equal(parseLessonReference(""), null);
  assert.throws(() => parseLessonReference("Lucas 99"));
});
