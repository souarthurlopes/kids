import React, { useState } from "react";
import { Modal, Pressable, ScrollView, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { childAuthConfigured } from "../../features/childAuth/service";
import { useApp } from "../../context/AppContext";
import { Role } from "../../data/content";
import { Button, Title, Txt, brand, s } from "../UI";

const profiles = [
  {
    role: "parent",
    label: "Pais",
    description: "Família e acompanhamento",
    icon: "heart-outline",
  },
  {
    role: "teacher",
    label: "Professores",
    description: "Turmas e planejamento",
    icon: "school-outline",
  },
  {
    role: "child",
    label: "Modo Kids",
    description: "Descobertas para a criança",
    icon: "planet-outline",
  },
] as const;

export function ProfileMenu({
  onSelect,
}: {
  onSelect: (role: Role) => Promise<void>;
}) {
  const a = useApp();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  if (a.role === "child") return null;
  const available = profiles.filter(
    (p) =>
      a.demo ||
      p.role === a.role ||
      (a.role === "parent" && p.role === "child" && !childAuthConfigured),
  );
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Trocar perfil"
        accessibilityState={{ expanded: open }}
        aria-expanded={open}
        aria-haspopup="dialog"
        onPress={() => setOpen(true)}
        style={({ pressed }) => ({
          minWidth: 48,
          minHeight: 50,
          borderRadius: 16,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "white",
          opacity: pressed ? 0.65 : 1,
        })}
      >
        <Ionicons
          name="person-circle-outline"
          size={25}
          color={brand.primary}
          accessible={false}
          aria-hidden
        />
      </Pressable>
      <Modal
        visible={open}
        transparent
        animationType="none"
        onRequestClose={() => setOpen(false)}
      >
        <View
          style={{
            flex: 1,
            justifyContent: "center",
            padding: 20,
            backgroundColor: "#29243A66",
          }}
        >
          <Pressable
            accessible={false}
            importantForAccessibility="no"
            onPress={() => setOpen(false)}
            style={{ position: "absolute", inset: 0 }}
          />
          <ScrollView
            keyboardShouldPersistTaps="handled"
            style={{
              flexGrow: 0,
              maxHeight: "85%",
              width: "100%",
              maxWidth: 440,
              alignSelf: "center",
              borderRadius: 24,
              backgroundColor: brand.background,
            }}
            contentContainerStyle={{ padding: 20, gap: 12 }}
          >
            <View style={[s.row, { justifyContent: "space-between" }]}>
              <Title>Seu espaço</Title>
              <Button
                label="Fechar"
                accessibilityLabel="Fechar perfis"
                secondary
                onPress={() => setOpen(false)}
              />
            </View>
            <Txt style={s.muted}>
              {a.demo
                ? "Explore os perfis de demonstração."
                : "Escolha como deseja usar o Power Kids."}
            </Txt>
            {!!notice && <Txt accessibilityRole="alert">{notice}</Txt>}
            {available.map((p) => (
              <Pressable
                key={p.role}
                accessibilityRole="button"
                accessibilityLabel={p.label}
                accessibilityState={{
                  selected: a.role === p.role,
                  disabled: busy,
                }}
                aria-pressed={a.role === p.role}
                disabled={busy}
                onPress={async () => {
                  setNotice("");
                  setBusy(true);
                  try {
                    await onSelect(p.role);
                    setOpen(false);
                  } catch (error) {
                    setNotice(
                      error instanceof Error
                        ? error.message
                        : "Não foi possível abrir esse perfil.",
                    );
                  } finally {
                    setBusy(false);
                  }
                }}
                style={({ pressed }) => ({
                  flexDirection: "row",
                  gap: 12,
                  alignItems: "center",
                  minHeight: 76,
                  padding: 14,
                  borderRadius: 18,
                  backgroundColor: a.role === p.role ? brand.primary : "white",
                  opacity: pressed ? 0.7 : 1,
                })}
              >
                <Ionicons
                  name={p.icon}
                  size={25}
                  color={a.role === p.role ? "white" : brand.primary}
                  accessible={false}
                  aria-hidden
                />
                <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
                  <Txt
                    style={{
                      fontSize: 17,
                      lineHeight: 24,
                      fontWeight: "800",
                      color: a.role === p.role ? "white" : brand.ink,
                    }}
                  >
                    {p.label}
                  </Txt>
                  <Txt
                    style={{
                      fontSize: 13,
                      lineHeight: 19,
                      color: a.role === p.role ? "#F3EAF7" : brand.muted,
                    }}
                  >
                    {p.role === "child" && !a.demo
                      ? "Acesso infantil neste aparelho, sem troca para adultos."
                      : p.description}
                  </Txt>
                </View>
                <Ionicons
                  name={
                    a.role === p.role ? "checkmark-circle" : "chevron-forward"
                  }
                  size={20}
                  color={a.role === p.role ? "white" : brand.muted}
                  accessible={false}
                  aria-hidden
                />
              </Pressable>
            ))}
          </ScrollView>
        </View>
      </Modal>
    </>
  );
}
