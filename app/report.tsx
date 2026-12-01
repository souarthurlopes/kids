import React, { useCallback, useState, useEffect } from "react";
import { View, TextInput } from "react-native";
import { useFocusEffect, useLocalSearchParams } from "expo-router";
import { useApp } from "../src/context/AppContext";
import { Button, Card, Page, Title, Txt, s, brand } from "../src/components/UI";
import {
  PickedSchoolFile,
  SchoolReport,
  schoolChild,
  schoolFileDetails,
  schoolError,
} from "../src/features/school/schoolModel";
import {
  listSchoolReports,
  uploadSchoolReport,
  removeSchoolReport,
  schoolReportBytes,
} from "../src/features/school/schoolService";
import { pickSchoolFile, shareSchoolFile } from "../src/features/school/fileIO";
import { SchoolPreview } from "../src/features/school/SchoolPreview";

export default function SchoolReports() {
  const a = useApp();
  const params = useLocalSearchParams<{ childId?: string; classId?: string }>();
  const childId = typeof params.childId === "string" ? params.childId : "";
  const classId =
    typeof params.classId === "string" ? params.classId : undefined;
  const child = schoolChild(a, childId, classId);
  const [reports, setReports] = useState<SchoolReport[]>([]),
    [loading, setLoading] = useState(true),
    [loadError, setLoadError] = useState(""),
    [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(false);
  const [school, setSchool] = useState(""),
    [period, setPeriod] = useState(""),
    [file, setFile] = useState<PickedSchoolFile | null>(null),
    [opened, setOpened] = useState<string>(),
    [confirm, setConfirm] = useState<string>(),
    [refresh, setRefresh] = useState(0);
  useEffect(() => {
    setFile(null);
    setPeriod("");
    setSchool("");
    setNotice("");
  }, [childId]);
  useFocusEffect(
    useCallback(() => {
      let active = true;
      setLoading(true);
      setLoadError("");
      setReports([]);
      setOpened(undefined);
      setConfirm(undefined);
      async function load() {
        try {
          await a.refreshTracking();
          if (!child) return;
          const records = await listSchoolReports(childId, a.demo);
          if (active)
            setReports(
              a.role === "teacher"
                ? records.filter((r) => r.status === "ready")
                : records,
            );
        } catch (e) {
          if (active) setLoadError(schoolError(e));
        } finally {
          if (active) setLoading(false);
        }
      }
      if (a.ready) load();
      return () => {
        active = false;
      };
    }, [
      a.refreshTracking,
      a.ready,
      a.demo,
      a.role,
      child?.id,
      childId,
      classId,
      refresh,
    ]),
  );
  const canSend = a.role === "parent" && !!child;
  async function send() {
    if (!file || !canSend || busy) return;
    setBusy(true);
    setNotice("");
    try {
      await uploadSchoolReport(childId, school, period, file, a.demo);
      setFile(null);
      setPeriod("");
      setNotice(
        a.demo
          ? "Boletim guardado neste dispositivo."
          : "Boletim enviado para os professores autorizados.",
      );
      setRefresh((v) => v + 1);
    } catch (e) {
      setNotice(schoolError(e));
      setRefresh((v) => v + 1);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Page title="Boletins escolares">
      {!a.ready || loading ? (
        <Txt accessibilityLiveRegion="polite">Carregando boletins…</Txt>
      ) : !child ? (
        <Txt>Esta criança não está disponível para o seu perfil ou turma.</Txt>
      ) : (
        <>
          <Title>{child.name}</Title>
          <Txt>
            Arquivos recebidos da escola, compartilhados pelo responsável com os
            professores autorizados do Power Kids.
          </Txt>
          {a.demo && (
            <Card style={{ backgroundColor: brand.tints.yellow }}>
              <Txt>
                Demonstração: os arquivos ficam apenas neste dispositivo. Outros
                aparelhos não recebem os envios.
              </Txt>
            </Card>
          )}
          {canSend && (
            <Card>
              <Title>Enviar boletim da escola</Title>
              <TextInput
                accessibilityLabel="Nome da escola"
                placeholder="Nome da escola (opcional)"
                maxLength={120}
                value={school}
                onChangeText={setSchool}
                editable={!busy}
                style={s.input}
              />
              <TextInput
                accessibilityLabel="Período escolar"
                placeholder="Ex.: 1º bimestre de 2026"
                maxLength={80}
                value={period}
                onChangeText={setPeriod}
                editable={!busy}
                style={s.input}
              />
              <Button
                label={file ? "Trocar arquivo" : "Selecionar PDF ou foto"}
                secondary
                disabled={busy}
                onPress={async () => {
                  setNotice("");
                  setBusy(true);
                  try {
                    const picked = await pickSchoolFile();
                    if (picked) {
                      schoolFileDetails(picked);
                      setFile(picked);
                    }
                  } catch (e) {
                    setNotice(schoolError(e));
                  } finally {
                    setBusy(false);
                  }
                }}
              />
              {file && <Txt>Arquivo: {file.name}</Txt>}
              <Txt style={s.muted}>
                PDF, JPG ou PNG · até 10 MB por arquivo. O envio compartilha o
                boletim com os professores das turmas autorizadas da criança.
              </Txt>
              <Button
                label={busy ? "Aguarde…" : "Enviar boletim"}
                disabled={busy || !file}
                onPress={send}
              />
            </Card>
          )}
          {!!notice && <Txt accessibilityRole="alert">{notice}</Txt>}
          <Title>Histórico de boletins</Title>
          {loadError ? (
            <Card>
              <Txt accessibilityRole="alert">{loadError}</Txt>
              <Button
                label="Tentar carregar novamente"
                onPress={() => setRefresh((v) => v + 1)}
              />
            </Card>
          ) : !reports.length ? (
            <Card>
              <Txt>Nenhum boletim escolar enviado para esta criança.</Txt>
            </Card>
          ) : (
            reports.map((report) => (
              <Card key={report.id}>
                <Title>{report.period_label}</Title>
                {!!report.school_name && <Txt>{report.school_name}</Txt>}
                <Txt>
                  {report.file_name} ·{" "}
                  {report.size_bytes < 1024 * 1024
                    ? `${Math.max(1, Math.ceil(report.size_bytes / 1024))} KB`
                    : `${(report.size_bytes / 1024 / 1024).toFixed(1)} MB`}
                </Txt>
                <Txt style={s.muted}>
                  Enviado em{" "}
                  {new Date(report.created_at).toLocaleDateString("pt-BR")}
                </Txt>
                {report.status !== "ready" && (
                  <Txt>
                    Envio pendente. Remova este registro e tente enviar o
                    arquivo novamente.
                  </Txt>
                )}
                <View style={s.row}>
                  <Button
                    label={
                      opened === report.id ? "Fechar arquivo" : "Ver arquivo"
                    }
                    accessibilityLabel={`${opened === report.id ? "Fechar" : "Ver"} boletim ${report.period_label}`}
                    secondary
                    disabled={busy || report.status !== "ready"}
                    onPress={() =>
                      setOpened(opened === report.id ? undefined : report.id)
                    }
                  />
                  <Button
                    label="Baixar original"
                    accessibilityLabel={`Baixar boletim ${report.period_label}`}
                    disabled={busy || report.status !== "ready"}
                    onPress={async () => {
                      setBusy(true);
                      setNotice("");
                      try {
                        await shareSchoolFile(
                          await schoolReportBytes(report, a.demo),
                          report.file_name,
                          report.mime_type,
                        );
                      } catch (e) {
                        setNotice(schoolError(e));
                      } finally {
                        setBusy(false);
                      }
                    }}
                  />
                  {canSend && (
                    <Button
                      label="Remover"
                      accessibilityLabel={`Remover boletim ${report.period_label}`}
                      secondary
                      disabled={busy}
                      onPress={() => setConfirm(report.id)}
                    />
                  )}
                </View>
                {confirm === report.id && (
                  <View style={{ gap: 8 }}>
                    <Txt>
                      Remover este boletim? Ele deixará de estar disponível aos
                      professores.
                    </Txt>
                    <View style={s.row}>
                      <Button
                        label="Cancelar remoção"
                        secondary
                        disabled={busy}
                        onPress={() => setConfirm(undefined)}
                      />
                      <Button
                        label="Confirmar remoção"
                        disabled={busy}
                        onPress={async () => {
                          setBusy(true);
                          setNotice("");
                          try {
                            await removeSchoolReport(report, a.demo);
                            setConfirm(undefined);
                            setRefresh((v) => v + 1);
                          } catch (e) {
                            setNotice(schoolError(e));
                          } finally {
                            setBusy(false);
                          }
                        }}
                      />
                    </View>
                  </View>
                )}
                {opened === report.id && (
                  <SchoolPreview
                    key={report.id}
                    report={report}
                    demo={a.demo}
                  />
                )}
              </Card>
            ))
          )}
        </>
      )}
    </Page>
  );
}
