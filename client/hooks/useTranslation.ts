import { useLanguageStore } from "@/stores/language.store";
import { translations } from "@/lib/translations";

export function useTranslation() {
  const language = useLanguageStore((state) => state.language);
  const setLanguage = useLanguageStore((state) => state.setLanguage);
  
  const t = (key: string): string => {
    const keys = key.split(".");
    let current: Record<string, unknown> | string | undefined = translations[language] as Record<string, unknown>;
    
    for (const k of keys) {
      if (current === undefined || typeof current !== "object" || (current as Record<string, unknown>)[k] === undefined) {
        // Fallback to English if key is missing in Bengali
        let englishCurrent: Record<string, unknown> | string | undefined = translations["en"] as Record<string, unknown>;
        for (const ek of keys) {
          if (englishCurrent === undefined || typeof englishCurrent !== "object" || (englishCurrent as Record<string, unknown>)[ek] === undefined) return key;
          englishCurrent = (englishCurrent as Record<string, unknown>)[ek] as Record<string, unknown> | string;
        }
        return englishCurrent as string;
      }
      current = (current as Record<string, unknown>)[k] as Record<string, unknown> | string;
    }
    return current as string;
  };

  return { t, language, setLanguage };
}
