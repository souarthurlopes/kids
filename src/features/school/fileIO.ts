import * as DocumentPicker from "expo-document-picker";
import * as Sharing from "expo-sharing";
import { File, Paths } from "expo-file-system";
import {
  PickedSchoolFile,
  SchoolMime,
  maxSchoolBytes,
  schoolFileDetails,
  schoolExtension,
} from "./schoolModel";
export async function pickSchoolFile(): Promise<PickedSchoolFile | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: ["application/pdf", "image/jpeg", "image/png"],
    copyToCacheDirectory: true,
    multiple: false,
  });
  if (result.canceled) return null;
  const asset = result.assets[0];
  const source = new File(asset.uri);
  if ((asset.size || source.size) > maxSchoolBytes)
    throw Error("Escolha um arquivo de até 10 MB.");
  return { name: asset.name, bytes: await source.arrayBuffer() };
}
export async function fetchSchoolBytes(url: string) {
  const destination = new File(
    Paths.cache,
    `school-download-${Date.now()}.tmp`,
  );
  try {
    const file = await File.downloadFileAsync(url, destination);
    return (await file.bytes()).buffer;
  } finally {
    if (destination.exists) destination.delete();
  }
}
export async function schoolPreview(bytes: ArrayBuffer, _mime: SchoolMime) {
  const file = new File(
    Paths.cache,
    `school-preview-${Date.now()}${schoolExtension(_mime)}`,
  );
  file.write(new Uint8Array(bytes));
  return {
    uri: file.uri,
    dispose: () => {
      if (file.exists) file.delete();
    },
  };
}
export async function shareSchoolFile(
  bytes: ArrayBuffer,
  name: string,
  mime: SchoolMime,
) {
  if (!(await Sharing.isAvailableAsync()))
    throw Error("O compartilhamento não está disponível neste aparelho.");
  const safeName = schoolFileDetails({ name, bytes }).file_name;
  const file = new File(Paths.cache, `school-${Date.now()}-${safeName}`);
  file.write(new Uint8Array(bytes));
  await Sharing.shareAsync(file.uri, {
    mimeType: mime,
    dialogTitle: "Abrir ou salvar boletim escolar",
  });
}
