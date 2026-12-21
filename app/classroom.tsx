import React, { useCallback, useState } from "react";
import { View, TextInput, useWindowDimensions } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { useApp } from "../src/context/AppContext";
import { Button, Card, Page, Title, Txt, s, brand } from "../src/components/UI";
import {
  classProgressForChild,
  participationSummary,
} from "../src/features/classroom/progress";

export default function Classroom() {
  const a = useApp();
  const { width } = useWindowDimensions();
  const stackActions = width < 600 || a.settings.large;
  const [selected, setSelected] = useState(""),
    [query, setQuery] = useState(""),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [retry, setRetry] = useState(0);
  useFocusEffect(
    useCallback(() => {
      if (a.role !== "teacher") return;
      let active = true;
      setLoading(true);
      setError("");
      a.refreshTracking()
        .catch((e) => {
          if (active)
            setError(
              e instanceof Error
                ? e.message
                : "Não foi possível carregar a turma.",
            );
        })
        .finally(() => {
          if (active) setLoading(false);
        });
      return () => {
        active = false;
      };
    }, [a.role, a.refreshTracking, retry]),
  );
  if (a.role !== "teacher")
    return (
      <Page>
        <Txt>Acesso exclusivo de professores.</Txt>
      </Page>
    );
  const classId = a.classes.some((c) => c.id === selected)
    ? selected
    : a.classes[0]?.id;
  const roster = a.children.filter((c) =>
    a.enrollments.some((e) => e.child_id === c.id && e.class_id === classId),
  );
  const students = roster.filter((c) =>
    c.name
      .toLocaleLowerCase("pt-BR")
      .includes(query.trim().toLocaleLowerCase("pt-BR")),
  );
  return (
    <Page title="Acompanhamento de turma">
      <Txt>
        Veja as descobertas e os registros de cada aluno, sem comparação entre
        crianças.
      </Txt>
      {loading || !a.ready ? (
        <Txt accessibilityLiveRegion="polite">Carregando turma…</Txt>
      ) : error ? (
        <>
          <Txt accessibilityRole="alert">{error}</Txt>
          <Button
            label="Tentar novamente"
            onPress={() => setRetry((v) => v + 1)}
          />
        </>
      ) : (
        <>
          <View style={s.row}>
            {a.classes.map((c) => (
              <Button
                key={c.id}
                label={c.name}
                secondary={classId !== c.id}
                onPress={() => {
                  setSelected(c.id);
                  setQuery("");
                }}
              />
            ))}
          </View>
          {!a.classes.length ? (
            <Card>
              <Title>Nenhuma turma vinculada</Title>
              <Txt>
                A administração precisa vincular seu perfil a uma turma.
              </Txt>
            </Card>
          ) : (
            <>
              <TextInput
                accessibilityLabel="Buscar aluno na turma"
                placeholder="Buscar aluno"
                value={query}
                onChangeText={setQuery}
                style={s.input}
              />
              <Txt>
                {roster.length}{" "}
                {roster.length === 1
                  ? "aluno cadastrado"
                  : "alunos cadastrados"}{" "}
                nesta turma
              </Txt>
              {!roster.length && (
                <Txt>Nenhum aluno matriculado nesta turma.</Txt>
              )}
              {!!roster.length && !students.length && (
                <Txt>Nenhum aluno encontrado para esta busca.</Txt>
              )}
              {students.map((c) => {
                const progress = classProgressForChild(a, c.id, classId!)!;
                const completed = progress.completed;
                return (
                  <Card key={c.id}>
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 12,
                      }}
                    >
                      {!a.settings.quiet && (
                        <View
                          style={{
                            width: 48,
                            height: 48,
                            borderRadius: 17,
                            backgroundColor: brand.tints.yellow,
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <Txt style={{ fontSize: 26, lineHeight: 36 }}>
                            {c.avatar}
                          </Txt>
                        </View>
                      )}
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Title>{c.name}</Title>
                        <Txt style={s.muted}>{c.age} anos</Txt>
                      </View>
                    </View>
                    <Txt>
                      {completed} de {progress.lessons.length} lições concluídas
                    </Txt>
                    <View
                      accessible
                      accessibilityLabel={`${completed} de ${progress.lessons.length} lições concluídas`}
                      style={{
                        height: 8,
                        borderRadius: 4,
                        backgroundColor: brand.tints.purple,
                      }}
                    >
                      <View
                        style={{
                          height: 8,
                          borderRadius: 4,
                          backgroundColor: brand.primary,
                          width: `${progress.lessons.length ? (completed / progress.lessons.length) * 100 : 0}%`,
                        }}
                      />
                    </View>
                    <Txt>{participationSummary(progress.attendance)}</Txt>
                    <View
                      style={[
                        s.row,
                        stackActions
                          ? { flexDirection: "column", alignItems: "stretch" }
                          : undefined,
                      ]}
                    >
                      <Button
                        label="Relatos e família"
                        accessibilityLabel={`Ver relatos e família de ${c.name}`}
                        secondary
                        onPress={() =>
                          router.push({
                            pathname: "/student-updates",
                            params: { childId: c.id, classId },
                          })
                        }
                      />
                      <Button
                        label="Boletim escolar"
                        accessibilityLabel={`Ver boletim escolar de ${c.name}`}
                        onPress={() =>
                          router.push({
                            pathname: "/report",
                            params: { childId: c.id, classId },
                          })
                        }
                      />
                      <Button
                        label="Registrar acompanhamento"
                        accessibilityLabel={`Registrar acompanhamento de ${c.name}`}
                        secondary
                        onPress={() =>
                          router.push({
                            pathname: "/teacher",
                            params: { view: "records", childId: c.id, classId },
                          })
                        }
                      />
                    </View>
                  </Card>
                );
              })}
            </>
          )}
        </>
      )}
    </Page>
  );
}
