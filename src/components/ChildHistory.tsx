import React from "react";
import { useApp } from "../context/AppContext";
import { Card, Title, Txt } from "./UI";
export function ChildHistory({
  childId,
  classId,
}: { childId?: string; classId?: string } = {}) {
  const a = useApp();
  const id = childId || a.selected;
  const child = a.children.find((c) => c.id === id);
  const attendance = a.attendance
    .filter((v) => v.child_id === id && (!classId || v.class_id === classId))
    .sort((x, y) => y.meeting_date.localeCompare(x.meeting_date));
  const observations = a.observations
    .filter((v) => v.child_id === id)
    .sort((x, y) => y.created_at.localeCompare(x.created_at));
  return (
    <>
      <Card>
        <Title>Participação de {child?.name || "sua criança"}</Title>
        {!attendance.length && (
          <Txt>Nenhuma presença registrada para esta criança.</Txt>
        )}
        {attendance.map((v) => (
          <Txt key={v.id}>
            {new Date(v.meeting_date + "T12:00:00").toLocaleDateString("pt-BR")}{" "}
            • {v.status === "present" ? "Participou" : "Não participou"}
          </Txt>
        ))}
      </Card>
      <Card>
        <Title>Observações pedagógicas</Title>
        {!observations.length && (
          <Txt>Nenhuma observação registrada para esta criança.</Txt>
        )}
        {observations.map((v) => (
          <Card key={v.id}>
            <Txt>{new Date(v.created_at).toLocaleDateString("pt-BR")}</Txt>
            <Txt>{v.body}</Txt>
          </Card>
        ))}
      </Card>
    </>
  );
}
