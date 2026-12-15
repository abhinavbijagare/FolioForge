"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api, errorMessage } from "@/lib/client";

/** Undo/redo state. Rapid edits sharing a `coalesceKey` (e.g. typing in one field) collapse into one history step. */
export function useHistory<T>(initial: T) {
  const [state, setState] = useState<{ past: T[]; present: T; future: T[] }>({ past: [], present: initial, future: [] });
  const last = useRef<{ key: string; at: number }>({ key: "", at: 0 });

  const set = useCallback((updater: (prev: T) => T, coalesceKey = "") => {
    setState((s) => {
      const next = updater(s.present);
      if (next === s.present) return s;
      const now = Date.now();
      const merge = coalesceKey !== "" && last.current.key === coalesceKey && now - last.current.at < 900;
      last.current = { key: coalesceKey, at: now };
      return { past: merge ? s.past : [...s.past.slice(-99), s.present], present: next, future: [] };
    });
  }, []);
  const undo = useCallback(() => {
    last.current = { key: "", at: 0 };
    setState((s) => (s.past.length ? { past: s.past.slice(0, -1), present: s.past[s.past.length - 1], future: [s.present, ...s.future] } : s));
  }, []);
  const redo = useCallback(() => {
    last.current = { key: "", at: 0 };
    setState((s) => (s.future.length ? { past: [...s.past, s.present], present: s.future[0], future: s.future.slice(1) } : s));
  }, []);
  return { state: state.present, set, undo, redo, canUndo: state.past.length > 0, canRedo: state.future.length > 0 };
}

export type SaveStatus = "saved" | "unsaved" | "saving" | "error";

/** Debounced autosave with retry, unsaved-change warning and an explicit saveNow(). */
export function useAutosave<T>(doc: T, url: string, build: (doc: T) => unknown, delay = 1200) {
  const [status, setStatus] = useState<SaveStatus>("saved");
  const [error, setError] = useState("");
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const [retrigger, setRetrigger] = useState(0);
  const lastSaved = useRef(JSON.stringify(build(doc)));
  const docRef = useRef(doc);
  const saving = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const buildRef = useRef(build);
  useEffect(() => {
    buildRef.current = build;
  });

  const save = useCallback(async (): Promise<boolean> => {
    if (saving.current) return false;
    const payload = JSON.stringify(buildRef.current(docRef.current));
    if (payload === lastSaved.current) {
      setStatus("saved");
      return true;
    }
    saving.current = true;
    setStatus("saving");
    try {
      await api(url, { method: "PATCH", body: JSON.parse(payload) });
      lastSaved.current = payload;
      setError("");
      setSavedAt(new Date());
      const dirty = JSON.stringify(buildRef.current(docRef.current)) !== payload;
      setStatus(dirty ? "unsaved" : "saved");
      saving.current = false;
      if (dirty) setRetrigger((n) => n + 1); // edits arrived mid-save: schedule another pass
      return true;
    } catch (e) {
      saving.current = false;
      setError(errorMessage(e));
      setStatus("error");
      return false;
    }
  }, [url]);

  useEffect(() => {
    docRef.current = doc;
    if (JSON.stringify(buildRef.current(doc)) === lastSaved.current) return;
    setStatus((s) => (s === "saving" ? s : "unsaved"));
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void save(), delay);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [doc, delay, save, retrigger]);

  // Retry failed saves automatically.
  useEffect(() => {
    if (status !== "error") return;
    const t = setTimeout(() => void save(), 8000);
    return () => clearTimeout(t);
  }, [status, save]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (status === "unsaved" || status === "saving" || status === "error") e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [status]);

  return { status, error, savedAt, saveNow: save };
}
