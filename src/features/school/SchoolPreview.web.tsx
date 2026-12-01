import React, { useEffect, useState } from "react";
import { Image } from "react-native";
import { Txt } from "../../components/UI";
import { SchoolReport, schoolError } from "./schoolModel";
import { schoolReportBytes } from "./schoolService";
import { schoolPreview } from "./fileIO";
export function SchoolPreview({
  report,
  demo,
}: {
  report: SchoolReport;
  demo: boolean;
}) {
  const [aspect, setAspect] = useState(1);
  const [uri, setUri] = useState(""),
    [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    let dispose = () => {};
    setUri("");
    setError("");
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
  if (error) return <Txt accessibilityRole="alert">{error}</Txt>;
  if (!uri) return <Txt accessibilityLiveRegion="polite">Abrindo arquivo…</Txt>;
  return report.mime_type === "application/pdf" ? (
    <iframe
      title={`Boletim escolar: ${report.period_label}`}
      src={uri}
      style={{ width: "100%", height: 650, border: 0, background: "white" }}
    />
  ) : (
    <Image
      accessibilityLabel={`Boletim escolar: ${report.period_label}`}
      source={{ uri }}
      onError={() =>
        setError(
          "Não foi possível exibir esta imagem. Baixe o original para abrir no seu aparelho.",
        )
      }
      resizeMode="contain"
      style={{ width: "100%", aspectRatio: aspect }}
    />
  );
}
