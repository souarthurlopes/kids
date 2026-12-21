import React from "react";
import { Pressable, View, useWindowDimensions } from "react-native";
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
  neutral = false,
  featured = false,
}: {
  title: string;
  description: string;
  icon: IconName;
  tint?: string;
  accessibilityLabel: string;
  onPress: () => void;
  disabled?: boolean;
  horizontal?: boolean;
  neutral?: boolean;
  featured?: boolean;
}) {
  const { settings } = useApp();
  const { width } = useWindowDimensions();
  const compact = width < 600;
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
        padding: compact ? 14 : 18,
        borderRadius: 22,
        borderTopRightRadius: horizontal ? 22 : 34,
        backgroundColor: settings.contrast
          ? "white"
          : featured
            ? "#433051"
            : neutral
              ? "white"
              : tint,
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
            width: 42,
            height: 42,
            borderRadius: 15,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor:
              featured && !settings.contrast
                ? "#574160"
                : neutral
                  ? tint
                  : "#FFFFFFB3",
          }}
        >
          <Ionicons
            name={icon}
            size={22}
            color={
              featured && !settings.contrast ? brand.yellow : brand.primary
            }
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
            fontSize: featured ? 22 : horizontal ? 19 : compact ? 16 : 18,
            lineHeight: featured ? 29 : horizontal ? 26 : 24,
            color: featured && !settings.contrast ? "white" : brand.ink,
            fontWeight: "800",
          }}
        >
          {title}
        </Txt>
        <Txt
          style={{
            fontSize: 13,
            lineHeight: 19,
            color: featured && !settings.contrast ? "#EFE4F5" : brand.muted,
          }}
        >
          {description}
        </Txt>
      </View>
      {horizontal && (
        <Ionicons
          name="chevron-forward"
          size={21}
          color={featured && !settings.contrast ? "white" : brand.primary}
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

export function DashboardNav({
  tab,
  teacher,
  onSelect,
}: {
  tab: string;
  teacher: boolean;
  onSelect: (id: string) => void;
}) {
  const { settings } = useApp();
  const items: {
    label: string;
    id: string;
    icon: IconName;
    activeIcon: IconName;
  }[] = [
    { label: "Início", id: "home", icon: "home-outline", activeIcon: "home" },
    {
      label: "Lições",
      id: "lessons",
      icon: "book-outline",
      activeIcon: "book",
    },
    {
      label: teacher ? "Turma" : "Família",
      id: teacher ? "tracking" : "family",
      icon: "people-outline",
      activeIcon: "people",
    },
    {
      label: "CAA",
      id: "caa",
      icon: "chatbubbles-outline",
      activeIcon: "chatbubbles",
    },
    { label: "Mais", id: "more", icon: "grid-outline", activeIcon: "grid" },
  ];
  return (
    <View
      accessibilityLabel="Navegação principal"
      style={{
        width: "100%",
        maxWidth: 760,
        alignSelf: "center",
        paddingHorizontal: 12,
        paddingTop: 6,
        paddingBottom: 6,
        backgroundColor: brand.background,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          backgroundColor: "white",
          borderRadius: 26,
          padding: 4,
          borderWidth: settings.contrast ? 2 : 0,
          borderColor: "black",
          gap: 2,
        }}
      >
        {items.map(({ label, id, icon, activeIcon }) => {
          const selected =
            tab === id || (tab === "behavior" && id === "family");
          return (
            <Pressable
              key={id}
              accessibilityRole="button"
              accessibilityLabel={label}
              accessibilityState={{ selected }}
              aria-pressed={selected}
              onPress={() => onSelect(id)}
              style={({ pressed }) => ({
                flex: 1,
                minWidth: 0,
                minHeight: 60,
                paddingVertical: 6,
                alignItems: "center",
                justifyContent: "center",
                gap: 4,
                borderRadius: 18,
                opacity: pressed ? 0.65 : 1,
              })}
            >
              <View
                style={{
                  minWidth: 42,
                  height: 30,
                  borderRadius: 14,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: selected
                    ? brand.tints.purple
                    : "transparent",
                }}
              >
                <Ionicons
                  name={selected ? activeIcon : icon}
                  size={22}
                  color={selected ? brand.primary : brand.muted}
                  accessible={false}
                  aria-hidden={true}
                />
              </View>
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
