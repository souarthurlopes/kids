import React from "react";
import { View } from "react-native";
import { Button, Card, Title, Txt, s } from "../../components/UI";
import { ChildUpdate, feelings, updateDate } from "./updateModel";
export function UpdatesList({
  items,
  loading,
  error,
  more,
  onMore,
  onReload,
  onRemove,
}: {
  items: ChildUpdate[];
  loading: boolean;
  error: string;
  more: boolean;
  onMore: () => void;
  onReload: () => void;
  onRemove?: (id: string) => void;
}) {
  return (
    <>
      <Button
        label="Atualizar registros"
        secondary
        disabled={loading}
        onPress={onReload}
      />
      {!!error && (
        <View style={{ gap: 8 }}>
          <Txt accessibilityRole="alert">{error}</Txt>
          <Button
            label="Tentar carregar registros"
            secondary
            onPress={onReload}
          />
        </View>
      )}
      {!loading && !error && !items.length && (
        <Txt>Nenhum registro enviado ainda.</Txt>
      )}
      {items.map((r) => (
        <Card key={r.id}>
          <Txt style={s.muted}>{updateDate(r.created_at)}</Txt>
          {r.kind === "day" ? (
            <>
              <Title>
                {r.mood
                  ? feelings.find((f) => f.id === r.mood)?.label ||
                    "Relato do dia"
                  : "Relato do dia"}
              </Title>
              {!!r.body && <Txt>{r.body}</Txt>}
            </>
          ) : (
            <>
              <Txt style={{ fontWeight: "800" }}>Na escola</Txt>
              <Txt>{r.school_body || "Sem comentário para este ambiente."}</Txt>
              <Txt style={{ fontWeight: "800" }}>Em casa</Txt>
              <Txt>{r.home_body || "Sem comentário para este ambiente."}</Txt>
              {onRemove && (
                <Button
                  label="Remover meu registro"
                  secondary
                  onPress={() => onRemove(r.id)}
                />
              )}
            </>
          )}
        </Card>
      ))}
      {loading && (
        <Txt accessibilityLiveRegion="polite">Carregando registros…</Txt>
      )}
      {more && !error && (
        <Button
          label="Carregar mais registros"
          disabled={loading}
          secondary
          onPress={onMore}
        />
      )}
    </>
  );
}
