import type { Role, Child } from "../../data/content";
import type { Enrollment } from "../../types/lessons";

export const feelings = [
  { id: "happy", label: "Feliz", icon: "😊" },
  { id: "sad", label: "Triste", icon: "😢" },
  { id: "tired", label: "Cansado", icon: "😴" },
  { id: "worried", label: "Preocupado", icon: "😟" },
] as const;
export type Feeling = (typeof feelings)[number]["id"];
export type UpdateKind = "day" | "family";
type BaseUpdate = { id: string; child_id: string; created_at: string };
export type DayUpdate = BaseUpdate & {
  kind: "day";
  mood: Feeling | null;
  body: string;
};
export type FamilyUpdate = BaseUpdate & {
  kind: "family";
  school_body: string;
  home_body: string;
};
export type ChildUpdate = DayUpdate | FamilyUpdate;
export function prepareDay(mood: Feeling | null, body: string) {
  if (mood !== null && !feelings.some((f) => f.id === mood))
    throw Error("Escolha um dos sentimentos disponíveis.");
  if (body.length > 1000)
    throw Error("Seu relato pode ter até 1.000 caracteres.");
  if (!mood && !body.trim())
    throw Error("Escolha como se sente ou escreva sobre o seu dia.");
  return { mood, body: body.trim() };
}
export function prepareFamily(school: string, home: string) {
  if (school.length > 2000 || home.length > 2000)
    throw Error("Use até 2.000 caracteres em cada campo.");
  if (!school.trim() && !home.trim())
    throw Error(
      "Escreva sobre a escola, sobre casa ou sobre os dois ambientes.",
    );
  return { school_body: school.trim(), home_body: home.trim() };
}
export function canReadUpdates(kind: UpdateKind, role: Role) {
  return role === "teacher" || (kind === "family" && role === "parent");
}
export function teacherChild(
  source: {
    role: Role;
    children: Child[];
    classes: { id: string }[];
    enrollments: Enrollment[];
  },
  childId: string,
  classId: string,
) {
  return source.role === "teacher" &&
    source.classes.some((c) => c.id === classId) &&
    source.enrollments.some(
      (e) => e.child_id === childId && e.class_id === classId,
    )
    ? source.children.find((c) => c.id === childId)
    : undefined;
}
export function updateDate(value: string) {
  return new Date(value).toLocaleString("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "America/Sao_Paulo",
  });
}
export function updateError(error: unknown) {
  if (
    error instanceof Error &&
    !("code" in error) &&
    /^(Escolha|Seu relato|Escreva|Use até|Não foi possível|Este espaço)/.test(
      error.message,
    )
  )
    return error.message;
  return "Não foi possível concluir. Confira sua conexão e se esta função foi habilitada pela administração.";
}
