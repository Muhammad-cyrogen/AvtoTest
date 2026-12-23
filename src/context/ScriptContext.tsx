import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { formatByScript, type ScriptMode } from '../lib/transliterate';

const SCRIPT_STORAGE_KEY = 'avto-script';

interface ScriptContextValue {
  script: ScriptMode;
  setScript: (mode: ScriptMode) => void;
  t: (text: string) => string;
}

const ScriptContext = createContext<ScriptContextValue | null>(null);

export function ScriptProvider({ children }: { children: ReactNode }) {
  const [script, setScriptState] = useState<ScriptMode>(() => {
    if (typeof window === 'undefined') return 'uz_lat';
    try {
      const saved = localStorage.getItem(SCRIPT_STORAGE_KEY);
      if (saved === 'uz_kir' || saved === 'uz_lat') return saved;
    } catch {
      // ignore storage errors
    }
    return 'uz_lat';
  });

  useEffect(() => {
    document.documentElement.lang = script === 'uz_kir' ? 'uz-Cyrl' : 'uz-Latn';
    document.title = formatByScript(
      "Avto Akademiya — YHQ test va imtihon simulyatori",
      script
    );
    try {
      localStorage.setItem(SCRIPT_STORAGE_KEY, script);
    } catch {
      // ignore storage errors
    }
  }, [script]);

  const setScript = useCallback((mode: ScriptMode) => {
    setScriptState(mode);
  }, []);

  const t = useCallback(
    (text: string) => formatByScript(text, script),
    [script]
  );

  const value = useMemo(
    () => ({ script, setScript, t }),
    [script, setScript, t]
  );

  return <ScriptContext.Provider value={value}>{children}</ScriptContext.Provider>;
}

export function useScript(): ScriptContextValue {
  const ctx = useContext(ScriptContext);
  if (!ctx) {
    throw new Error('useScript faqat ScriptProvider ichida ishlatilishi kerak');
  }
  return ctx;
}
