import AsyncStorage from "@react-native-async-storage/async-storage";
import { Directory, File, Paths } from "expo-file-system";
import { SchoolReport, schoolExtension } from "./schoolModel";
const key = "powerkids-school-reports-v1";
const directory = () => new Directory(Paths.document, "school-reports-demo");
const fileFor = (r: SchoolReport) =>
  new File(directory(), r.id + schoolExtension(r.mime_type));
async function rows(): Promise<SchoolReport[]> {
  const value = JSON.parse((await AsyncStorage.getItem(key)) || "[]");
  if (!Array.isArray(value))
    throw Error("Não foi possível ler os boletins deste dispositivo.");
  return value;
}
export async function listDemoSchool(childId: string) {
  return (await rows()).filter((r) => r.child_id === childId);
}
export async function saveDemoSchool(report: SchoolReport, bytes: ArrayBuffer) {
  directory().create({ idempotent: true, intermediates: true });
  const file = fileFor(report);
  file.write(new Uint8Array(bytes));
  try {
    await AsyncStorage.setItem(
      key,
      JSON.stringify([...(await rows()), report]),
    );
  } catch (e) {
    if (file.exists) file.delete();
    throw e;
  }
}
export async function readDemoSchool(report: SchoolReport) {
  const record = (await rows()).find(
    (r) => r.id === report.id && r.child_id === report.child_id,
  );
  if (!record || !fileFor(record).exists)
    throw Error("Não foi possível encontrar este arquivo no dispositivo.");
  return fileFor(record).arrayBuffer();
}
export async function removeDemoSchool(report: SchoolReport) {
  const file = fileFor(report);
  if (file.exists) file.delete();
  await AsyncStorage.setItem(
    key,
    JSON.stringify((await rows()).filter((r) => r.id !== report.id)),
  );
}
