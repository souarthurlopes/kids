import {
  PickedSchoolFile,
  SchoolMime,
  maxSchoolBytes,
  schoolFileDetails,
} from "./schoolModel";
export async function pickSchoolFile(): Promise<PickedSchoolFile | null> {
  return new Promise((resolve, reject) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".pdf,.jpg,.jpeg,.png";
    input.oncancel = () => {
      input.remove();
      resolve(null);
    };
    input.onchange = async () => {
      try {
        const file = input.files?.[0];
        if (file && file.size > maxSchoolBytes)
          throw Error("Escolha um arquivo de até 10 MB.");
        resolve(
          file ? { name: file.name, bytes: await file.arrayBuffer() } : null,
        );
      } catch (error) {
        reject(
          error instanceof Error
            ? error
            : Error("Não foi possível ler o arquivo escolhido."),
        );
      } finally {
        input.remove();
      }
    };
    input.style.display = "none";
    document.body.append(input);
    input.click();
  });
}
export async function fetchSchoolBytes(url: string) {
  const response = await fetch(url);
  if (!response.ok)
    throw Error(
      "Não foi possível abrir o arquivo. Ele pode ter sido removido.",
    );
  return response.arrayBuffer();
}
export async function schoolPreview(bytes: ArrayBuffer, mime: SchoolMime) {
  const uri = URL.createObjectURL(new Blob([bytes], { type: mime }));
  return { uri, dispose: () => URL.revokeObjectURL(uri) };
}
export async function shareSchoolFile(
  bytes: ArrayBuffer,
  name: string,
  mime: SchoolMime,
) {
  const safeName = schoolFileDetails({ name, bytes }).file_name;
  const preview = await schoolPreview(bytes, mime);
  const a = document.createElement("a");
  a.href = preview.uri;
  a.download = safeName;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(preview.dispose, 60000);
}
