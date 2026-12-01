import type { SchoolReport } from "./schoolModel";
type Entry = { report: SchoolReport; bytes: ArrayBuffer };
function database() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("powerkids-school-reports-v1", 1);
    request.onupgradeneeded = () =>
      request.result.createObjectStore("files", { keyPath: "report.id" });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(Error("Não foi possível abrir o armazenamento deste navegador."));
  });
}
async function transaction<T>(
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<T>,
) {
  const db = await database();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction("files", mode);
      const request = action(tx.objectStore("files"));
      tx.oncomplete = () => resolve(request.result);
      tx.onabort = tx.onerror = () =>
        reject(
          Error(
            "Não foi possível guardar o arquivo neste navegador. Confira o espaço disponível.",
          ),
        );
    });
  } finally {
    db.close();
  }
}
export async function listDemoSchool(childId: string) {
  const entries = await transaction<Entry[]>("readonly", (s) => s.getAll());
  return entries.map((e) => e.report).filter((r) => r.child_id === childId);
}
export async function saveDemoSchool(report: SchoolReport, bytes: ArrayBuffer) {
  await transaction("readwrite", (s) => s.put({ report, bytes }));
}
export async function readDemoSchool(
  report: SchoolReport,
): Promise<ArrayBuffer> {
  const entry = await transaction<Entry | undefined>("readonly", (s) =>
    s.get(report.id),
  );
  if (!entry || entry.report.child_id !== report.child_id)
    throw Error("Não foi possível encontrar este arquivo no dispositivo.");
  return entry.bytes;
}
export async function removeDemoSchool(report: SchoolReport) {
  await transaction("readwrite", (s) => s.delete(report.id));
}
