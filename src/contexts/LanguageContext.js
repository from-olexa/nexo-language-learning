import { createContext, useContext } from 'react';

export const LanguageContext = createContext({ language: 'Korean', tts_voice: '' });
export const useLanguage = () => useContext(LanguageContext);
