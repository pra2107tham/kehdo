// Hindi and Marathi, the two languages the app speaks today. Everything the
// user reads comes from here, so a screen is never half in one language.
import type { Lang } from './prefs';

const COPY = {
  hi: {
    tickets: 'मेरे टिकट', upcoming: 'आगामी', past: 'पुरानी',
    live: 'ट्रेन कहाँ है?', pnr: 'PNR स्थिति', trainInfo: 'ट्रेन की जानकारी',
    settings: 'सेटिंग्स', help: 'समझाइए', passengers: 'यात्री',
    language: 'भाषा', voiceReplies: 'बोलकर जवाब', textSize: 'अक्षरों का आकार',
    voiceSpeed: 'बोलने की गति', slow: 'धीरे', normal: 'सामान्य', fast: 'तेज़',
    on: 'चालू', off: 'बंद', listen: 'सुनिए', retry: 'फिर कोशिश कीजिए',
    runsOn: 'किन दिनों चलती है', distance: 'दूरी', halts: 'ठहराव', duration: 'कुल समय',
    fares: 'किराया और जगह', route: 'रास्ता', days: ['सोम','मंगल','बुध','गुरु','शुक्र','शनि','रवि'],
  },
  mr: {
    tickets: 'माझी तिकिटे', upcoming: 'आगामी', past: 'जुनी',
    live: 'ट्रेन कुठे आहे?', pnr: 'PNR स्थिती', trainInfo: 'ट्रेनची माहिती',
    settings: 'सेटिंग्ज', help: 'समजावून सांगा', passengers: 'प्रवासी',
    language: 'भाषा', voiceReplies: 'बोलून उत्तर', textSize: 'अक्षरांचा आकार',
    voiceSpeed: 'बोलण्याचा वेग', slow: 'हळू', normal: 'सामान्य', fast: 'वेगवान',
    on: 'चालू', off: 'बंद', listen: 'ऐका', retry: 'पुन्हा प्रयत्न करा',
    runsOn: 'कोणत्या दिवशी धावते', distance: 'अंतर', halts: 'थांबे', duration: 'एकूण वेळ',
    fares: 'भाडे आणि जागा', route: 'मार्ग', days: ['सोम','मंगळ','बुध','गुरु','शुक्र','शनि','रवि'],
  },
} as const;

export const t = (lang: Lang) => COPY[lang];
