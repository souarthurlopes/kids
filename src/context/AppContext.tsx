import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useRef,
} from "react";
import {
  LessonPlan,
  LessonInput,
  Enrollment,
  prepareLesson,
  publishedForChild,
  normalizePlan,
} from "../types/lessons";
import {
  kidsLockKey,
  readKidsLock,
  saveKidsLock,
} from "../features/kids/kidsLock";
import { AppState } from "react-native";
import { childAuthConfigured } from "../features/childAuth/service";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Child, Role, initialChildren, completionKey } from "../data/content";
import { supabase, requireProfile } from "../services/supabase";
import {
  Attendance,
  Observation,
  mergeAttendance,
  validMeetingDate,
} from "../types/followUp";
export type CustomCard = {
  id: string;
  emoji: string;
  label: string;
  category: string;
};
export type Settings = {
  contrast: boolean;
  quiet: boolean;
  large: boolean;
  rate: number;
  voice?: string;
  voiceEngine?: "device" | "elevenlabs";
  cards: CustomCard[];
  categories: string[];
};
const defaults: Settings = {
  contrast: false,
  quiet: false,
  large: false,
  rate: 0.85,
  cards: [],
  categories: [],
};
type Appearance = Pick<Settings, "contrast" | "quiet" | "large">;
const appearanceKey = "powerkids.adult-appearance.v1";
function appearanceOf(value?: Partial<Appearance> | null): Appearance {
  return {
    contrast: typeof value?.contrast === "boolean" ? value.contrast : false,
    quiet: typeof value?.quiet === "boolean" ? value.quiet : false,
    large: typeof value?.large === "boolean" ? value.large : false,
  };
}
type State = {
  refreshLessons: () => Promise<void>;
  lessonPlans: LessonPlan[];
  classes: { id: string; name: string }[];
  enrollments: Enrollment[];
  refreshTracking: () => Promise<void>;
  publishedLessons: LessonPlan[];
  saveLesson: (input: LessonInput, publish: boolean) => Promise<LessonPlan>;
  setLessonPublished: (id: string, publish: boolean) => Promise<void>;
  role: Role;
  independentChild: boolean;
  childSessionEnded: boolean;
  leaveChildAccount: () => Promise<void>;
  demo: boolean;
  name: string;
  children: Child[];
  selected: string;
  done: string[];
  settings: Settings;
  ready: boolean;
  error: string;
  attendance: Attendance[];
  observations: Observation[];
  setRole: (r: Role) => Promise<void>;
  setSelected: (s: string) => void;
  updateSettings: (s: Partial<Settings>) => void;
  complete: (s: string) => Promise<void>;
  addChild: (n: string, age: number) => Promise<void>;
  setAvatar: (v: string) => Promise<void>;
  loadAccount: () => Promise<void>;
  signOut: () => Promise<void>;
  enterDemo: () => void;
  unlockAdult: (s: string) => Promise<void>;
  saveObservation: (s: string, childId?: string) => Promise<void>;
  saveAttendance: (
    c: string,
    d: string,
    s: Attendance["status"],
    childId?: string,
  ) => Promise<void>;
};
const Context = createContext<State>(null!);
export function AppProvider({
  children: content,
}: {
  children: React.ReactNode;
}) {
  const [role, changeRole] = useState<Role>("parent"),
    [accountRole, setAccountRole] = useState<Role>("parent"),
    [demo, setDemo] = useState(true),
    [name, setName] = useState("Mariana"),
    [children, setChildren] = useState(initialChildren),
    [selected, setSelected] = useState("demo-lia"),
    [done, setDone] = useState<string[]>([]),
    [prefs, setPrefs] = useState<Record<string, Settings>>({}),
    [attendance, setAttendance] = useState<Attendance[]>([]),
    [observations, setObservations] = useState<Observation[]>([]),
    [ready, setReady] = useState(false),
    [error, setError] = useState("");
  const [lessonPlans, setLessonPlans] = useState<LessonPlan[]>([]);
  const [classes, setClasses] = useState<{ id: string; name: string }[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [adultAppearance, setAdultAppearance] =
    useState<Appearance>(appearanceOf);
  const publishedLessons = publishedForChild(
    lessonPlans,
    selected,
    enrollments,
    demo,
  );
  // Adult screens keep one visual identity when the followed child changes.
  // Voice, vocabulary and the child's own Kids accessibility stay individual.
  const settings = {
    ...defaults,
    ...prefs[selected],
    ...(role === "child" ? {} : adultAppearance),
  };
  const activeAccount = useRef<string | null>(null);
  const accountLoad = useRef(0);
  const [childSessionEnded, setChildSessionEnded] = useState(false);
  const independentChild = !demo && accountRole === "child";
  useEffect(() => {
    async function restore() {
      try {
        let appearanceRestored = false;
        try {
          const rawAppearance = await AsyncStorage.getItem(appearanceKey);
          if (rawAppearance) {
            const value = JSON.parse(rawAppearance);
            if (value && typeof value === "object" && !Array.isArray(value)) {
              setAdultAppearance(appearanceOf(value));
              appearanceRestored = true;
            }
          }
        } catch {
          // Appearance must never prevent restoring a protected session.
        }
        const lock = supabase ? await readKidsLock() : null;
        const savedSession = supabase
          ? (await supabase.auth.getSession()).data.session
          : null;
        const session = savedSession;
        if (lock || session) {
          const independentRestore =
            session?.user.app_metadata?.powerkids_child === true ||
            !!lock?.independent;
          const kidsRestore = !!lock || independentRestore;
          if (kidsRestore) {
            // Never mount adult routes while restoring a real Kids session.
            setDemo(false);
            changeRole("child");
            setChildren([]);
            setSelected(lock?.childId || "");
            if (independentRestore) setAccountRole("child");
          }
          try {
            await loadAccount();
          } catch {
            if (independentRestore) setChildSessionEnded(true);
            setError(
              kidsRestore
                ? "Não foi possível restaurar o Modo Kids. Confira a conexão e tente novamente."
                : "Não foi possível restaurar sua conta. Entre novamente.",
            );
          }
          return;
        }
        const raw = await AsyncStorage.getItem("powerkids-demo-v1");
        if (raw) {
          const d = JSON.parse(raw);
          setChildren(d.children || initialChildren);
          setDone(d.done || []);
          setPrefs(d.preferences || {});
          if (!appearanceRestored)
            setAdultAppearance(appearanceOf(d.preferences?.["demo-lia"]));
          setAttendance(d.attendance || []);
          setObservations(d.observations || []);
          setLessonPlans((d.lessonPlans || []).map(normalizePlan));
        }
      } catch {
        setError("Não foi possível restaurar os dados deste aparelho.");
      } finally {
        setReady(true);
      }
    }
    void restore();
  }, []);
  useEffect(() => {
    if (!ready) return;
    AsyncStorage.setItem(appearanceKey, JSON.stringify(adultAppearance)).catch(
      () => setError("Não foi possível salvar o visual neste dispositivo."),
    );
  }, [ready, adultAppearance]);
  useEffect(() => {
    if (ready && demo)
      AsyncStorage.setItem(
        "powerkids-demo-v1",
        JSON.stringify({
          children,
          done,
          preferences: prefs,
          attendance,
          observations,
          lessonPlans,
        }),
      ).catch(() => setError("Não foi possível salvar neste dispositivo."));
  }, [
    children,
    done,
    prefs,
    attendance,
    observations,
    lessonPlans,
    ready,
    demo,
  ]);
  async function setRole(r: Role) {
    if (role === "child" && r !== "child")
      throw Error("A troca para adultos não está disponível no Modo Kids.");
    if (
      !demo &&
      r !== accountRole &&
      !(accountRole === "parent" && r === "child" && !childAuthConfigured)
    )
      throw Error("Perfil não autorizado para esta conta.");
    if (!demo && r === "child") {
      if (
        !activeAccount.current ||
        !selected ||
        !children.some((c) => c.id === selected)
      )
        throw Error(
          "Selecione uma criança cadastrada antes de abrir o Modo Kids.",
        );
      await saveKidsLock(activeAccount.current, selected);
    }
    changeRole(r);
  }
  async function loadAccount() {
    const run = ++accountLoad.current;
    if (!supabase)
      throw Error("Configure o Supabase para habilitar contas reais.");
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) throw Error("Entre em sua conta.");
    if (run !== accountLoad.current) throw Error("Acesso interrompido.");
    if (user.app_metadata?.powerkids_child === true) {
      // Drop guardian data before fetching the independent child's profile.
      setDemo(false);
      changeRole("child");
      setAccountRole("child");
      setChildren([]);
      setSelected("");
      setDone([]);
      setPrefs({});
      setAttendance([]);
      setObservations([]);
      setLessonPlans([]);
      setEnrollments([]);
      setClasses([]);
    }
    const lock = await readKidsLock();
    const locked = lock?.userId === user.id;
    const [p, c, d, f, a, o, plans, memberships, groups] = await Promise.all([
      requireProfile(user.id),
      supabase.from("children").select("*"),
      supabase.from("progress").select("*"),
      supabase.from("child_preferences").select("*"),
      supabase.from("attendance").select("*"),
      supabase.from("observations").select("*"),
      supabase.from("lesson_plans").select("*"),
      supabase.from("enrollments").select("child_id,class_id"),
      supabase.from("classes").select("id,name"),
    ]);
    for (const result of [c, d, f, a, o, plans, memberships, groups])
      if (result.error) throw Error(result.error.message);
    let childIdentity: string | null = null;
    if (p.role === "child") {
      const access = await supabase.rpc("current_child_id");
      if (
        access.error ||
        typeof access.data !== "string" ||
        c.data?.length !== 1 ||
        c.data[0].id !== access.data
      )
        throw Error(
          "O acesso infantil foi encerrado. Peça ajuda ao responsável.",
        );
      childIdentity = access.data;
      if (run !== accountLoad.current) throw Error("Acesso interrompido.");
      await saveKidsLock(user.id, access.data, true);
    }
    if (run !== accountLoad.current) throw Error("Acesso interrompido.");
    activeAccount.current = user.id;
    setChildSessionEnded(false);
    setError("");
    setDemo(false);
    changeRole(childIdentity || locked ? "child" : p.role);
    setAccountRole(p.role);
    setName(p.name);
    setChildren(c.data || []);
    setSelected(
      childIdentity
        ? childIdentity
        : locked
          ? c.data?.some((child) => child.id === lock!.childId)
            ? lock!.childId
            : ""
          : c.data?.[0]?.id || "",
    );
    setDone((d.data || []).map((v) => completionKey(v.child_id, v.lesson_id)));
    setPrefs(
      Object.fromEntries((f.data || []).map((v) => [v.child_id, v.settings])),
    );
    setAttendance(a.data || []);
    setObservations(o.data || []);
    setLessonPlans((plans.data || []).map(normalizePlan));
    setEnrollments(memberships.data || []);
    setClasses(groups.data || []);
  }
  async function leaveChildAccount() {
    if (!independentChild || !supabase) throw Error("Acesso não disponível.");
    accountLoad.current++;
    await supabase.rpc("logout_child_session").then(
      () => {},
      () => {},
    );
    const result = await supabase.auth.signOut({ scope: "local" });
    if (result.error)
      throw Error("Não foi possível sair. Confira sua conexão.");
    await AsyncStorage.removeItem(kidsLockKey);
    activeAccount.current = null;
    setChildren([]);
    setSelected("");
    setDone([]);
    setPrefs({});
    setLessonPlans([]);
    setEnrollments([]);
    setClasses([]);
    setAttendance([]);
    setObservations([]);
    setChildSessionEnded(false);
    setError("");
  }
  useEffect(() => {
    if (!independentChild || !supabase || childSessionEnded) return;
    const client = supabase;
    let active = true;
    const verify = async () => {
      const result = await client.rpc("current_child_id");
      if (!active) return;
      if (result.error && result.status !== 401 && result.status !== 403)
        return; // Offline does not grant new access.
      if (result.error || result.data !== selected) {
        setChildSessionEnded(true);
        setChildren([]);
        setDone([]);
        setPrefs({});
        setLessonPlans([]);
        setEnrollments([]);
        setClasses([]);
      }
    };
    const timer = setInterval(() => {
      void verify();
    }, 30_000);
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void verify();
    });
    return () => {
      active = false;
      clearInterval(timer);
      subscription.remove();
    };
  }, [independentChild, childSessionEnded, selected]);
  function enterDemo() {
    if (role === "child") return;
    accountLoad.current++;
    activeAccount.current = null;
    setDemo(true);
    changeRole("parent");
    setAccountRole("parent");
    setName("Mariana");
    setChildren(initialChildren);
    setSelected("demo-lia");
    setDone([]);
    setPrefs({});
    setAttendance([]);
    setObservations([]);
    setLessonPlans([]);
    setEnrollments([]);
    setClasses([]);
    setError("");
  }
  async function signOut() {
    if (role === "child") throw Error("Confirme o acesso adulto.");
    const r = await supabase?.auth.signOut();
    if (r?.error) throw Error(r.error.message);
    enterDemo();
  }
  async function unlockAdult(password: string) {
    if (!demo || role !== "child")
      throw Error(
        "A troca para adultos está disponível somente na demonstração.",
      );
    if (password !== "12") throw Error("Tente novamente. Quanto é 7 + 5?");
    changeRole("parent");
  }
  async function complete(id: string) {
    if (!selected) throw Error("Selecione uma criança.");
    if (!demo && supabase) {
      const { error } = await supabase
        .from("progress")
        .upsert(
          { child_id: selected, lesson_id: id },
          { onConflict: "child_id,lesson_id", ignoreDuplicates: true },
        );
      if (error) throw Error(error.message);
    }
    setDone((v) =>
      v.includes(completionKey(selected, id))
        ? v
        : [...v, completionKey(selected, id)],
    );
  }
  function updateSettings(s: Partial<Settings>) {
    if (!selected) return;
    const next = { ...defaults, ...prefs[selected], ...s };
    if (
      role !== "child" &&
      (s.contrast !== undefined ||
        s.quiet !== undefined ||
        s.large !== undefined)
    ) {
      setAdultAppearance((previous) => ({
        contrast: s.contrast ?? previous.contrast,
        quiet: s.quiet ?? previous.quiet,
        large: s.large ?? previous.large,
      }));
    }
    setPrefs((v) => ({ ...v, [selected]: next }));
    if (!demo && supabase && !independentChild)
      supabase
        .from("child_preferences")
        .upsert({ child_id: selected, settings: next })
        .then(({ error }) => {
          if (error) setError("Não foi possível sincronizar as preferências.");
        });
  }
  async function addChild(n: string, age: number) {
    if (role !== "parent")
      throw Error("Apenas responsáveis podem cadastrar crianças.");
    if (!n.trim() || !Number.isInteger(age) || age < 2 || age > 12)
      throw Error("Informe nome e idade entre 2 e 12 anos.");
    let child: Child = {
      id: `demo-${Date.now()}`,
      name: n.trim(),
      age,
      avatar: "🌻",
    };
    if (!demo && supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      const { data, error } = await supabase
        .from("children")
        .insert({
          name: child.name,
          age,
          avatar: child.avatar,
          guardian_id: user?.id,
          consent_at: new Date().toISOString(),
        })
        .select()
        .single();
      if (error) throw Error(error.message);
      child = data;
    }
    setChildren((v) => [...v, child]);
    setSelected(child.id);
  }
  async function setAvatar(avatar: string) {
    if (!demo && supabase) {
      const { error } = await supabase
        .from("children")
        .update({ avatar })
        .eq("id", selected);
      if (error) throw Error(error.message);
    }
    setChildren((v) =>
      v.map((c) => (c.id === selected ? { ...c, avatar } : c)),
    );
  }
  async function saveObservation(body: string, childId = selected) {
    if (role !== "teacher" || !children.some((c) => c.id === childId))
      throw Error("Selecione uma criança no espaço do professor.");
    if (!body.trim() || body.length > 2000)
      throw Error("Escreva uma observação de até 2.000 caracteres.");
    let record: Observation = {
      id: `demo-${Date.now()}`,
      child_id: childId,
      body: body.trim(),
      created_at: new Date().toISOString(),
    };
    if (!demo && supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      const { data, error } = await supabase
        .from("observations")
        .insert({ ...record, id: undefined, teacher_id: user?.id })
        .select()
        .single();
      if (error) throw Error(error.message);
      record = data;
    }
    setObservations((v) => [record, ...v]);
  }
  async function saveAttendance(
    classId: string,
    date: string,
    status: Attendance["status"],
    childId = selected,
  ) {
    if (
      role !== "teacher" ||
      !children.some((c) => c.id === childId) ||
      !classId ||
      (demo
        ? classId !== "demo-class"
        : !enrollments.some(
            (e) => e.child_id === childId && e.class_id === classId,
          ))
    )
      throw Error("Selecione turma e criança.");
    if (!validMeetingDate(date))
      throw Error("Informe uma data válida até hoje (AAAA-MM-DD).");
    let record: Attendance = {
      id: `demo-${Date.now()}`,
      child_id: childId,
      class_id: classId,
      meeting_date: date,
      status,
    };
    if (!demo && supabase) {
      const { data, error } = await supabase
        .from("attendance")
        .upsert(
          { ...record, id: undefined },
          { onConflict: "child_id,class_id,meeting_date" },
        )
        .select()
        .single();
      if (error) throw Error(error.message);
      record = data;
    }
    setAttendance((v) => mergeAttendance(v, record));
  }
  const refreshLessons = useCallback(async () => {
    if (demo || !supabase) return;
    const run = accountLoad.current;
    const [plans, memberships] = await Promise.all([
      supabase.from("lesson_plans").select("*"),
      supabase.from("enrollments").select("child_id,class_id"),
    ]);
    if (run !== accountLoad.current) return;
    if (plans.error || memberships.error)
      throw Error("Não foi possível atualizar as lições. Confira sua conexão.");
    setLessonPlans((plans.data || []).map(normalizePlan));
    setEnrollments(memberships.data || []);
  }, [demo]);
  const refreshTracking = useCallback(async () => {
    if (demo) return;
    const run = accountLoad.current;
    if (!supabase) throw Error("Serviço não configurado.");
    const [c, d, a, o, p, e, groups] = await Promise.all([
      supabase.from("children").select("*"),
      supabase.from("progress").select("*"),
      supabase.from("attendance").select("*"),
      supabase.from("observations").select("*"),
      supabase.from("lesson_plans").select("*"),
      supabase.from("enrollments").select("child_id,class_id"),
      supabase.from("classes").select("id,name"),
    ]);
    if (run !== accountLoad.current) return;
    if ([c, d, a, o, p, e, groups].some((v) => v.error))
      throw Error(
        "Não foi possível atualizar o acompanhamento. Confira sua conexão e tente novamente.",
      );
    setChildren(c.data || []);
    setDone((d.data || []).map((v) => completionKey(v.child_id, v.lesson_id)));
    setAttendance(a.data || []);
    setObservations(o.data || []);
    setLessonPlans((p.data || []).map(normalizePlan));
    setEnrollments(e.data || []);
    setClasses(groups.data || []);
  }, [demo]);
  async function saveLesson(input: LessonInput, publish: boolean) {
    if (role !== "teacher")
      throw Error("Apenas professores podem criar lições.");
    const data = prepareLesson(input);
    if (input.id && !lessonPlans.some((p) => p.id === input.id))
      throw Error("Lição não disponível para edição.");
    let plan: LessonPlan = {
      ...data,
      id: input.id || `demo-lesson-${Date.now()}`,
      published_at: publish ? new Date().toISOString() : null,
    };
    if (!demo) {
      if (!supabase) throw Error("Serviço não configurado.");
      const request = input.id
        ? supabase
            .from("lesson_plans")
            .update({ ...data, published_at: plan.published_at })
            .eq("id", input.id)
        : supabase
            .from("lesson_plans")
            .insert({ ...data, published_at: plan.published_at });
      const { data: row, error } = await request.select().single();
      if (error) throw Error(error.message);
      plan = normalizePlan(row);
    }
    setLessonPlans((current) => [
      plan,
      ...current.filter((p) => p.id !== plan.id),
    ]);
    return plan;
  }
  async function setLessonPublished(id: string, publish: boolean) {
    if (role !== "teacher")
      throw Error("Apenas professores podem publicar lições.");
    const plan = lessonPlans.find((p) => p.id === id);
    if (!plan) throw Error("Lição não disponível.");
    let updated = {
      ...plan,
      published_at: publish ? new Date().toISOString() : null,
    };
    if (!demo) {
      if (!supabase) throw Error("Serviço não configurado.");
      const { data, error } = await supabase
        .from("lesson_plans")
        .update({ published_at: updated.published_at })
        .eq("id", id)
        .select()
        .single();
      if (error) throw Error(error.message);
      updated = normalizePlan(data);
    }
    setLessonPlans((current) =>
      current.map((p) => (p.id === id ? updated : p)),
    );
  }
  return (
    <Context.Provider
      value={{
        refreshLessons,
        refreshTracking,
        classes: demo
          ? [{ id: "demo-class", name: "Pequenos exploradores" }]
          : classes,
        enrollments: demo
          ? children.map((c) => ({ child_id: c.id, class_id: "demo-class" }))
          : enrollments,
        lessonPlans,
        publishedLessons,
        saveLesson,
        setLessonPublished,
        role,
        independentChild,
        childSessionEnded,
        leaveChildAccount,
        demo,
        name,
        children,
        selected,
        done,
        settings,
        ready,
        error,
        attendance,
        observations,
        setRole,
        setSelected,
        updateSettings,
        complete,
        addChild,
        setAvatar,
        loadAccount,
        signOut,
        enterDemo,
        unlockAdult,
        saveObservation,
        saveAttendance,
      }}
    >
      {content}
    </Context.Provider>
  );
}
export const useApp = () => useContext(Context);
