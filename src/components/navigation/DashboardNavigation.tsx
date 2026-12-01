import React from "react";
import { Pressable, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Txt, brand } from "../UI";
import { useApp } from "../../context/AppContext";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

/** A single touch target: the entire card opens its destination. */
export function ActionCard({
  title,
  description,
  icon,
  tint = brand.tints.purple,
  accessibilityLabel,
  onPress,
  disabled = false,
  horizontal = false,
}: {
  title: string;
  description: string;
  icon: IconName;
  tint?: string;
  accessibilityLabel: string;
  onPress: () => void;
  disabled?: boolean;
  horizontal?: boolean;
}) {
  const { settings } = useApp();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        flexGrow: horizontal ? 0 : 1,
        flexBasis: horizontal ? "auto" : settings.large ? "100%" : "45%",
        minWidth: 0,
        padding: 16,
        borderRadius: 20,
        backgroundColor: settings.contrast ? "white" : tint,
        borderWidth: settings.contrast ? 2 : 0,
        borderColor: "black",
        opacity: disabled ? 0.5 : pressed ? 0.72 : 1,
        flexDirection: horizontal ? "row" : "column",
        alignItems: horizontal ? "center" : "stretch",
        gap: 10,
      })}
    >
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <View
          style={{
            width: 40,
            height: 40,
            borderRadius: 13,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: settings.contrast ? "white" : "#FFFFFFB3",
          }}
        >
          <Ionicons
            name={icon}
            size={23}
            color={brand.primary}
            accessible={false}
            aria-hidden={true}
          />
        </View>
        {!horizontal && (
          <Ionicons
            name="arrow-forward"
            size={18}
            color={brand.primary}
            accessible={false}
            aria-hidden={true}
          />
        )}
      </View>
      <View style={{ flex: horizontal ? 1 : undefined, minWidth: 0, gap: 4 }}>
        <Txt
          accessibilityRole="header"
          style={{
            fontSize: horizontal ? 23 : 18,
            lineHeight: horizontal ? 30 : 25,
            fontWeight: "800",
          }}
        >
          {title}
        </Txt>
        <Txt style={{ fontSize: 13, lineHeight: 19, color: brand.muted }}>
          {description}
        </Txt>
      </View>
      {horizontal && (
        <Ionicons
          name="chevron-forward"
          size={21}
          color={brand.primary}
          accessible={false}
          aria-hidden={true}
        />
      )}
    </Pressable>
  );
}

export function ActionGrid({ children }: { children: React.ReactNode }) {
  return (
    <View
      style={{
        flexDirection: "row",
        flexWrap: "wrap",
        alignItems: "stretch",
        gap: 10,
      }}
    >
      {children}
    </View>
  );
}

export function ProfileButton({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => ({
        flex: 1,
        minWidth: 0,
        minHeight: 48,
        paddingHorizontal: 6,
        paddingVertical: 10,
        justifyContent: "center",
        alignItems: "center",
        borderRadius: 12,
        backgroundColor: selected ? brand.primary : "transparent",
        opacity: pressed ? 0.75 : 1,
      })}
    >
      <Txt
        style={{
          fontSize: 13,
          lineHeight: 20,
          fontWeight: "700",
          textAlign: "center",
          color: selected ? "white" : brand.muted,
        }}
      >
        {label}
      </Txt>
    </Pressable>
  );
}

export function DashboardNav({
  tab,
  teacher,
  onSelect,
}: {
  tab: string;
  teacher: boolean;
  onSelect: (id: string) => void;
}) {
  const items: { label: string; id: string; icon: IconName }[] = [
    { label: "Início", id: "home", icon: "home-outline" },
    { label: "Lições", id: "lessons", icon: "book-outline" },
    {
      label: teacher ? "Turma" : "Família",
      id: teacher ? "tracking" : "family",
      icon: "people-outline",
    },
    { label: "CAA", id: "caa", icon: "chatbubbles-outline" },
    { label: "Mais", id: "more", icon: "grid-outline" },
  ];
  return (
    <View
      accessibilityLabel="Navegação principal"
      style={{
        width: "100%",
        maxWidth: 700,
        alignSelf: "center",
        paddingHorizontal: 10,
        paddingTop: 6,
        paddingBottom: 8,
        backgroundColor: brand.background,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          backgroundColor: "white",
          borderRadius: 22,
          padding: 4,
          gap: 2,
        }}
      >
        {items.map(({ label, id, icon }) => {
          const selected =
            tab === id || (tab === "behavior" && id === "family");
          return (
            <Pressable
              key={id}
              accessibilityRole="button"
              accessibilityLabel={label}
              accessibilityState={{ selected }}
              onPress={() => onSelect(id)}
              style={({ pressed }) => ({
                flex: 1,
                minWidth: 0,
                minHeight: 60,
                paddingVertical: 8,
                alignItems: "center",
                justifyContent: "center",
                gap: 3,
                borderRadius: 18,
                backgroundColor: selected ? brand.tints.purple : "transparent",
                opacity: pressed ? 0.65 : 1,
              })}
            >
              <Ionicons
                name={icon}
                size={22}
                color={selected ? brand.primary : brand.muted}
                accessible={false}
                aria-hidden={true}
              />
              <Txt
                style={{
                  fontSize: 11,
                  lineHeight: 17,
                  fontWeight: selected ? "800" : "600",
                  color: selected ? brand.primary : brand.muted,
                  textAlign: "center",
                }}
              >
                {label}
              </Txt>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
