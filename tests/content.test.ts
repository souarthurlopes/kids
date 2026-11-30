import { test } from "node:test";
import assert from "node:assert/strict";
import { cards, lessons, completionKey } from "../src/data/content";
import { mergeAttendance, validMeetingDate } from "../src/types/followUp";
test("CAA tem 21 cartões únicos, quatro categorias e texto falável", () => {
  assert.equal(cards.length, 21);
  assert.equal(new Set(cards.map((c) => c.id)).size, 21);
  assert.equal(new Set(cards.map((c) => c.category)).size, 4);
  assert.ok(cards.every((c) => c.label && c.emoji));
});
test("lições possuem resposta válida e acompanhamento individual", () => {
  for (const l of lessons)
    assert.ok(l.answer >= 0 && l.answer < l.options.length);
  assert.notEqual(
    completionKey("lia", "creation"),
    completionKey("noah", "creation"),
  );
});
test("presença rejeita datas impossíveis e corrige apenas o registro escolhido", () => {
  assert.equal(validMeetingDate("2024-02-30"), false);
  assert.equal(validMeetingDate("2999-01-01"), false);
  const a = {
    id: "1",
    child_id: "lia",
    class_id: "a",
    meeting_date: "2024-02-29",
    status: "present" as const,
  };
  const other = { ...a, id: "2", child_id: "noah" };
  const result = mergeAttendance([a, other], { ...a, status: "absent" });
  assert.equal(result.length, 2);
  assert.equal(result.find((r) => r.id === "2")?.status, "present");
});
