"use client"

import type React from "react"
import { createContext, useContext, useState, useEffect } from "react"

type Language = "en" | "hi" | "te" | "or"

interface I18nContextType {
  language: Language
  setLanguage: (lang: Language) => void
  t: (key: string) => string
}

const I18nContext = createContext<I18nContextType | undefined>(undefined)

const translations = {
  en: {
    "app.title": "FRA Atlas - Smart Land Rights System",
    "nav.dashboard": "Dashboard",
    "nav.map": "Map View",
    "nav.reports": "Reports",
    "nav.upload": "Upload Documents",
    "login.title": "Sign In to FRA Atlas",
    "login.email": "Email Address",
    "login.password": "Password",
    "login.submit": "Sign In",
    "dashboard.title": "Land Rights Dashboard",
    "dashboard.claims": "Claims Processed",
    "dashboard.conflicts": "Conflicts Detected",
    "dashboard.villages": "Villages Mapped",
    "dashboard.ai_status": "AI Processing Status",
    "map.title": "Interactive Land Rights Map",
    "map.layers": "Map Layers",
    "map.villages": "Villages",
    "map.claims": "Claims",
    "map.water": "Water Sources",
    "map.forest": "Forest Zones",
    "reports.title": "Land Rights Reports",
    "reports.export": "Export Data",
    "upload.title": "Upload Land Documents",
    "upload.drag": "Drag and drop files here, or click to select",
    "upload.processing": "Processing documents...",
    "theme.light": "Light Mode",
    "theme.dark": "Dark Mode",
    "theme.system": "System",
    "language.english": "English",
    "language.hindi": "हिंदी",
    "language.telugu": "తెలుగు",
    "language.odia": "ଓଡ଼ିଆ",
  },
  hi: {
    "app.title": "एफआरए एटलस - स्मार्ट भूमि अधिकार प्रणाली",
    "nav.dashboard": "डैशबोर्ड",
    "nav.map": "मानचित्र दृश्य",
    "nav.reports": "रिपोर्ट",
    "nav.upload": "दस्तावेज़ अपलोड करें",
    "login.title": "एफआरए एटलस में साइन इन करें",
    "login.email": "ईमेल पता",
    "login.password": "पासवर्ड",
    "login.submit": "साइन इन करें",
    "dashboard.title": "भूमि अधिकार डैशबोर्ड",
    "dashboard.claims": "प्रसंस्कृत दावे",
    "dashboard.conflicts": "संघर्ष का पता चला",
    "dashboard.villages": "मैप किए गए गांव",
    "dashboard.ai_status": "एआई प्रसंस्करण स्थिति",
    "map.title": "इंटरैक्टिव भूमि अधिकार मानचित्र",
    "map.layers": "मानचित्र परतें",
    "map.villages": "गांव",
    "map.claims": "दावे",
    "map.water": "जल स्रोत",
    "map.forest": "वन क्षेत्र",
    "reports.title": "भूमि अधिकार रिपोर्ट",
    "reports.export": "डेटा निर्यात करें",
    "upload.title": "भूमि दस्तावेज़ अपलोड करें",
    "upload.drag": "फ़ाइलें यहाँ खींचें और छोड़ें, या चुनने के लिए क्लिक करें",
    "upload.processing": "दस्तावेज़ों को संसाधित कर रहे हैं...",
    "theme.light": "लाइट मोड",
    "theme.dark": "डार्क मोड",
    "theme.system": "सिस्टम",
    "language.english": "English",
    "language.hindi": "हिंदी",
    "language.telugu": "తెలుగు",
    "language.odia": "ଓଡ଼ିଆ",
  },
  te: {
    "app.title": "ఎఫ్‌ఆర్‌ఎ అట్లాస్ - స్మార్ట్ ల్యాండ్ రైట్స్ సిస్టమ్",
    "nav.dashboard": "డ్యాష్‌బోర్డ్",
    "nav.map": "మ్యాప్ వ్యూ",
    "nav.reports": "రిపోర్ట్‌లు",
    "nav.upload": "డాక్యుమెంట్‌లు అప్‌లోడ్ చేయండి",
    "login.title": "ఎఫ్‌ఆర్‌ఎ అట్లాస్‌లో సైన్ ఇన్ చేయండి",
    "login.email": "ఇమెయిల్ చిరునామా",
    "login.password": "పాస్‌వర్డ్",
    "login.submit": "సైన్ ఇన్ చేయండి",
    "dashboard.title": "భూమి హక్కుల డ్యాష్‌బోర్డ్",
    "dashboard.claims": "ప్రాసెస్ చేసిన క్లెయిమ్‌లు",
    "dashboard.conflicts": "గుర్తించిన వైరుధ్యాలు",
    "dashboard.villages": "మ్యాప్ చేసిన గ్రామాలు",
    "dashboard.ai_status": "ఎఐ ప్రాసెసింగ్ స్థితి",
    "map.title": "ఇంటరాక్టివ్ ల్యాండ్ రైట్స్ మ్యాప్",
    "map.layers": "మ్యాప్ లేయర్‌లు",
    "map.villages": "గ్రామాలు",
    "map.claims": "క్లెయిమ్‌లు",
    "map.water": "నీటి వనరులు",
    "map.forest": "అటవీ ప్రాంతాలు",
    "reports.title": "భూమి హక్కుల రిపోర్ట్‌లు",
    "reports.export": "డేటా ఎక్స్‌పోర్ట్ చేయండి",
    "upload.title": "భూమి డాక్యుమెంట్‌లు అప్‌లోడ్ చేయండి",
    "upload.drag": "ఫైల్‌లను ఇక్కడ డ్రాగ్ మరియు డ్రాప్ చేయండి, లేదా ఎంచుకోవడానికి క్లిక్ చేయండి",
    "upload.processing": "డాక్యుమెంట్‌లను ప్రాసెస్ చేస్తోంది...",
    "theme.light": "లైట్ మోడ్",
    "theme.dark": "డార్క్ మోడ్",
    "theme.system": "సిస్టమ్",
    "language.english": "English",
    "language.hindi": "हिंदी",
    "language.telugu": "తెలుగు",
    "language.odia": "ଓଡ଼ିଆ",
  },
  or: {
    "app.title": "ଏଫଆରଏ ଆଟଲାସ - ସ୍ମାର୍ଟ ଲ୍ୟାଣ୍ଡ ରାଇଟସ ସିଷ୍ଟମ",
    "nav.dashboard": "ଡ୍ୟାସବୋର୍ଡ",
    "nav.map": "ମ୍ୟାପ ଭ୍ୟୁ",
    "nav.reports": "ରିପୋର୍ଟସ",
    "nav.upload": "ଡକୁମେଣ୍ଟ ଅପଲୋଡ କରନ୍ତୁ",
    "login.title": "ଏଫଆରଏ ଆଟଲାସରେ ସାଇନ ଇନ କରନ୍ତୁ",
    "login.email": "ଇମେଲ ଠିକଣା",
    "login.password": "ପାସୱାର୍ଡ",
    "login.submit": "ସାଇନ ଇନ କରନ୍ତୁ",
    "dashboard.title": "ଭୂମି ଅଧିକାର ଡ୍ୟାସବୋର୍ଡ",
    "dashboard.claims": "ପ୍ରକ୍ରିୟାକୃତ ଦାବି",
    "dashboard.conflicts": "ଚିହ୍ନଟ ହୋଇଥିବା ବିବାଦ",
    "dashboard.villages": "ମ୍ୟାପ କରାଯାଇଥିବା ଗାଁ",
    "dashboard.ai_status": "ଏଆଇ ପ୍ରକ୍ରିୟାକରଣ ସ୍ଥିତି",
    "map.title": "ଇଣ୍ଟରାକ୍ଟିଭ ଲ୍ୟାଣ୍ଡ ରାଇଟସ ମ୍ୟାପ",
    "map.layers": "ମ୍ୟାପ ଲେୟାରସ",
    "map.villages": "ଗାଁ",
    "map.claims": "ଦାବି",
    "map.water": "ଜଳ ଉତ୍ସ",
    "map.forest": "ଜଙ୍ଗଲ ଅଞ୍ଚଳ",
    "reports.title": "ଭୂମି ଅଧିକାର ରିପୋର୍ଟସ",
    "reports.export": "ଡାଟା ଏକ୍ସପୋର୍ଟ କରନ୍ତୁ",
    "upload.title": "ଭୂମି ଡକୁମେଣ୍ଟ ଅପଲୋଡ କରନ୍ତୁ",
    "upload.drag": "ଫାଇଲଗୁଡ଼ିକୁ ଏଠାରେ ଡ୍ରାଗ ଏବଂ ଡ୍ରପ କରନ୍ତୁ, କିମ୍ବା ଚୟନ କରିବାକୁ କ୍ଲିକ କରନ୍ତୁ",
    "upload.processing": "ଡକୁମେଣ୍ଟଗୁଡ଼ିକ ପ୍ରକ୍ରିୟାକରଣ କରୁଛି...",
    "theme.light": "ଲାଇଟ ମୋଡ",
    "theme.dark": "ଡାର୍କ ମୋଡ",
    "theme.system": "ସିଷ୍ଟମ",
    "language.english": "English",
    "language.hindi": "हिंदी",
    "language.telugu": "తెలుగు",
    "language.odia": "ଓଡ଼ିଆ",
  },
}

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguage] = useState<Language>("en")

  useEffect(() => {
    const savedLanguage = localStorage.getItem("fra-atlas-language") as Language
    if (savedLanguage && translations[savedLanguage]) {
      setLanguage(savedLanguage)
    }
  }, [])

  const handleSetLanguage = (lang: Language) => {
    setLanguage(lang)
    localStorage.setItem("fra-atlas-language", lang)
  }

  const t = (key: string): string => {
    return translations[language][key as keyof (typeof translations)["en"]] || key
  }

  return <I18nContext.Provider value={{ language, setLanguage: handleSetLanguage, t }}>{children}</I18nContext.Provider>
}

export function useI18n() {
  const context = useContext(I18nContext)
  if (context === undefined) {
    throw new Error("useI18n must be used within an I18nProvider")
  }
  return context
}
