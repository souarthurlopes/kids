import React, { useEffect, useState } from "react";
import { View, TextInput } from "react-native";
import { useApp } from "../src/context/AppContext";
import { supabase } from "../src/services/supabase";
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
    [plans, setPlans] = useState<
      { id: string; title: string; body: string; class_id: string }[]
    >([]),
    [title, setTitle] = useState(""),
    [body, setBody] = useState(""),
    [note, setNote] = useState(""),
    [date, setDate] = useState(localDate()),
    [busy, setBusy] = useState(false),
    [notice, setNotice] = useState("");
  useEffect(() => {
    if (!a.demo && supabase && a.role === "teacher")
      Promise.all([
        supabase.from("classes").select("*"),
        supabase.from("enrollments").select("*"),
        supabase.from("lesson_plans").select("*"),
      ]).then(([c, e, p]) => {
        if (c.error || e.error || p.error) {
          setNotice("Não foi possível carregar as turmas.");
          return;
        }
        setClasses(c.data || []);
        setClassId(c.data?.[0]?.id || "");
        setEnrollments(e.data || []);
        setPlans(p.data || []);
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
              onPress={() => setClassId(c.id)}
            />
          ))}
        </View>
        {!classes.length && (
          <Txt>A administração precisa vincular seu perfil a uma turma.</Txt>
        )}
      </Card>
      <Card>
        <Title>Planejar uma lição</Title>
        <TextInput
          accessibilityLabel="Título da lição"
          placeholder="Título da lição"
          value={title}
          onChangeText={setTitle}
          style={s.input}
        />
        <TextInput
          accessibilityLabel="Plano de aula"
          placeholder="História, atividades e materiais"
          value={body}
          onChangeText={setBody}
          multiline
          style={[s.input, { minHeight: 120 }]}
        />
        <Button
          label="Salvar planejamento"
          disabled={busy}
          onPress={() =>
            action(async () => {
              if (!classId || !title.trim() || !body.trim())
                throw Error("Escolha uma turma e preencha o planejamento.");
              let plan = {
                id: `demo-${Date.now()}`,
                title: title.trim(),
                body: body.trim(),
                class_id: classId,
              };
              if (!a.demo && supabase) {
                const { data, error } = await supabase
                  .from("lesson_plans")
                  .insert({
                    title: plan.title,
                    body: plan.body,
                    class_id: classId,
                  })
                  .select()
                  .single();
                if (error) throw Error(error.message);
                plan = data;
              }
              setPlans((v) => [...v, plan]);
              setTitle("");
              setBody("");
            })
          }
        />
        {plans
          .filter((p) => p.class_id === classId)
          .map((p) => (
            <Card key={p.id}>
              <Txt style={{ fontWeight: "800" }}>{p.title}</Txt>
              <Txt>{p.body}</Txt>
            </Card>
          ))}
        <Txt>Na demonstração, planejamentos ficam nesta visita.</Txt>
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
