import React, { useEffect, useState, useCallback } from "react";
import { View, TextInput } from "react-native";
import { useApp } from "../src/context/AppContext";
import { formatLessonReference } from "../src/types/lessons";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { localDate } from "../src/types/followUp";
import { Page, Card, Title, Txt, Button, s } from "../src/components/UI";
import { ChildHistory } from "../src/components/ChildHistory";
export default function Teacher() {
  const a = useApp();
  const params = useLocalSearchParams<{
    view?: string;
    childId?: string;
    classId?: string;
  }>();
  const [view, setView] = useState(
    params.view === "records" ? "records" : "lessons",
  );
  const [childId, setChildId] = useState(
    typeof params.childId === "string" ? params.childId : "",
  );
  const [rawClassId, setClassId] = useState(
    typeof params.classId === "string" ? params.classId : "",
  );
  const classes = a.classes;
  const classId = rawClassId
    ? classes.some((c) => c.id === rawClassId)
      ? rawClassId
      : ""
    : classes[0]?.id || "";
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState(""),
    [body, setBody] = useState(""),
    [activity, setActivity] = useState(""),
    [reference, setReference] = useState(""),
    [editing, setEditing] = useState<string>(),
    [note, setNote] = useState(""),
    [date, setDate] = useState(localDate()),
    [busy, setBusy] = useState(false),
    [notice, setNotice] = useState("");
  useEffect(() => {
    setView(params.view === "records" ? "records" : "lessons");
    setChildId(typeof params.childId === "string" ? params.childId : "");
    if (typeof params.classId === "string") setClassId(params.classId);
  }, [params.view, params.childId, params.classId]);
  useFocusEffect(
    useCallback(() => {
      let active = true;
      if (a.role === "teacher") {
        setLoading(true);
        a.refreshTracking()
          .catch((e) => {
            if (active)
              setNotice(
                e instanceof Error
                  ? e.message
                  : "Não foi possível carregar as turmas.",
              );
          })
          .finally(() => {
            if (active) setLoading(false);
          });
      }
      return () => {
        active = false;
      };
    }, [a.refreshTracking, a.role]),
  );
  const children = a.children.filter((c) =>
    a.enrollments.some((e) => e.child_id === c.id && e.class_id === classId),
  );
  const selected = children.find((c) => c.id === childId);
  async function action(fn: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    try {
      await fn();
      setNotice("Registro salvo.");
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Não foi possível salvar.");
    } finally {
      setBusy(false);
    }
  }
  if (a.role !== "teacher")
    return (
      <Page>
        <Txt>Acesso exclusivo de professores.</Txt>
      </Page>
    );
  return (
    <Page title="Preparar, acolher, acompanhar">
      <View style={s.row}>
        <Button
          label="Lições"
          secondary={view !== "lessons"}
          onPress={() => setView("lessons")}
        />
        <Button
          label="Registros"
          secondary={view !== "records"}
          onPress={() => setView("records")}
        />
        <Button
          label="Acompanhamento de turma"
          secondary
          onPress={() => router.push("/classroom")}
        />
      </View>
      {loading && (
        <Txt accessibilityLiveRegion="polite">Atualizando turma…</Txt>
      )}
      <Card>
        <Title>Turmas autorizadas</Title>
        <View style={s.row}>
          {classes.map((c) => (
            <Button
              key={c.id}
              label={c.name}
              secondary={classId !== c.id}
              onPress={() => {
                setClassId(c.id);
                setChildId("");
                setNote("");
                setEditing(undefined);
                setTitle("");
                setBody("");
                setActivity("");
                setReference("");
              }}
            />
          ))}
        </View>
        {!classes.length && (
          <Txt>A administração precisa vincular seu perfil a uma turma.</Txt>
        )}
      </Card>
      {view === "lessons" && (
        <>
          <Card>
            <Title>
              {editing ? "Editar lição" : "Criar lição para a turma"}
            </Title>
            <Txt>
              Rascunhos ficam apenas no espaço do professor. Publique para a
              lição aparecer para as crianças da turma selecionada.
            </Txt>
            <TextInput
              accessibilityLabel="Título da lição"
              placeholder="Título da lição"
              value={title}
              onChangeText={setTitle}
              maxLength={120}
              style={s.input}
            />
            <TextInput
              accessibilityLabel="Texto da lição"
              placeholder="Texto, história ou orientações para a criança"
              value={body}
              onChangeText={setBody}
              maxLength={20000}
              multiline
              style={[s.input, { minHeight: 140 }]}
            />
            <TextInput
              accessibilityLabel="Referência bíblica"
              placeholder="Referência bíblica (opcional): Lucas 10:25-37"
              value={reference}
              onChangeText={setReference}
              maxLength={80}
              style={s.input}
            />
            <TextInput
              accessibilityLabel="Atividade da lição"
              placeholder="Atividade ou desafio (opcional)"
              value={activity}
              onChangeText={setActivity}
              maxLength={2000}
              multiline
              style={[s.input, { minHeight: 80 }]}
            />
            {editing && (
              <Txt>
                Salvar como rascunho retira a lição da área das crianças até que
                seja publicada novamente.
              </Txt>
            )}
            <View style={s.row}>
              {[false, true].map((publish) => (
                <Button
                  key={String(publish)}
                  label={publish ? "Publicar lição" : "Salvar rascunho"}
                  secondary={!publish}
                  disabled={busy || loading || !classId}
                  onPress={() =>
                    action(async () => {
                      await a.saveLesson(
                        {
                          id: editing,
                          classId,
                          title,
                          body,
                          activity,
                          reference,
                        },
                        publish,
                      );
                      setEditing(undefined);
                      setTitle("");
                      setBody("");
                      setActivity("");
                      setReference("");
                    })
                  }
                />
              ))}
            </View>
            {editing && (
              <Button
                label="Cancelar edição"
                secondary
                onPress={() => {
                  setEditing(undefined);
                  setTitle("");
                  setBody("");
                  setActivity("");
                  setReference("");
                }}
              />
            )}
            <Txt>
              {a.demo
                ? "Na demonstração, lições são salvas neste dispositivo. Em contas reais, ficam na turma cadastrada."
                : "Apenas crianças matriculadas nesta turma e seus responsáveis recebem as publicações."}
            </Txt>
          </Card>
          <Card>
            <Title>Lições da turma</Title>
            {!a.lessonPlans.some((p) => p.class_id === classId) && (
              <Txt>Nenhuma lição criada para esta turma.</Txt>
            )}
            {a.lessonPlans
              .filter((p) => p.class_id === classId)
              .map((p) => (
                <Card key={p.id}>
                  <Txt style={s.label}>
                    {p.published_at ? "PUBLICADA" : "RASCUNHO"}
                  </Txt>
                  <Title>{p.title}</Title>
                  <Txt numberOfLines={3}>{p.body}</Txt>
                  <View style={s.row}>
                    <Button
                      label="Editar"
                      accessibilityLabel={`Editar lição ${p.title}`}
                      secondary
                      disabled={busy || loading}
                      onPress={() => {
                        setEditing(p.id);
                        setTitle(p.title);
                        setBody(p.body);
                        setActivity(p.activity);
                        setReference(formatLessonReference(p.scripture));
                      }}
                    />
                    <Button
                      label={p.published_at ? "Retirar publicação" : "Publicar"}
                      accessibilityLabel={`${p.published_at ? "Retirar publicação de" : "Publicar"} ${p.title}`}
                      secondary
                      disabled={busy || loading}
                      onPress={() =>
                        action(() =>
                          a.setLessonPublished(p.id, !p.published_at),
                        )
                      }
                    />
                    <Button
                      label="Prévia"
                      accessibilityLabel={`Prévia de ${p.title}`}
                      secondary
                      onPress={() =>
                        router.push({
                          pathname: "/lesson",
                          params: { id: p.id },
                        })
                      }
                    />
                  </View>
                </Card>
              ))}
          </Card>
        </>
      )}
      {view === "records" && (
        <>
          <Card>
            <Title>Acompanhamento individual</Title>
            {selected ? (
              <Title>{selected.name}</Title>
            ) : (
              <Txt>Escolha um aluno no acompanhamento da turma.</Txt>
            )}
            <Button
              label="Escolher aluno na turma"
              secondary
              onPress={() => router.push("/classroom")}
            />
            {selected && (
              <Button
                label="Ver boletim escolar"
                onPress={() =>
                  router.push({
                    pathname: "/report",
                    params: { childId: selected.id, classId },
                  })
                }
              />
            )}
            <TextInput
              accessibilityLabel="Observação pedagógica"
              placeholder="Observação pedagógica acolhedora"
              maxLength={2000}
              value={note}
              onChangeText={setNote}
              multiline
              style={s.input}
            />
            <Button
              label="Registrar observação"
              disabled={busy || loading || !selected}
              onPress={() =>
                action(async () => {
                  if (!selected)
                    throw Error("Selecione uma criança desta turma.");
                  await a.saveObservation(note, selected.id);
                  setNote("");
                })
              }
            />
            <TextInput
              accessibilityLabel="Data do encontro"
              value={date}
              onChangeText={setDate}
              maxLength={10}
              style={s.input}
            />
            <Txt>Data do encontro no formato AAAA-MM-DD</Txt>
            <View style={s.row}>
              {(["present", "absent"] as const).map((status) => (
                <Button
                  key={status}
                  label={
                    status === "present"
                      ? "Registrar participação"
                      : "Registrar ausência"
                  }
                  secondary={status === "absent"}
                  disabled={busy || loading || !selected}
                  onPress={() =>
                    action(async () => {
                      if (!selected)
                        throw Error("Selecione uma criança desta turma.");
                      await a.saveAttendance(
                        classId,
                        date,
                        status,
                        selected.id,
                      );
                    })
                  }
                />
              ))}
            </View>
          </Card>
          {selected && <ChildHistory childId={selected.id} classId={classId} />}
        </>
      )}
      <Txt accessibilityRole="alert">{notice}</Txt>
    </Page>
  );
}
