import React from "react";
import { Pressable, View, useWindowDimensions } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { useApp } from "../../context/AppContext";
import { completionKey } from "../../data/content";
import { Button, Card, Txt, s, brand, EmptyState } from "../../components/UI";
import {
  ActionCard,
  ActionGrid,
} from "../../components/navigation/DashboardNavigation";
import { BibleCard } from "./BibleCard";

export function ChildSwitcher({ onAdd }: { onAdd: () => void }) {
  const a = useApp();
  const selected = a.children.find((c) => c.id === a.selected);
  if (!selected)
    return (
      <Card>
        <Txt>Adicione uma criança para acompanhar sua família.</Txt>
        <Button label="Cadastrar criança" onPress={onAdd} />
      </Card>
    );
  return (
    <View
      style={{
        backgroundColor: "white",
        borderRadius: 20,
        padding: 8,
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 8,
        alignItems: "center",
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Selecionar ${selected.name}`}
        accessibilityState={{ selected: true }}
        aria-pressed={true}
        onPress={() => a.setSelected(selected.id)}
        style={({ pressed }) => ({
          flexDirection: "row",
          alignItems: "center",
          gap: 10,
          flexGrow: 1,
          flexBasis: "50%",
          minWidth: 0,
          minHeight: 52,
          padding: 4,
          opacity: pressed ? 0.7 : 1,
        })}
      >
        <View
          style={{
            width: 46,
            height: 46,
            backgroundColor: brand.tints.yellow,
            borderRadius: 16,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Txt style={{ fontSize: 26, lineHeight: 36 }}>{selected.avatar}</Txt>
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Txt
            style={{
              fontSize: 10,
              lineHeight: 16,
              color: brand.muted,
              fontWeight: "700",
              letterSpacing: 1,
            }}
          >
            ACOMPANHANDO
          </Txt>
          <Txt style={{ fontSize: 19, lineHeight: 25, fontWeight: "800" }}>
            {selected.name}
            <Txt
              style={{ fontSize: 12, fontWeight: "500", color: brand.muted }}
            >
              {" "}
              · {selected.age} anos
            </Txt>
          </Txt>
        </View>
      </Pressable>
      {a.children
        .filter((c) => c.id !== selected.id)
        .map((c) => (
          <Pressable
            key={c.id}
            accessibilityRole="button"
            accessibilityLabel={`Selecionar ${c.name}`}
            accessibilityState={{ selected: false }}
            aria-pressed={false}
            onPress={() => a.setSelected(c.id)}
            style={({ pressed }) => ({
              minHeight: 48,
              maxWidth: "100%",
              padding: 10,
              borderRadius: 14,
              backgroundColor: brand.background,
              flexDirection: "row",
              alignItems: "center",
              gap: 6,
              opacity: pressed ? 0.7 : 1,
            })}
          >
            <Txt style={{ fontSize: 17 }}>{c.avatar}</Txt>
            <Txt style={{ fontSize: 13, fontWeight: "700" }}>{c.name}</Txt>
          </Pressable>
        ))}
    </View>
  );
}

export function HomeLink({
  label,
  icon,
  accessibilityLabel = label,
  onPress,
}: {
  label: string;
  icon: React.ComponentProps<typeof Ionicons>["name"];
  accessibilityLabel?: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 58,
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderRadius: 18,
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        backgroundColor: "white",
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <Ionicons
        name={icon}
        size={21}
        color={brand.primary}
        accessible={false}
        aria-hidden
      />
      <Txt style={{ flex: 1, fontSize: 14, lineHeight: 21, fontWeight: "700" }}>
        {label}
      </Txt>
      <Ionicons
        name="chevron-forward"
        size={18}
        color={brand.muted}
        accessible={false}
        aria-hidden
      />
    </Pressable>
  );
}

export function ParentHome({
  onFamily,
  onBehavior,
  onLessons,
}: {
  onFamily: () => void;
  onBehavior: () => void;
  onLessons: () => void;
}) {
  const a = useApp();
  const { width } = useWindowDimensions();
  const child = a.children.find((c) => c.id === a.selected);
  const lessons = a.publishedLessons;
  const completed = lessons.filter((l) =>
    a.done.includes(completionKey(a.selected, l.id)),
  ).length;
  const latest = [...lessons].sort((a, b) =>
    (b.published_at || "").localeCompare(a.published_at || ""),
  )[0];
  const next =
    [...lessons]
      .sort((a, b) =>
        (b.published_at || "").localeCompare(a.published_at || ""),
      )
      .find((l) => !a.done.includes(completionKey(a.selected, l.id))) || latest;
  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: width >= 800 ? "row" : "column", gap: 12 }}>
        <View style={{ flex: width >= 800 ? 1 : undefined, minWidth: 0 }}>
          <ChildSwitcher onAdd={onFamily} />
        </View>
        <View style={{ flex: width >= 800 ? 1 : undefined, minWidth: 0 }}>
          <BibleCard />
        </View>
      </View>
      <Txt
        accessibilityRole="header"
        style={{
          fontSize: 20,
          lineHeight: 28,
          fontWeight: "800",
          marginTop: 4,
        }}
      >
        Para acompanhar
      </Txt>
      <ActionGrid>
        <ActionCard
          title="Boletim escolar"
          description="PDF ou foto da escola"
          icon="document-text-outline"
          tint={brand.tints.blue}
          neutral
          accessibilityLabel="Enviar e ver boletins escolares"
          disabled={!child}
          onPress={() =>
            router.push({
              pathname: "/report",
              params: { childId: a.selected },
            })
          }
        />
        <ActionCard
          title="Casa e escola"
          description="Comportamento e cuidado"
          icon="heart-outline"
          tint={brand.tints.red}
          neutral
          accessibilityLabel="Escrever sobre comportamento"
          disabled={!child}
          onPress={onBehavior}
        />
      </ActionGrid>
      <HomeLink
        label="Histórico e participação"
        icon="time-outline"
        onPress={() => router.push("/history")}
      />
      <View style={[s.row, { justifyContent: "space-between", marginTop: 4 }]}>
        <Txt
          accessibilityRole="header"
          style={{ fontSize: 20, lineHeight: 28, fontWeight: "800" }}
        >
          Lições da turma
        </Txt>
        <Button
          label="Ver todas"
          accessibilityLabel="Ver todas as lições"
          secondary
          onPress={onLessons}
        />
      </View>
      {!!lessons.length ? (
        <Card style={{ gap: 10 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <View
              style={{
                width: 40,
                height: 40,
                borderRadius: 14,
                backgroundColor: brand.tints.turquoise,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Ionicons
                name="leaf-outline"
                size={23}
                color={brand.primary}
                accessible={false}
                aria-hidden
              />
            </View>
            <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
              <Txt style={{ fontWeight: "800", fontSize: 16, lineHeight: 23 }}>
                Aprender no seu tempo
              </Txt>
              <Txt style={{ fontSize: 13, lineHeight: 20, color: brand.muted }}>
                {completed} lições concluídas de {child?.name || "sua criança"}
              </Txt>
            </View>
          </View>
          {!!lessons.length && (
            <View
              accessibilityRole="progressbar"
              accessible
              accessibilityLabel={`Aprendizado de ${child?.name || "sua criança"}`}
              aria-valuemin={0}
              aria-valuemax={lessons.length}
              aria-valuenow={completed}
              aria-valuetext={`${completed} de ${lessons.length} lições concluídas`}
              accessibilityValue={{
                min: 0,
                max: lessons.length,
                now: completed,
                text: `${completed} de ${lessons.length} lições concluídas`,
              }}
              style={{
                height: 8,
                borderRadius: 4,
                backgroundColor: brand.tints.purple,
                overflow: "hidden",
              }}
            >
              <View
                style={{
                  height: 8,
                  borderRadius: 4,
                  backgroundColor: brand.primary,
                  width: `${(completed / lessons.length) * 100}%`,
                }}
              />
            </View>
          )}
          <Txt style={{ fontSize: 12, lineHeight: 19, color: brand.muted }}>
            {lessons.length
              ? "Cada descoberta faz parte do caminho, sem pressa."
              : "O acompanhamento começa quando a turma publicar a primeira lição."}
          </Txt>
        </Card>
      ) : (
        <Txt style={{ fontSize: 13, lineHeight: 20, color: brand.muted }}>
          0 lições concluídas de {child?.name || "sua criança"}
        </Txt>
      )}
      {next ? (
        <HomeLink
          label={next.title}
          accessibilityLabel={`Abrir lição ${next.title}`}
          icon="sparkles-outline"
          onPress={() =>
            router.push({ pathname: "/lesson", params: { id: next.id } })
          }
        />
      ) : (
        <EmptyState
          title="Nenhuma lição publicada ainda"
          description="As novas descobertas da turma aparecerão aqui."
        />
      )}
      <HomeLink
        label="Comunicação CAA"
        accessibilityLabel="Abrir comunicação CAA"
        icon="chatbubbles-outline"
        onPress={() => router.push("/caa")}
      />
    </View>
  );
}
