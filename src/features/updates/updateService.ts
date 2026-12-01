import AsyncStorage from "@react-native-async-storage/async-storage";
import { supabase } from "../../services/supabase";
import type { Role } from "../../data/content";
import {
  ChildUpdate,
  Feeling,
  UpdateKind,
  canReadUpdates,
  prepareDay,
  prepareFamily,
} from "./updateModel";
const tables = { day: "child_day_reports", family: "family_updates" } as const;
const demoKey = (kind: UpdateKind) =>
  kind === "day"
    ? "powerkids-demo-days-v1"
    : "powerkids-demo-family-updates-v1";
async function localRows(kind: UpdateKind): Promise<ChildUpdate[]> {
  const value = JSON.parse((await AsyncStorage.getItem(demoKey(kind))) || "[]");
  if (!Array.isArray(value))
    throw Error("Não foi possível ler os registros deste dispositivo.");
  return value;
}
let queue = Promise.resolve();
function updateLocal(
  kind: UpdateKind,
  change: (rows: ChildUpdate[]) => ChildUpdate[],
) {
  const result = queue.then(async () =>
    AsyncStorage.setItem(
      demoKey(kind),
      JSON.stringify(change(await localRows(kind))),
    ),
  );
  queue = result.catch(() => {});
  return result;
}
async function guardian() {
  if (!supabase) throw Error("Serviço não configurado.");
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) throw Error("Entre novamente para enviar.");
  return user.id;
}
export async function sendDay(
  childId: string,
  role: Role,
  demo: boolean,
  mood: Feeling | null,
  body: string,
) {
  if (role !== "child" || !childId) throw Error("Este espaço é do Modo Kids.");
  const fields = prepareDay(mood, body);
  if (demo)
    return updateLocal("day", (rows) => [
      {
        ...fields,
        kind: "day",
        child_id: childId,
        id: `day-${Date.now()}-${Math.random().toString(36).slice(2)}`,
        created_at: new Date().toISOString(),
      },
      ...rows,
    ]);
  const guardianId = await guardian();
  // No SELECT/RETURNING: guardians may submit, but cannot read child reports.
  const { error } = await supabase!
    .from(tables.day)
    .insert({ ...fields, child_id: childId, guardian_id: guardianId });
  if (error) throw error;
}
export async function sendFamily(
  childId: string,
  role: Role,
  demo: boolean,
  school: string,
  home: string,
) {
  if (role !== "parent" || !childId)
    throw Error("Este espaço é dos responsáveis.");
  const fields = prepareFamily(school, home);
  if (demo)
    return updateLocal("family", (rows) => [
      {
        ...fields,
        kind: "family",
        child_id: childId,
        id: `family-${Date.now()}-${Math.random().toString(36).slice(2)}`,
        created_at: new Date().toISOString(),
      },
      ...rows,
    ]);
  const guardianId = await guardian();
  const { error } = await supabase!
    .from(tables.family)
    .insert({ ...fields, child_id: childId, guardian_id: guardianId });
  if (error) throw error;
}
export const updatePageSize = 20;
export async function listUpdates(
  kind: UpdateKind,
  childId: string,
  role: Role,
  demo: boolean,
  offset = 0,
): Promise<ChildUpdate[]> {
  if (!canReadUpdates(kind, role))
    throw Error("Este espaço não permite consultar estes relatos.");
  if (demo)
    return (await localRows(kind))
      .filter((r) => r.child_id === childId && r.kind === kind)
      .sort(
        (a, b) =>
          b.created_at.localeCompare(a.created_at) || b.id.localeCompare(a.id),
      )
      .slice(offset, offset + updatePageSize);
  if (!supabase) throw Error("Serviço não configurado.");
  const { data, error } = await supabase
    .from(tables[kind])
    .select(
      kind === "day"
        ? "id,child_id,created_at,mood,body"
        : "id,child_id,created_at,school_body,home_body",
    )
    .eq("child_id", childId)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(offset, offset + updatePageSize - 1);
  if (error) throw error;
  return (data || []).map((r) => ({ ...r, kind })) as ChildUpdate[];
}
export async function removeFamily(
  id: string,
  childId: string,
  role: Role,
  demo: boolean,
) {
  if (role !== "parent") throw Error("Este espaço é dos responsáveis.");
  if (demo)
    return updateLocal("family", (rows) =>
      rows.filter((r) => !(r.id === id && r.child_id === childId)),
    );
  if (!supabase) throw Error("Serviço não configurado.");
  const { error } = await supabase
    .from(tables.family)
    .delete()
    .eq("id", id)
    .eq("child_id", childId)
    .select("id")
    .single();
  if (error) throw error;
}
