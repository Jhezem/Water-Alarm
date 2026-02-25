import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Localization from "expo-localization";
import i18n from "i18next";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import "@/i18n";
import {
  SUPPORTED_LANGUAGES,
  type SupportedLanguage,
} from "@/i18n/resources";

interface LanguageContextValue {
  language: SupportedLanguage;
  setLanguage: (next: SupportedLanguage) => Promise<void>;
  isLanguageReady: boolean;
}

const STORAGE_KEY = "@water-alarm/language";

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

function resolveSupportedLanguage(code?: string | null): SupportedLanguage {
  const candidate = (code ?? "").slice(0, 2).toLowerCase();
  if (SUPPORTED_LANGUAGES.includes(candidate as SupportedLanguage)) {
    return candidate as SupportedLanguage;
  }
  return "es";
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<SupportedLanguage>("es");
  const [isLanguageReady, setIsLanguageReady] = useState(false);

  useEffect(() => {
    async function bootstrap() {
      const savedLanguage = await AsyncStorage.getItem(STORAGE_KEY);
      const deviceLanguage = Localization.getLocales()[0]?.languageCode;
      const nextLanguage = resolveSupportedLanguage(savedLanguage ?? deviceLanguage);
      await i18n.changeLanguage(nextLanguage);
      setLanguageState(nextLanguage);
      setIsLanguageReady(true);
    }

    bootstrap();
  }, []);

  const setLanguage = useCallback(async (next: SupportedLanguage) => {
    await i18n.changeLanguage(next);
    await AsyncStorage.setItem(STORAGE_KEY, next);
    setLanguageState(next);
  }, []);

  const value = useMemo(
    () => ({
      language,
      setLanguage,
      isLanguageReady,
    }),
    [isLanguageReady, language, setLanguage],
  );

  return (
    <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within LanguageProvider");
  }
  return context;
}
