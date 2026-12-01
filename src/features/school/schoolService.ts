import { supabase } from "../../services/supabase";
import {
  listDemoSchool,
  saveDemoSchool,
  readDemoSchool,
  removeDemoSchool,
} from "./demoStore";
import { fetchSchoolBytes } from "./fileIO";
import {
  SchoolReport,
  PickedSchoolFile,
  schoolBucket,
  schoolFields,
  schoolFileDetails,
} from "./schoolModel";

export async function listSchoolReports(childId: string, demo: boolean) {
  if (demo)
    return (await listDemoSchool(childId)).sort((a, b) =>
      b.created_at.localeCompare(a.created_at),
    );
  if (!supabase) throw Error("Serviço não configurado.");
  const { data, error } = await supabase
    .from("school_reports")
    .select("*")
    .eq("child_id", childId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data as SchoolReport[];
}
export async function uploadSchoolReport(
  childId: string,
  school: string,
  period: string,
  file: PickedSchoolFile,
  demo: boolean,
) {
  const fields = {
    ...schoolFields(school, period),
    ...schoolFileDetails(file),
    child_id: childId,
  };
  if (demo) {
    const report: SchoolReport = {
      ...fields,
      id: `demo-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      guardian_id: "demo-parent",
      object_path: "",
      status: "ready",
      created_at: new Date().toISOString(),
    };
    await saveDemoSchool(report, file.bytes);
    return;
  }
  if (!supabase) throw Error("Serviço não configurado.");
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) throw Error("Entre novamente para enviar o boletim.");
  const { data, error } = await supabase
    .from("school_reports")
    .insert({ ...fields, guardian_id: user.id })
    .select()
    .single();
  if (error) throw error;
  const report = data as SchoolReport;
  const uploaded = await supabase.storage
    .from(schoolBucket)
    .upload(report.object_path, file.bytes, {
      contentType: report.mime_type,
      upsert: false,
    });
  if (uploaded.error) {
    await supabase.from("school_reports").delete().eq("id", report.id);
    throw uploaded.error;
  }
  const ready = await supabase
    .from("school_reports")
    .update({ status: "ready" })
    .eq("id", report.id)
    .select("id")
    .single();
  if (ready.error) {
    // Keep a pending record visible only to the owner so a retry/removal can clean it up.
    throw Error(
      "Não foi possível concluir o envio. Atualize a lista e remova o envio pendente antes de tentar novamente.",
    );
  }
}
export async function schoolReportBytes(report: SchoolReport, demo: boolean) {
  let bytes: ArrayBuffer;
  if (demo) bytes = await readDemoSchool(report);
  else {
    if (!supabase) throw Error("Serviço não configurado.");
    const { data, error } = await supabase.storage
      .from(schoolBucket)
      .createSignedUrl(report.object_path, 60);
    if (error || !data?.signedUrl)
      throw error || Error("Não foi possível autorizar este arquivo.");
    bytes = await fetchSchoolBytes(data.signedUrl);
  }
  if (
    schoolFileDetails({ name: report.file_name, bytes }).mime_type !==
    report.mime_type
  )
    throw Error("Não foi possível validar o formato deste arquivo.");
  return bytes;
}
export async function removeSchoolReport(report: SchoolReport, demo: boolean) {
  if (demo) return removeDemoSchool(report);
  if (!supabase) throw Error("Serviço não configurado.");
  const removed = await supabase.storage
    .from(schoolBucket)
    .remove([report.object_path]);
  if (removed.error) throw removed.error;
  const { error } = await supabase
    .from("school_reports")
    .delete()
    .eq("id", report.id);
  if (error) throw error;
}
