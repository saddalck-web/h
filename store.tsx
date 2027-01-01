import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AngleMode, CalcError, cleanTokens, evaluate, Fmt, isCompound, valueTokens } from './engine';
import { applyKey, CalcState, INITIAL, insertValue } from './input';
import { DEFAULT_DARK, DEFAULT_LIGHT, getTheme, Theme } from './themes';
import { hapticError, hapticStrong, hapticTap } from './feedback';

export type Settings = {
  themeId: string;
  followSystem: boolean;
  arabicDigits: boolean;
  grouping: boolean;
  decimals: number;
  angle: AngleMode;
  haptics: boolean;
  saveHistory: boolean;
  sciOpen: boolean;
};

export const DEFAULT_SETTINGS: Settings = {
  themeId: DEFAULT_DARK,
  followSystem: true,
  arabicDigits: false,
  grouping: true,
  decimals: 10,
  angle: 'deg',
  haptics: true,
  saveHistory: true,
  sciOpen: false,
};

export type HistoryEntry = { id: string; tokens: string[]; value: number; ts: number };

export type ToastData = { id: number; text: string; actionLabel?: string; onAction?: () => void };

type Store = {
  ready: boolean;
  settings: Settings;
  update: (patch: Partial<Settings>) => void;
  resetSettings: () => void;
  theme: Theme;
  fmt: Fmt;
  calc: CalcState;
  press: (key: string) => void;
  loadTokens: (tokens: string[]) => void;
  applyValue: (value: number) => void;
  history: HistoryEntry[];
  removeHistory: (id: string) => void;
  restoreHistory: (entry: HistoryEntry) => void;
  clearHistory: () => void;
  memory: number;
  memoryOp: (op: 'MC' | 'MR' | 'M+' | 'M-') => void;
  toast: ToastData | null;
  showToast: (text: string, actionLabel?: string, onAction?: () => void) => void;
  hideToast: () => void;
};

const Ctx = createContext<Store | null>(null);

const K = { settings: 'calc.settings', history: 'calc.history', memory: 'calc.memory', state: 'calc.state' };
const HISTORY_LIMIT = 300;

const save = (key: string, value: unknown) => {
  AsyncStorage.setItem(key, JSON.stringify(value)).catch(() => {});
};

