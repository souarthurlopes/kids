import React from "react";
import { View } from "react-native";
import { useApp } from "../../context/AppContext";
import { Txt, brand } from "../../components/UI";

export function TeacherOverview() {
  const a = useApp();
  const enrolled = new Set(
    a.enrollments
      .filter((e) => a.classes.some((c) => c.id === e.class_id))
      .map((e) => e.child_id),
  );
  const students = a.children.filter((c) => enrolled.has(c.id)).length;
  const items = [
    { label: "Crianças", value: students, color: brand.tints.blue },
    { label: "Turmas", value: a.classes.length, color: brand.tints.yellow },
    {
      label: "Publicações",
      value: a.lessonPlans.filter((p) => !!p.published_at).length,
      color: brand.tints.turquoise,
    },
  ];
  return (
    <View style={{ flexDirection: "row", gap: 8 }}>
      {items.map((item) => (
        <View
          key={item.label}
          style={{
            flex: 1,
            minWidth: 0,
            padding: 12,
            borderRadius: 20,
            backgroundColor: a.settings.contrast ? "white" : item.color,
            borderWidth: a.settings.contrast ? 2 : 0,
            borderColor: "black",
            gap: 4,
          }}
        >
          <Txt style={{ fontSize: 26, lineHeight: 32, fontWeight: "800" }}>
            {item.value}
          </Txt>
          <Txt style={{ fontSize: 11, lineHeight: 17, fontWeight: "600" }}>
            {item.label}
          </Txt>
        </View>
      ))}
    </View>
  );
}
