"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  getStoredLanguage,
  LANG_CHANGE_EVENT,
  saveLanguagePreference,
  type AppLang,
} from "@/lib/storage";
import { getTranslations, type TranslationSet } from "@/lib/i18n";

interface LanguageContextValue {
  lang: AppLang;
  isRtl: boolean;
  setLang: (next: AppLang) => void;
  toggleLang: () => void;
  t: TranslationSet;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: "en",
  isRtl: false,
  setLang: () => undefined,
  toggleLang: () => undefined,
  t: getTranslations("en"),
});

function applyHtmlDir(lang: AppLang): void {
  if (typeof document === "undefined") return;
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<AppLang>("en");

  useEffect(() => {
    const sync = () => {
      const stored = getStoredLanguage();
      setLangState(stored);
      applyHtmlDir(stored);
    };
    sync();
    window.addEventListener(LANG_CHANGE_EVENT, sync);
    return () => window.removeEventListener(LANG_CHANGE_EVENT, sync);
  }, []);

  const setLang = useCallback((next: AppLang) => {
    setLangState(next);
    applyHtmlDir(next);
    saveLanguagePreference(next);
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === "en" ? "ar" : "en");
  }, [lang, setLang]);

  return (
    <LanguageContext.Provider
      value={{
        lang,
        isRtl: lang === "ar",
        setLang,
        toggleLang,
        t: getTranslations(lang),
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLang(): LanguageContextValue {
  return useContext(LanguageContext);
}
