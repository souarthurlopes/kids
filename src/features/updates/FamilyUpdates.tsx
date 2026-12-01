import React, { useState } from "react";
import { View, TextInput } from "react-native";
import { useApp } from "../../context/AppContext";
import { Button, Card, Title, Txt, brand, s } from "../../components/UI";
import { sendFamily, removeFamily } from "./updateService";
import { updateError } from "./updateModel";
import { useUpdates } from "./useUpdates";
import { UpdatesList } from "./UpdatesList";
export function FamilyUpdates({ childId }: { childId: string }) {
  const a = useApp();
  const child = a.children.find((c) => c.id === childId);
  const feed = useUpdates("family", childId);
  const [school, setSchool] = useState(""),
    [home, setHome] = useState(""),
    [busy, setBusy] = useState(false),
    [notice, setNotice] = useState(""),
    [confirm, setConfirm] = useState<string>();
  if (a.role !== "parent" || !child)
    return <Txt>Selecione um filho para registrar o acompanhamento.</Txt>;
  return (
    <>
      <Card style={{ backgroundColor: brand.tints.blue }}>
        <Title>Casa e escola · {child.name}</Title>
        <Txt>
          Conte como a criança está. Seus registros ficam disponíveis para você
          e para os professores autorizados da turma.
        </Txt>
        {a.demo && (
          <Txt style={s.muted}>
            Demonstração: registros guardados somente neste aparelho.
          </Txt>
        )}
        <Txt style={{ fontWeight: "700" }}>Na escola</Txt>
        <TextInput
          accessibilityLabel="Comportamento na escola"
          placeholder="Como têm sido a convivência, as atividades e a rotina na escola?"
          multiline
          textAlignVertical="top"
          maxLength={2000}
          value={school}
          onChangeText={setSchool}
          editable={!busy}
          style={[s.input, { minHeight: 125 }]}
        />
        <Txt style={{ fontWeight: "700" }}>Em casa</Txt>
        <TextInput
          accessibilityLabel="Comportamento em casa"
          placeholder="Como estão a rotina, as relações e os sentimentos em casa?"
          multiline
          textAlignVertical="top"
          maxLength={2000}
          value={home}
          onChangeText={setHome}
          editable={!busy}
          style={[s.input, { minHeight: 125 }]}
        />
        <Txt style={s.muted}>
          Preencha um ou os dois ambientes. Até 2.000 caracteres por campo.
        </Txt>
        <Button
          label={busy ? "Salvando…" : "Compartilhar acompanhamento"}
          disabled={busy}
          onPress={async () => {
            setBusy(true);
            setNotice("");
            try {
              await sendFamily(childId, a.role, a.demo, school, home);
              setSchool("");
              setHome("");
              setNotice(
                a.demo
                  ? "Registro guardado neste aparelho para os perfis de pais e professores."
                  : "Acompanhamento compartilhado com os professores autorizados.",
              );
              feed.reload();
            } catch (e) {
              setNotice(updateError(e));
            } finally {
              setBusy(false);
            }
          }}
        />
        {!!notice && <Txt accessibilityRole="alert">{notice}</Txt>}
      </Card>
      <Title>Histórico da família</Title>
      {confirm && (
        <Card>
          <Txt>Remover este registro do acompanhamento compartilhado?</Txt>
          <View style={s.row}>
            <Button
              label="Cancelar remoção"
              secondary
              disabled={busy}
              onPress={() => setConfirm(undefined)}
            />
            <Button
              label="Confirmar remoção do registro"
              disabled={busy}
              onPress={async () => {
                setBusy(true);
                setNotice("");
                try {
                  await removeFamily(confirm, childId, a.role, a.demo);
                  setConfirm(undefined);
                  feed.reload();
                } catch (e) {
                  setNotice(updateError(e));
                } finally {
                  setBusy(false);
                }
              }}
            />
          </View>
        </Card>
      )}
      <UpdatesList
        {...feed}
        onMore={feed.loadMore}
        onReload={feed.reload}
        onRemove={busy ? undefined : setConfirm}
      />
    </>
  );
}
