"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import type { SupportedLocale } from "@/lib/format";
import { esDictionary, type TranslationDictionary } from "./es";
import { enDictionary } from "./en";

interface I18nContextValue {
  locale: SupportedLocale;
  t: TranslationDictionary;
  setLocale: (next: SupportedLocale) => void;
  toggleLocale: () => void;
}

const I18N_STORAGE_KEY = "biti_locale";
const listeners = new Set<() => void>();

function notifyLocaleChange() {
  for (const listener of listeners) {
    listener();
  }
}

function subscribeLocale(listener: () => void) {
  listeners.add(listener);
  const handleStorage = (e: StorageEvent) => {
    if (e.key === I18N_STORAGE_KEY) listener();
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage);
  }
  return () => {
    listeners.delete(listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
    }
  };
}

function getLocaleSnapshot(): SupportedLocale {
  try {
    const saved = window.localStorage.getItem(I18N_STORAGE_KEY);
    if (saved === "es" || saved === "en") {
      return saved;
    }
  } catch {
    // Ignore storage errors
  }
  return "es";
}

const I18nContext = createContext<I18nContextValue>({
  locale: "es",
  t: esDictionary,
  setLocale: () => {},
  toggleLocale: () => {},
});

export function I18nProvider({ children }: { children: ReactNode }) {
  const locale = useSyncExternalStore(
    subscribeLocale,
    getLocaleSnapshot,
    () => "es" as SupportedLocale
  );

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = useCallback((next: SupportedLocale) => {
    try {
      window.localStorage.setItem(I18N_STORAGE_KEY, next);
      document.cookie = `biti_locale=${next}; path=/; max-age=31536000; SameSite=Lax`;
      document.documentElement.lang = next;
    } catch {
      // Ignore storage errors
    }
    notifyLocaleChange();
  }, []);

  const toggleLocale = useCallback(() => {
    setLocale(locale === "es" ? "en" : "es");
  }, [locale, setLocale]);

  const t = locale === "en" ? enDictionary : esDictionary;

  return (
    <I18nContext.Provider value={{ locale, t, setLocale, toggleLocale }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  return useContext(I18nContext);
}