export function AppProvider({ children }: { children: React.ReactNode }) {
  const scheme = useColorScheme();
  const [ready, setReady] = useState(false);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [calc, setCalc] = useState<CalcState>(INITIAL);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [memory, setMemory] = useState(0);
  const [toast, setToast] = useState<ToastData | null>(null);

  const calcRef = useRef(calc);
  const settingsRef = useRef(settings);
  const memoryRef = useRef(memory);
  settingsRef.current = settings;
  memoryRef.current = memory;

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const [s, h, m, c] = await Promise.all([
          AsyncStorage.getItem(K.settings),
          AsyncStorage.getItem(K.history),
          AsyncStorage.getItem(K.memory),
          AsyncStorage.getItem(K.state),
        ]);
        if (!alive) return;
        if (s) setSettings({ ...DEFAULT_SETTINGS, ...JSON.parse(s) });
        if (h) {
          const parsed = JSON.parse(h);
          if (Array.isArray(parsed)) setHistory(parsed);
        }
        if (m) {
          const n = Number(JSON.parse(m));
          if (Number.isFinite(n)) setMemory(n);
        }
        if (c) {
          const parsed = JSON.parse(c);
          if (parsed && Array.isArray(parsed.tokens)) {
            const restored: CalcState = { ...INITIAL, ...parsed, error: null };
            calcRef.current = restored;
            setCalc(restored);
          }
        }
      } catch {
        // corrupted storage: start clean
      }
      if (alive) setReady(true);
    })();
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (ready) save(K.settings, settings);
  }, [ready, settings]);
  useEffect(() => {
    if (ready) save(K.history, history);
  }, [ready, history]);
  useEffect(() => {
    if (ready) save(K.memory, memory);
  }, [ready, memory]);
  useEffect(() => {
    if (ready) save(K.state, calc);
  }, [ready, calc]);

  const commit = useCallback((next: CalcState) => {
    calcRef.current = next;
    setCalc(next);
  }, []);

  const toastId = useRef(0);
  const showToast = useCallback((text: string, actionLabel?: string, onAction?: () => void) => {
    toastId.current += 1;
    setToast({ id: toastId.current, text, actionLabel, onAction });
  }, []);
  const hideToast = useCallback(() => setToast(null), []);

  const press = useCallback(
    (key: string) => {
      const st = settingsRef.current;
      const s = calcRef.current;
      if (key === '=') {
        if (s.evaluated || !s.tokens.length) return;
        try {
          const v = evaluate(s.tokens, st.angle);
          const cleaned = cleanTokens(s.tokens);
          if (st.saveHistory && isCompound(s.tokens)) {
            const entry: HistoryEntry = {
              id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
              tokens: cleaned,
              value: v,
              ts: Date.now(),
            };
            setHistory((h) => [entry, ...h].slice(0, HISTORY_LIMIT));
          }
          hapticStrong(st.haptics);
          commit({ tokens: valueTokens(v), evaluated: true, prev: cleaned, value: v, error: null });
        } catch (e) {
          hapticError(st.haptics);
          commit({ ...s, error: e instanceof CalcError ? e.code : 'syntax' });
        }
        return;
      }
      hapticTap(st.haptics);
      const next = applyKey(s, key);
      if (next !== s) commit(next);
    },
    [commit],
  );

  const loadTokens = useCallback(
    (tokens: string[]) => commit({ tokens, evaluated: false, prev: null, value: null, error: null }),
    [commit],
  );

  const applyValue = useCallback((value: number) => commit(insertValue(calcRef.current, value)), [commit]);

  const currentValue = useCallback((): number | null => {
    const s = calcRef.current;
    if (!s.tokens.length) return null;
    try {
      return evaluate(s.tokens, settingsRef.current.angle);
    } catch {
      return null;
    }
  }, []);

  const memoryOp = useCallback(
    (op: 'MC' | 'MR' | 'M+' | 'M-') => {
      const st = settingsRef.current;
      hapticTap(st.haptics);
      if (op === 'MC') {
        if (memoryRef.current !== 0) showToast('تم مسح الذاكرة');
        setMemory(0);
        return;
      }
      if (op === 'MR') {
        if (memoryRef.current === 0) {
          showToast('الذاكرة فارغة. استخدم M+ لحفظ قيمة');
          return;
        }
        commit(insertValue(calcRef.current, memoryRef.current));
        return;
      }
      const v = currentValue();
      if (v === null) {
        showToast('أدخل قيمة أولاً ثم احفظها في الذاكرة');
        return;
      }
      const nextMem = Number((memoryRef.current + (op === 'M+' ? v : -v)).toPrecision(14));
      memoryRef.current = nextMem;
      setMemory(nextMem);
    },
    [commit, currentValue, showToast],
  );

  const update = useCallback((patch: Partial<Settings>) => setSettings((s) => ({ ...s, ...patch })), []);
  const resetSettings = useCallback(
    () => setSettings((s) => ({ ...DEFAULT_SETTINGS, sciOpen: s.sciOpen })),
    [],
  );

  const removeHistory = useCallback((id: string) => setHistory((h) => h.filter((e) => e.id !== id)), []);
  const restoreHistory = useCallback(
    (entry: HistoryEntry) =>
      setHistory((h) => (h.some((e) => e.id === entry.id) ? h : [...h, entry].sort((a, b) => b.ts - a.ts))),
    [],
  );
  const clearHistory = useCallback(() => setHistory([]), []);

  const theme = useMemo(() => {
    if (settings.followSystem) return getTheme(scheme === 'light' ? DEFAULT_LIGHT : DEFAULT_DARK);
    return getTheme(settings.themeId);
  }, [settings.followSystem, settings.themeId, scheme]);

  const fmt = useMemo<Fmt>(
    () => ({ grouping: settings.grouping, arabic: settings.arabicDigits }),
    [settings.grouping, settings.arabicDigits],
  );

  const value: Store = {
    ready,
    settings,
    update,
    resetSettings,
    theme,
    fmt,
    calc,
    press,
    loadTokens,
    applyValue,
    history,
    removeHistory,
    restoreHistory,
    clearHistory,
    memory,
    memoryOp,
    toast,
    showToast,
    hideToast,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const v = useContext(Ctx);
  if (!v) throw new Error('useStore must be used inside AppProvider');
  return v;
}
