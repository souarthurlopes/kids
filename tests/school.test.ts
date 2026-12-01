import { test } from "node:test";
import assert from "node:assert/strict";
import {
  schoolChild,
  schoolFileDetails,
  schoolFields,
  maxSchoolBytes,
} from "../src/features/school/schoolModel";
import { classProgressForChild } from "../src/features/classroom/progress";
import { initialChildren } from "../src/data/content";

test("PDF/foto são identificados pelo conteúdo e nomes não podem criar caminhos", () => {
  const bytes = new TextEncoder().encode("%PDF-1.7\nfixture").buffer;
  const details = schoolFileDetails({ name: "../../escola.html", bytes });
  assert.equal(details.file_name, "escola.pdf");
  assert.equal(details.mime_type, "application/pdf");
  assert.throws(
    () =>
      schoolFileDetails({
        name: "falso.pdf",
        bytes: new TextEncoder().encode("<html>não é PDF</html>").buffer,
      }),
    /Formato/,
  );
  assert.throws(
    () =>
      schoolFileDetails({
        name: "grande.pdf",
        bytes: new ArrayBuffer(maxSchoolBytes + 1),
      }),
    /10 MB/,
  );
  assert.throws(() => schoolFields("Escola", " "), /período/);
  assert.deepEqual(schoolFields(" Escola ", " 1º bimestre de 2026 "), {
    school_name: "Escola",
    period_label: "1º bimestre de 2026",
  });
});
test("boletim escolar exige criança disponível e matrícula na turma do professor", () => {
  const source = {
    role: "teacher" as const,
    children: initialChildren,
    classes: [{ id: "class-a" }],
    enrollments: [{ child_id: "demo-lia", class_id: "class-a" }],
  };
  assert.equal(schoolChild(source, "demo-lia", "class-a")?.name, "Lia");
  assert.equal(schoolChild(source, "demo-noah", "class-a"), undefined);
  assert.equal(schoolChild(source, "demo-lia", "outra-instituicao"), undefined);
  assert.equal(
    schoolChild({ ...source, role: "child" }, "demo-lia", "class-a"),
    undefined,
  );
  assert.equal(
    schoolChild({ ...source, role: "parent" }, "nao-disponivel"),
    undefined,
  );
});
test("progresso do ministério é calculado por matrícula, sem confundir com boletim escolar", () => {
  const source = {
    children: initialChildren,
    enrollments: [{ child_id: "demo-lia", class_id: "a" }],
    lessonPlans: [
      {
        id: "one",
        class_id: "a",
        title: "Lição",
        body: "Texto",
        activity: "",
        scripture: null,
        published_at: "2026-01-01",
      },
      {
        id: "draft",
        class_id: "a",
        title: "Rascunho",
        body: "Texto",
        activity: "",
        scripture: null,
        published_at: null,
      },
    ],
    done: ["demo-lia:one", "demo-lia:family", "demo-noah:one"],
    attendance: [],
    demo: false,
  };
  const progress = classProgressForChild(source, "demo-lia", "a")!;
  assert.equal(progress.lessons.length, 1);
  assert.equal(progress.completed, 1);
  assert.equal(classProgressForChild(source, "demo-noah", "a"), null);
});
