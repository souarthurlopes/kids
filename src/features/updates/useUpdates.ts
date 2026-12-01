import { useCallback, useRef, useState } from "react";
import { useFocusEffect } from "expo-router";
import { useApp } from "../../context/AppContext";
import { ChildUpdate, UpdateKind, updateError } from "./updateModel";
import { listUpdates, updatePageSize } from "./updateService";

export function useUpdates(kind: UpdateKind, childId: string) {
  const { role, demo } = useApp();
  const [items, setItems] = useState<ChildUpdate[]>([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [more, setMore] = useState(false),
    [revision, setRevision] = useState(0);
  const generation = useRef(0),
    pending = useRef<number | null>(null);
  const load = useCallback(
    async (offset: number, version: number) => {
      if (pending.current === version) return;
      pending.current = version;
      setLoading(true);
      setError("");
      try {
        const rows = await listUpdates(kind, childId, role, demo, offset);
        if (generation.current !== version) return;
        setItems((old) =>
          offset
            ? [...old, ...rows.filter((r) => !old.some((v) => v.id === r.id))]
            : rows,
        );
        setMore(rows.length === updatePageSize);
      } catch (e) {
        if (generation.current === version) setError(updateError(e));
      } finally {
        if (generation.current === version) setLoading(false);
        if (pending.current === version) pending.current = null;
      }
    },
    [kind, childId, role, demo],
  );
  useFocusEffect(
    useCallback(() => {
      const version = ++generation.current;
      setItems([]);
      setMore(false);
      load(0, version);
      return () => {
        ++generation.current;
      };
    }, [load, revision]),
  );
  return {
    items,
    loading,
    error,
    more,
    loadMore: () => load(items.length, generation.current),
    reload: () => setRevision((v) => v + 1),
  };
}
