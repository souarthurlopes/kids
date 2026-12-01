import React, { useState, useCallback } from "react";
import {
  View,
  Pressable,
  TextInput,
  Switch,
  useWindowDimensions,
} from "react-native";
import { router, useFocusEffect } from "expo-router";
import { formatLessonReference } from "../src/types/lessons";
import { useApp } from "../src/context/AppContext";
import { FamilyUpdates } from "../src/features/updates/FamilyUpdates";
import { completionKey } from "../src/data/content";
import { Page, Card, Title, Txt, Button, s, brand } from "../src/components/UI";
export default function Home() {
  const a = useApp();
  const { width } = useWindowDimensions();
  const [tab, setTab] = useState("home"),
    [name, setName] = useState(""),
    [age, setAge] = useState("7"),
    [consent, setConsent] = useState(false),
    [notice, setNotice] = useState(""),
    [refreshing, setRefreshing] = useState(false);
  useFocusEffect(
    useCallback(() => {
      let active = true;
      a.refreshLessons().catch((e) => {
        if (active) setNotice(e.message);
      });
      return () => {
        active = false;
      };
    }, [a.refreshLessons]),
  );
  const child = a.children.find((c) => c.id === a.selected);
  const kids = a.role === "child";
  const lessons =
    a.role === "teacher"
      ? a.lessonPlans.filter((p) => !!p.published_at)
      : a.publishedLessons;
  const completed = lessons.filter((l) =>
    a.done.includes(completionKey(a.selected, l.id)),
  ).length;
  return (
    <View style={{ flex: 1, backgroundColor: brand.background }}>
      <Page
        key={tab}
        back={tab !== "home"}
        onBack={() => setTab("home")}
        headerRight={
          tab === "home" ? (
            <Button
              label={kids ? "Adultos" : a.demo ? "Entrar" : "Conta"}
              accessibilityLabel={
                kids ? "Espaço dos adultos" : a.demo ? "Entrar" : "Minha conta"
              }
              secondary
              style={{ paddingHorizontal: 12 }}
              onPress={() => router.push(kids ? "/parent-gate" : "/auth")}
            />
          ) : undefined
        }
      >
        <Txt style={s.label}>
          {kids
            ? "MEU UNIVERSO DE DESCOBERTAS"
            : a.role === "teacher"
              ? "ESPAÇO DO PROFESSOR"
              : "CUIDAR, APRENDER E CRESCER"}
        </Txt>
        <View style={{ gap: 4, minWidth: 0, width: "100%" }}>
          <Title>
            {kids
              ? `Olá, ${child?.name || "pequeno explorador"}! ☀️`
              : `Olá, ${a.name.split(" ")[0]}! ☀️`}
          </Title>
          <Txt style={{ fontSize: 16, lineHeight: 24, color: brand.muted }}>
            {kids
              ? "Seu jeito de aprender faz parte da nossa aventura."
              : "Que bom ter você aqui. Vamos crescer em amor hoje?"}
          </Txt>
        </View>
        {tab === "home" && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Abrir Bíblia"
            onPress={() => router.push("/bible")}
          >
            <Card
              style={{
                backgroundColor: brand.tints.turquoise,
                flexDirection: "row",
                alignItems: "center",
                gap: 12,
              }}
            >
              {!a.settings.quiet && (
                <Txt style={{ fontSize: 34, lineHeight: 46 }}>📖</Txt>
              )}
              <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
                <Title>Bíblia</Title>
                <Txt>
                  Leia ou ouça a Palavra de Deus. Escolha um livro e comece.
                </Txt>
                <Txt style={{ fontWeight: "800", color: brand.primary }}>
                  Abrir Bíblia →
                </Txt>
              </View>
            </Card>
          </Pressable>
        )}
        {!kids && (
          <View style={s.row}>
            {(["parent", "teacher", "child"] as const)
              .filter(
                (r) =>
                  a.demo ||
                  r === a.role ||
                  (a.role === "parent" && r === "child"),
              )
              .map((r) => (
                <Button
                  key={r}
                  label={
                    r === "parent"
                      ? "Pais"
                      : r === "teacher"
                        ? "Professores"
                        : "Modo Kids"
                  }
                  style={{ paddingHorizontal: 10 }}
                  secondary={a.role !== r}
                  onPress={() => {
                    a.setRole(r);
                    setTab("home");
                  }}
                />
              ))}
          </View>
        )}
        {a.role === "parent" && (
          <View style={s.row}>
            {a.children.map((c) => (
              <Pressable
                key={c.id}
                accessibilityRole="button"
                accessibilityLabel={`Selecionar ${c.name}`}
                onPress={() => a.setSelected(c.id)}
                style={{
                  minHeight: 52,
                  flexBasis: "45%",
                  backgroundColor:
                    c.id === a.selected ? brand.tints.purple : "white",
                  borderRadius: 18,
                  padding: 10,
                  maxWidth: "100%",
                  flexGrow: 1,
                  borderWidth: 0,
                }}
              >
                <View
                  style={{ flexDirection: "row", alignItems: "center", gap: 6 }}
                >
                  <Txt style={{ fontSize: 20, lineHeight: 28 }}>{c.avatar}</Txt>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Txt
                      style={{
                        fontSize: 14,
                        lineHeight: 20,
                        fontWeight: "800",
                      }}
                    >
                      {c.name}
                    </Txt>
                    <Txt style={{ fontSize: 12, lineHeight: 18 }}>
                      {c.age} anos
                    </Txt>
                  </View>
                  {a.selected === c.id && <Txt style={{ fontSize: 14 }}>✓</Txt>}
                </View>
              </Pressable>
            ))}
          </View>
        )}
        {!kids && (
          <View style={s.row}>
            <Button
              label={a.role === "teacher" ? "Ver turma" : "Histórico"}
              accessibilityLabel={
                a.role === "teacher"
                  ? "Acompanhamento de turma"
                  : "Histórico e participação"
              }
              style={{ flex: 1, minWidth: 120 }}
              secondary
              onPress={() =>
                router.push(a.role === "teacher" ? "/classroom" : "/history")
              }
            />
            {a.role === "teacher" && (
              <Button
                label="Planejar aula"
                accessibilityLabel="Planejamento e observações"
                style={{ flex: 1, minWidth: 120 }}
                onPress={() => router.push("/teacher")}
              />
            )}
          </View>
        )}
        {a.role === "parent" && (tab === "home" || tab === "family") && (
          <Card style={{ backgroundColor: brand.tints.blue }}>
            <Title>Boletim escolar</Title>
            <Txt>
              Compartilhe o boletim recebido da escola de{" "}
              {child?.name || "sua criança"} com os professores do Power Kids.
            </Txt>
            <Button
              label="Enviar e ver boletins escolares"
              disabled={!child}
              onPress={() =>
                router.push({
                  pathname: "/report",
                  params: { childId: a.selected },
                })
              }
            />
          </Card>
        )}
        {kids && child && tab === "home" && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Contar como foi meu dia"
            onPress={() => router.push("/my-day")}
          >
            <Card style={{ backgroundColor: brand.tints.blue }}>
              <Title>Como foi seu dia?</Title>
              <Txt>Conte aos professores como você está.</Txt>
              <Txt style={{ color: brand.primary, fontWeight: "800" }}>
                Contar meu dia →
              </Txt>
            </Card>
          </Pressable>
        )}
        {a.role === "parent" && tab === "home" && (
          <Card style={{ backgroundColor: brand.tints.purple }}>
            <Title>Casa e escola</Title>
            <Txt>
              Compartilhe com os professores como {child?.name || "sua criança"}{" "}
              está na escola e em casa.
            </Txt>
            <Button
              label="Escrever sobre comportamento"
              disabled={!child}
              onPress={() => setTab("behavior")}
            />
          </Card>
        )}
        {a.role === "parent" && (tab === "family" || tab === "behavior") && (
          <View accessibilityRole="tablist" style={s.row}>
            {[
              ["family", "Família"],
              ["behavior", "Comportamento"],
            ].map(([id, label]) => (
              <Pressable
                key={id}
                accessibilityRole="tab"
                accessibilityLabel={label}
                accessibilityState={{ selected: tab === id }}
                aria-selected={tab === id}
                onPress={() => setTab(id)}
                style={{
                  minHeight: 48,
                  paddingVertical: 12,
                  paddingHorizontal: 16,
                  borderRadius: 14,
                  backgroundColor:
                    tab === id ? brand.primary : brand.tints.purple,
                }}
              >
                <Txt
                  style={{
                    color: tab === id ? "white" : brand.primary,
                    fontWeight: "700",
                  }}
                >
                  {label}
                </Txt>
              </Pressable>
            ))}
          </View>
        )}
        {a.role === "parent" && tab === "behavior" && (
          <FamilyUpdates key={a.selected} childId={a.selected} />
        )}
        {!!(notice || a.error) && (
          <Txt accessibilityRole="alert">{notice || a.error}</Txt>
        )}
        {(tab === "home" || tab === "lessons") && (
          <>
            {tab === "home" && !kids && (
              <Card
                style={{
                  backgroundColor: brand.tints.yellow,
                  padding: width < 600 ? 16 : 24,
                }}
              >
                <Txt style={s.label}>UMA NOVA AVENTURA A CADA DIA</Txt>
                <Txt
                  accessibilityRole="header"
                  style={{
                    fontSize: width < 600 ? 23 : 28,
                    lineHeight: width < 600 ? 31 : 37,
                    fontWeight: "800",
                  }}
                >
                  Fé que conecta. Amor que transforma.
                </Txt>
                <Txt>
                  Um espaço para acolher cada criança, respeitar seu tempo e
                  descobrir o amor de Jesus.
                </Txt>
                <Button
                  label="Explorar lições"
                  onPress={() => setTab("lessons")}
                />
              </Card>
            )}
            <View style={[s.row, { justifyContent: "space-between" }]}>
              <Title>Lições da turma</Title>
              {!a.demo && (
                <Button
                  label={refreshing ? "Atualizando…" : "Atualizar lições"}
                  secondary
                  disabled={refreshing}
                  onPress={async () => {
                    setRefreshing(true);
                    try {
                      await a.refreshLessons();
                      setNotice("");
                    } catch (e) {
                      setNotice(
                        e instanceof Error
                          ? e.message
                          : "Não foi possível atualizar.",
                      );
                    } finally {
                      setRefreshing(false);
                    }
                  }}
                />
              )}
              <Txt style={s.muted}>
                {a.role === "teacher"
                  ? "Publicações das suas turmas"
                  : `${completed} lições concluídas de ${child?.name || "sua criança"}`}
              </Txt>
            </View>
            {!lessons.length && (
              <Card>
                <Title>Nenhuma lição publicada ainda</Title>
                <Txt>
                  {kids
                    ? "Seu professor vai compartilhar as lições da turma aqui."
                    : a.role === "teacher"
                      ? "Crie e publique uma lição para suas turmas."
                      : `As lições aparecerão aqui quando forem publicadas para a turma de ${child?.name || "sua criança"}.`}
                </Txt>
                {a.role === "teacher" && (
                  <Button
                    label="Criar e publicar lições"
                    onPress={() => router.push("/teacher")}
                  />
                )}
              </Card>
            )}
            <View
              style={{
                flexDirection: width >= 800 ? "row" : "column",
                gap: 12,
              }}
            >
              {lessons.map((l) => (
                <Pressable
                  key={l.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Abrir lição ${l.title}`}
                  onPress={() =>
                    router.push({ pathname: "/lesson", params: { id: l.id } })
                  }
                  style={{ flex: 1, minWidth: 0 }}
                >
                  <Card
                    style={{
                      backgroundColor: brand.tints.blue,
                      height: "100%",
                      flexDirection: width < 800 ? "row" : "column",
                      alignItems: width < 800 ? "center" : "stretch",
                    }}
                  >
                    {!a.settings.quiet && (
                      <Txt
                        style={{
                          fontSize: width < 800 ? 32 : 38,
                          lineHeight: width < 800 ? 44 : 52,
                        }}
                      >
                        📖
                      </Txt>
                    )}
                    <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
                      <Txt style={s.label}>
                        {formatLessonReference(l.scripture) || "Lição da turma"}
                      </Txt>
                      <Txt
                        style={{
                          fontSize: width < 600 ? 19 : 21,
                          lineHeight: width < 600 ? 26 : 29,
                          fontWeight: "800",
                        }}
                      >
                        {l.title}
                      </Txt>
                      <Txt>
                        {a.done.includes(completionKey(a.selected, l.id))
                          ? "✓ Vamos descobrir de novo?"
                          : "Abrir lição →"}
                      </Txt>
                    </View>
                  </Card>
                </Pressable>
              ))}
            </View>
            {!kids && (
              <View style={{ gap: 12 }}>
                <Card style={{ backgroundColor: brand.tints.turquoise }}>
                  <Title>Cada voz tem seu jeito</Title>
                  <Txt>
                    Cartões para comunicar desejos, sentimentos e necessidades.
                    Em casa e na aula.
                  </Txt>
                  <Button
                    label="Abrir comunicação CAA"
                    secondary
                    onPress={() => router.push("/caa")}
                  />
                </Card>
              </View>
            )}
          </>
        )}
        {tab === "family" && a.role === "parent" && (
          <Card>
            <Title>Minha família</Title>
            {a.children.map((c) => (
              <Txt key={c.id}>
                {c.avatar} {c.name} · {c.age} anos
              </Txt>
            ))}
            {a.role === "parent" && (
              <>
                <TextInput
                  accessibilityLabel="Nome da criança"
                  placeholder="Nome da criança"
                  value={name}
                  onChangeText={setName}
                  style={s.input}
                />
                <TextInput
                  accessibilityLabel="Idade"
                  value={age}
                  onChangeText={setAge}
                  keyboardType="number-pad"
                  style={s.input}
                />
                <View style={s.row}>
                  <Switch
                    accessibilityLabel="Consentimento do responsável"
                    value={consent}
                    onValueChange={setConsent}
                  />
                  <Txt style={{ flex: 1 }}>
                    Sou responsável e autorizo o acompanhamento da criança.
                  </Txt>
                </View>
                <Button
                  label="Adicionar criança"
                  onPress={() => {
                    if (!consent) {
                      setNotice("Confirme o consentimento do responsável.");
                      return;
                    }
                    a.addChild(name, Number(age))
                      .then(() => {
                        setName("");
                        setNotice("Criança adicionada.");
                      })
                      .catch((e) => setNotice(e.message));
                  }}
                />
                <Txt>Avatar de {child?.name}</Txt>
                <View style={s.row}>
                  {["🌻", "🦁", "🐑", "🐳", "🦋"].map((v) => (
                    <Button
                      key={v}
                      label={v}
                      secondary
                      onPress={() =>
                        a.setAvatar(v).catch((e) => setNotice(e.message))
                      }
                    />
                  ))}
                </View>
              </>
            )}
          </Card>
        )}
        {tab === "more" && (
          <Card>
            <Title>Do seu jeito</Title>
            {(
              [
                ["contrast", "Alto contraste"],
                ["quiet", "Reduzir estímulos"],
                ["large", "Texto ampliado"],
              ] as const
            ).map(([key, label]) => (
              <View
                key={key}
                style={[s.row, { justifyContent: "space-between" }]}
              >
                <Txt style={{ flex: 1 }}>{label}</Txt>
                <Switch
                  accessibilityLabel={label}
                  value={a.settings[key]}
                  onValueChange={(v) => a.updateSettings({ [key]: v })}
                />
              </View>
            ))}
            <Txt>As preferências são individuais para cada criança.</Txt>
            <Card>
              <Txt style={{ fontWeight: "800" }}>
                Comunicação com responsáveis
              </Txt>
              <Txt>
                {a.demo
                  ? "Exemplo fictício: “Nesta semana vamos conversar sobre bondade. Que tal praticar uma atitude de ajuda em família?”"
                  : "O envio real de mensagens ainda não está disponível."}
              </Txt>
              <Txt style={s.muted}>
                Mensagens e notificações reais continuam pendentes.
              </Txt>
            </Card>
            <Button
              label="Sair da conta"
              secondary
              onPress={() => a.signOut().catch((e) => setNotice(e.message))}
            />
          </Card>
        )}
        <Txt style={{ textAlign: "center", fontSize: 12, color: brand.muted }}>
          Cada criança tem seu tempo. Cada descoberta importa.
          {a.demo ? " • Demonstração com dados fictícios" : ""}
        </Txt>
      </Page>
      {!kids && (
        <View
          style={{
            flexDirection: "row",
            backgroundColor: brand.background,
            borderTopWidth: 0,
            padding: 4,
          }}
        >
          {[
            ["Início", "home", "⌂"],
            ["Lições", "lessons", "📖"],
            [
              a.role === "teacher" ? "Turma" : "Família",
              a.role === "teacher" ? "tracking" : "family",
              "♡",
            ],
            ["CAA", "caa", "💬"],
            ["Mais", "more", "☷"],
          ].map(([label, id, icon]) => (
            <Pressable
              key={id}
              accessibilityRole="button"
              accessibilityLabel={label}
              onPress={() =>
                id === "caa"
                  ? router.push("/caa")
                  : id === "tracking"
                    ? router.push("/classroom")
                    : setTab(id)
              }
              style={{
                flex: 1,
                minWidth: 0,
                minHeight: 60,
                alignItems: "center",
                justifyContent: "center",
                borderRadius: 14,
                backgroundColor:
                  tab === id || (tab === "behavior" && id === "family")
                    ? brand.tints.purple
                    : "transparent",
              }}
            >
              <Txt style={{ fontSize: 20, lineHeight: 25 }}>{icon}</Txt>
              <Txt style={{ fontSize: 11, fontWeight: "700" }}>{label}</Txt>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}
