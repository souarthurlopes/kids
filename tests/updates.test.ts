import { test } from "node:test";
import assert from "node:assert/strict";
import {
  canReadUpdates,
  prepareDay,
  prepareFamily,
  teacherChild,
} from "../src/features/updates/updateModel";
import { initialChildren } from "../src/data/content";
test("relato infantil aceita sentimento, texto ou ambos sem exigir uma emoção", () => {
  assert.deepEqual(prepareDay("happy", ""), { mood: "happy", body: "" });
  assert.deepEqual(prepareDay(null, " Hoje brinquei. "), {
    mood: null,
    body: "Hoje brinquei.",
  });
  assert.throws(() => prepareDay(null, " \n"), /Escolha/);
  assert.throws(() => prepareDay(null, "x".repeat(1001)), /1.000/);
});
test("registros familiares separam casa e escola e permitem informar somente um ambiente", () => {
  assert.deepEqual(prepareFamily(" Fez uma amizade. ", ""), {
    school_body: "Fez uma amizade.",
    home_body: "",
  });
  assert.throws(() => prepareFamily(" ", " "), /Escreva/);
  assert.throws(() => prepareFamily("x".repeat(2001), ""), /2.000/);
});
test("somente professores consultam relatos infantis; pais também consultam os registros familiares", () => {
  assert.equal(canReadUpdates("day", "parent"), false);
  assert.equal(canReadUpdates("day", "child"), false);
  assert.equal(canReadUpdates("day", "teacher"), true);
  assert.equal(canReadUpdates("family", "parent"), true);
  const source = {
    role: "teacher" as const,
    children: initialChildren,
    classes: [{ id: "a" }],
    enrollments: [{ child_id: "demo-lia", class_id: "a" }],
  };
  assert.equal(teacherChild(source, "demo-lia", "a")?.name, "Lia");
  assert.equal(teacherChild(source, "demo-noah", "a"), undefined);
  assert.equal(teacherChild(source, "demo-lia", "externa"), undefined);
});
