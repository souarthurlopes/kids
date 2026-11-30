import React, { useEffect, useState } from "react";
import { View, TextInput } from "react-native";
import { useApp } from "../src/context/AppContext";
import { supabase } from "../src/services/supabase";
import { formatLessonReference } from "../src/types/lessons";
import { router } from "expo-router";
import { localDate } from "../src/types/followUp";
import { Page, Card, Title, Txt, Button, s } from "../src/components/UI";
import { ChildHistory } from "../src/components/ChildHistory";
export default function Teacher() {
  const a = useApp();
  const [classes, setClasses] = useState<{ id: string; name: string }[]>(
      a.demo ? [{ id: "demo-class", name: "Pequenos exploradores" }] : [],
    ),
    [classId, setClassId] = useState(a.demo ? "demo-class" : ""),
    [enrollments, setEnrollments] = useState<
      { child_id: string; class_id: string }[]
    >([]),
    [title, setTitle] = useState(""),
    [body, setBody] = useState(""),
    [activity, setActivity] = useState(""),
    [reference, setReference] = useState(""),
    [editing, setEditing] = useState<string>(),
    [note, setNote] = useState(""),
    [date, setDate] = useState(localDate()),
    [busy, setBusy] = useState(false),
    [notice, setNotice] = useState("");
  useEffect(() => {
    if (!a.demo && supabase && a.role === "teacher")
      Promise.all([
        supabase.from("classes").select("*"),
        supabase.from("enrollments").select("*"),
      ]).then(([c, e]) => {
        if (c.error || e.error) {
          setNotice("Não foi possível carregar as turmas.");
          return;
        }
        setClasses(c.data || []);
        setClassId(c.data?.[0]?.id || "");
        setEnrollments(e.data || []);
      });
  }, [a.demo, a.role]);
  const children = a.children.filter(
    (c) =>
      a.demo ||
      enrollments.some((e) => e.child_id === c.id && e.class_id === classId),
  );
  const selected = children.some((c) => c.id === a.selected);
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
      <Card>
        <Title>{editing ? "Editar lição" : "Criar lição para a turma"}</Title>
        <Txt>
          Rascunhos ficam apenas no espaço do professor. Publique para a lição
          aparecer para as crianças da turma selecionada.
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
              disabled={busy || !classId}
              onPress={() =>
                action(async () => {
                  await a.saveLesson(
                    { id: editing, classId, title, body, activity, reference },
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
                  disabled={busy}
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
                  disabled={busy}
                  onPress={() =>
                    action(() => a.setLessonPublished(p.id, !p.published_at))
                  }
                />
                <Button
                  label="Prévia"
                  accessibilityLabel={`Prévia de ${p.title}`}
                  secondary
                  onPress={() =>
                    router.push({ pathname: "/lesson", params: { id: p.id } })
                  }
                />
              </View>
            </Card>
          ))}
      </Card>
      <Card>
        <Title>Acompanhamento individual</Title>
        <View style={s.row}>
          {children.map((c) => (
            <Button
              key={c.id}
              label={c.name}
              secondary={a.selected !== c.id}
              onPress={() => a.setSelected(c.id)}
            />
          ))}
        </View>
        {!selected && <Txt>Selecione uma criança desta turma.</Txt>}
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
          disabled={busy}
          onPress={() =>
            action(async () => {
              if (!selected) throw Error("Selecione uma criança desta turma.");
              await a.saveObservation(note);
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
              disabled={busy}
              onPress={() =>
                action(async () => {
                  if (!selected)
                    throw Error("Selecione uma criança desta turma.");
                  await a.saveAttendance(classId, date, status);
                })
              }
            />
          ))}
        </View>
      </Card>
      {selected && <ChildHistory />}
      <Txt accessibilityRole="alert">{notice}</Txt>
    </Page>
  );
}
