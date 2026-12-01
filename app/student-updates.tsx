import React, { useState } from "react";
import { View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useApp } from "../src/context/AppContext";
import { Button, Page, Title, Txt, s } from "../src/components/UI";
import { teacherChild, UpdateKind } from "../src/features/updates/updateModel";
import { useUpdates } from "../src/features/updates/useUpdates";
import { UpdatesList } from "../src/features/updates/UpdatesList";
function StudentFeed({ childId, kind }: { childId: string; kind: UpdateKind }) {
  const feed = useUpdates(kind, childId);
  return (
    <UpdatesList {...feed} onMore={feed.loadMore} onReload={feed.reload} />
  );
}
export default function StudentUpdates() {
  const a = useApp();
  const params = useLocalSearchParams<{ childId?: string; classId?: string }>();
  const [kind, setKind] = useState<UpdateKind>("day");
  const child = teacherChild(
    a,
    typeof params.childId === "string" ? params.childId : "",
    typeof params.classId === "string" ? params.classId : "",
  );
  return (
    <Page title="Escuta e acompanhamento">
      {!a.ready ? (
        <Txt>Carregando…</Txt>
      ) : !child ? (
        <Txt>Esta criança não está disponível para o seu perfil ou turma.</Txt>
      ) : (
        <>
          <Title>{child.name}</Title>
          {a.demo && (
            <Txt style={s.muted}>
              Demonstração: registros locais, sem privacidade real entre os
              perfis simulados do aparelho.
            </Txt>
          )}
          <View style={s.row}>
            <Button
              label="Relatos da criança"
              secondary={kind !== "day"}
              onPress={() => setKind("day")}
            />
            <Button
              label="Casa e escola"
              secondary={kind !== "family"}
              onPress={() => setKind("family")}
            />
          </View>
          <Txt>
            {kind === "day"
              ? "O que a criança contou no Modo Kids. Estes relatos são consultados apenas pelos professores autorizados."
              : "Registros compartilhados pelos responsáveis sobre a escola e a convivência em casa."}
          </Txt>
          <StudentFeed
            key={`${child.id}:${kind}`}
            childId={child.id}
            kind={kind}
          />
        </>
      )}
    </Page>
  );
}
