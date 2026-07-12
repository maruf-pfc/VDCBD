import { useLanguageStore } from "@/stores/language.store";
import { translations } from "@/lib/translations";

export function useTranslation() {
  const language = useLanguageStore((state) => state.language);
  const setLanguage = useLanguageStore((state) => state.setLanguage);
  
  const t = (key: string): string => {
    const keys = key.split(".");
    let current: any = translations[language];
    
    for (const k of keys) {
      if (current === undefined || current[k] === undefined) {
        // Fallback to English if key is missing in Bengali
        let englishCurrent: any = translations["en"];
        for (const ek of keys) {
          if (englishCurrent === undefined || englishCurrent[ek] === undefined) return key;
          englishCurrent = englishCurrent[ek];
        }
        return englishCurrent as string;
      }
      current = current[k];
    }
    return current as string;
  };

  return { t, language, setLanguage };
}
