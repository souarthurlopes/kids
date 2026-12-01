import React, { useEffect, useState } from "react";
import { Image } from "react-native";
import { Button, Txt } from "../../components/UI";
import { SchoolReport, schoolError } from "./schoolModel";
import { schoolReportBytes } from "./schoolService";
import { schoolPreview, shareSchoolFile } from "./fileIO";
export function SchoolPreview({
  report,
  demo,
}: {
  report: SchoolReport;
  demo: boolean;
}) {
  const [aspect, setAspect] = useState(1);
  const [uri, setUri] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    if (report.mime_type === "application/pdf") return;
    let active = true;
    let dispose = () => {};
    schoolReportBytes(report, demo)
      .then(async (bytes) => {
        const preview = await schoolPreview(bytes, report.mime_type);
        if (active) {
          dispose = preview.dispose;
          setUri(preview.uri);
          Image.getSize(
            preview.uri,
            (width, height) => {
              if (active && width > 0 && height > 0) setAspect(width / height);
            },
            () => {},
          );
        } else preview.dispose();
      })
      .catch((e) => {
        if (active) setError(schoolError(e));
      });
    return () => {
      active = false;
      dispose();
    };
  }, [report.id, demo]);
  if (report.mime_type === "application/pdf")
    return (
      <>
        <Txt>
          Abra o PDF no leitor ou nas opções de arquivo do seu aparelho.
        </Txt>
        <Button
          label={busy ? "Abrindo…" : "Abrir PDF no aparelho"}
          disabled={busy}
          onPress={async () => {
            setBusy(true);
            setError("");
            try {
              await shareSchoolFile(
                await schoolReportBytes(report, demo),
                report.file_name,
                report.mime_type,
              );
            } catch (e) {
              setError(schoolError(e));
            } finally {
              setBusy(false);
            }
          }}
        />
        {!!error && <Txt accessibilityRole="alert">{error}</Txt>}
      </>
    );
  return error ? (
    <Txt accessibilityRole="alert">{error}</Txt>
  ) : uri ? (
    <Image
      source={{ uri }}
      accessibilityLabel={`Boletim escolar: ${report.period_label}`}
      onError={() =>
        setError(
          "Não foi possível exibir esta imagem. Baixe o original para abrir no seu aparelho.",
        )
      }
      resizeMode="contain"
      style={{ width: "100%", aspectRatio: aspect }}
    />
  ) : (
    <Txt>Abrindo imagem…</Txt>
  );
}
