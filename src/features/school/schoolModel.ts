import type { Child, Role } from "../../data/content";
import type { Enrollment } from "../../types/lessons";

export const schoolBucket = "school-reports";
export const maxSchoolBytes = 10 * 1024 * 1024;
export type SchoolMime = "application/pdf" | "image/jpeg" | "image/png";
export type SchoolReport = {
  id: string;
  child_id: string;
  guardian_id: string;
  school_name: string;
  period_label: string;
  file_name: string;
  mime_type: SchoolMime;
  size_bytes: number;
  object_path: string;
  status: "pending" | "ready";
  created_at: string;
};
export type PickedSchoolFile = { name: string; bytes: ArrayBuffer };
export function schoolChild(
  source: {
    role: Role;
    children: Child[];
    classes: { id: string }[];
    enrollments: Enrollment[];
  },
  childId: string,
  classId?: string,
) {
  if (source.role === "child") return undefined;
  const child = source.children.find((c) => c.id === childId);
  if (
    source.role === "teacher" &&
    (!classId ||
      !source.classes.some((c) => c.id === classId) ||
      !source.enrollments.some(
        (e) => e.child_id === childId && e.class_id === classId,
      ))
  )
    return undefined;
  return child;
}
export function schoolFileDetails(file: PickedSchoolFile) {
  const bytes = new Uint8Array(file.bytes);
  if (!bytes.length || bytes.length > maxSchoolBytes)
    throw Error("Escolha um arquivo de até 10 MB.");
  let mime: SchoolMime;
  if ([37, 80, 68, 70, 45].every((v, i) => bytes[i] === v))
    mime = "application/pdf";
  else if ([137, 80, 78, 71, 13, 10, 26, 10].every((v, i) => bytes[i] === v))
    mime = "image/png";
  else if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255)
    mime = "image/jpeg";
  else throw Error("Formato não reconhecido. Envie PDF, JPG ou PNG.");
  const stem =
    (file.name.split(/[\\/]/).pop() || "boletim")
      .replace(/[\u0000-\u001f\u007f]/g, "")
      .replace(/\.[^.]*$/, "")
      .trim()
      .slice(0, 160) || "boletim";
  return {
    file_name: stem + schoolExtension(mime),
    mime_type: mime,
    size_bytes: bytes.length,
  };
}
export const schoolExtension = (mime: SchoolMime) =>
  mime === "application/pdf" ? ".pdf" : mime === "image/png" ? ".png" : ".jpg";
export function schoolFields(school: string, period: string) {
  if (!period.trim() || period.trim().length > 80)
    throw Error("Informe o período escolar, com até 80 caracteres.");
  if (school.trim().length > 120)
    throw Error("O nome da escola deve ter até 120 caracteres.");
  return { school_name: school.trim(), period_label: period.trim() };
}
export function schoolError(error: unknown) {
  if (
    error instanceof Error &&
    !("code" in error) &&
    /^(Escolha|Formato|Informe|O nome|Não foi possível|O compartilhamento)/.test(
      error.message,
    )
  )
    return error.message;
  return "Não foi possível acessar os boletins. Confira sua conexão e a configuração do serviço.";
}
