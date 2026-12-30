import React, { useState } from "react";
import { Pressable, TextInput, View, useWindowDimensions } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { useApp } from "../../context/AppContext";
import { completionKey } from "../../data/content";
import { LessonPlan, formatLessonReference } from "../../types/lessons";
import { Button, EmptyState, Txt, brand, s } from "../../components/UI";

type Filter = "all" | "pending" | "done";
export function LessonCollection({
  lessons,
  preview = false,
  onSeeAll,
}: {
  lessons: LessonPlan[];
  preview?: boolean;
  onSeeAll: () => void;
}) {
  const a = useApp();
  const { width } = useWindowDimensions();
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const teacher = a.role === "teacher";
  const kids = a.role === "child";
  const completed = (l: LessonPlan) =>
    a.done.includes(completionKey(a.selected, l.id));
  const ordered = [...lessons].sort(
    (a, b) =>
      (b.published_at || "").localeCompare(a.published_at || "") ||
      a.title.localeCompare(b.title, "pt-BR"),
  );
  const normalize = (value: string) =>
    value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLocaleLowerCase("pt-BR")
      .trim();
  const visible = ordered.filter(
    (l) =>
      (filter === "all" ||
        (filter === "done" ? completed(l) : !completed(l))) &&
      normalize(l.title).includes(normalize(query)),
  );
  const shown = preview ? visible.slice(0, 3) : visible;
  if (!lessons.length)
    return (
      <EmptyState
        title="Nenhuma lição publicada ainda"
        description={
          kids
            ? "Seu professor vai compartilhar as lições da turma aqui."
            : teacher
              ? "Crie e publique uma lição para suas turmas."
              : "As novas descobertas aparecerão quando os professores publicarem para a turma."
        }
        action={
          teacher ? (
            <Button
              label="Criar e publicar lições"
              icon="create-outline"
              onPress={() => router.push("/teacher")}
            />
          ) : undefined
        }
      />
    );
  return (
    <View style={{ gap: 12 }}>
      {!preview && !teacher && (
        <View style={s.row}>
          {(
            [
              ["all", "Todas", lessons.length],
              [
                "pending",
                kids ? "Para descobrir" : "Pendentes",
                lessons.filter((l) => !completed(l)).length,
              ],
              [
                "done",
                kids ? "Já descobri" : "Concluídas",
                lessons.filter(completed).length,
              ],
            ] as const
          ).map(([id, label, count]) => (
            <Pressable
              key={id}
              accessibilityRole="button"
              accessibilityLabel={`${label} (${count})`}
              accessibilityState={{ selected: filter === id }}
              aria-pressed={filter === id}
              onPress={() => setFilter(id)}
              style={({ pressed }) => ({
                minHeight: 48,
                paddingHorizontal: 12,
                paddingVertical: 10,
                borderRadius: 16,
                backgroundColor: filter === id ? brand.primary : "white",
                opacity: pressed ? 0.75 : 1,
                justifyContent: "center",
              })}
            >
              <Txt
                style={{
                  fontSize: 13,
                  fontWeight: "700",
                  color: filter === id ? "white" : brand.primary,
                }}
              >
                {label} · {count}
              </Txt>
            </Pressable>
          ))}
        </View>
      )}
      {!preview && lessons.length >= 4 && (
        <TextInput
          accessibilityLabel="Buscar lições"
          placeholder="Buscar pelo título"
          value={query}
          onChangeText={setQuery}
          style={s.input}
          autoCorrect={false}
        />
      )}
      {!visible.length && (
        <EmptyState
          title={
            filter === "pending" && !query
              ? "Tudo descoberto por aqui"
              : "Nenhuma lição nesta seleção"
          }
          description={
            filter === "pending" && !query
              ? "Você pode revisitar as lições e descobrir algo novo, no seu tempo."
              : "Experimente outro filtro ou procure por outro título."
          }
          icon="sparkles-outline"
          action={
            <Button
              label="Ver todas as lições"
              secondary
              onPress={() => {
                setFilter("all");
                setQuery("");
              }}
            />
          }
        />
      )}
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          gap: 12,
          alignItems: "stretch",
        }}
      >
        {shown.map((l) => {
          const done = !teacher && completed(l);
          return (
            <Pressable
              key={l.id}
              accessibilityRole="button"
              accessibilityLabel={`Abrir lição ${l.title}`}
              onPress={() =>
                router.push({ pathname: "/lesson", params: { id: l.id } })
              }
              style={({ pressed }) => ({
                width: width >= 800 && !a.settings.large ? "48%" : "100%",
                flexGrow: 1,
                minWidth: 0,
                borderRadius: 22,
                padding: 16,
                gap: 12,
                backgroundColor: "white",
                borderWidth: a.settings.contrast ? 2 : 0,
                borderColor: "black",
                opacity: pressed ? 0.75 : 1,
              })}
            >
              <View
                style={{ flexDirection: "row", alignItems: "center", gap: 10 }}
              >
                <View
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 14,
                    backgroundColor: done
                      ? brand.tints.turquoise
                      : brand.tints.blue,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Ionicons
                    name={done ? "checkmark-circle-outline" : "book-outline"}
                    size={23}
                    color={brand.primary}
                    accessible={false}
                    aria-hidden
                  />
                </View>
                <Txt
                  style={{
                    flex: 1,
                    fontSize: 11,
                    lineHeight: 17,
                    fontWeight: "700",
                    color: brand.muted,
                  }}
                >
                  {formatLessonReference(l.scripture) || "Lição da turma"}
                </Txt>
                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color={brand.primary}
                  accessible={false}
                  aria-hidden
                />
              </View>
              <Txt
                accessibilityRole="header"
                style={{ fontSize: 19, lineHeight: 27, fontWeight: "800" }}
              >
                {l.title}
              </Txt>
              <Txt style={{ fontSize: 13, lineHeight: 20, color: brand.muted }}>
                {teacher
                  ? "Publicada para a turma"
                  : done
                    ? "Concluída · você pode revisitar"
                    : "Uma nova descoberta espera por você"}
              </Txt>
            </Pressable>
          );
        })}
      </View>
      {preview && lessons.length > 3 && (
        <Button
          label="Ver todas as lições"
          secondary
          icon="arrow-forward"
          onPress={onSeeAll}
        />
      )}
    </View>
  );
}
