export const languageNames = { en: "English", es: "Español", pt: "Português", de: "Deutsch", fr: "Français" };
const missingKeys = new Set();
const untranslatedValues = new WeakSet();
let dictionary = {};
let language = "en";

export function useTranslations(dictionaries, locale) {
  if (!Object.hasOwn(languageNames, locale) || !dictionaries[locale]) throw new RangeError(`Missing dictionary for ${locale}`);
  dictionary = dictionaries;
  language = locale;
}

export function getLanguage() {
  return language;
}

export function t(key, values = {}) {
  let text = dictionary[language]?.[key];
  if (typeof text !== "string") {
    if (!missingKeys.has(`${language}:${key}`)) {
      console.warn(`Missing translation: ${language}:${key}`);
      missingKeys.add(`${language}:${key}`);
    }
    text = dictionary.en?.[key] ?? "Translation unavailable";
  }
  return text.replace(/\{(\w+)\}/g, (match, name) => Object.hasOwn(values, name) ? String(values[name]) : match);
}

export function localize(value) {
  if (typeof value === "string") return value;
  if (!value || typeof value !== "object" || Array.isArray(value)) return "";
  if (typeof value[language] === "string" && value[language].trim()) return value[language];
  if (typeof value.en === "string" && value.en.trim()) {
    if (language !== "en" && !untranslatedValues.has(value)) {
      console.warn(`Content is missing a ${language} translation; displaying its English version.`);
      untranslatedValues.add(value);
    }
    return value.en;
  }
  return "";
}

export function localizeLanguages(values) {
  if (!Array.isArray(values)) return "";
  const aliases = {
    en: "en", english: "en", es: "es", spanish: "es", pt: "pt", portuguese: "pt",
    de: "de", german: "de", deutsch: "de", fr: "fr", french: "fr", français: "fr", francais: "fr",
  };
  return values.map((value) => {
    const code = typeof value === "string" ? aliases[value.trim().toLowerCase()] : "";
    return code ? t(`language.${code}`) : localize(value);
  }).filter(Boolean).join(", ");
}

export function translateDocument(document) {
  document.documentElement.lang = language;
  for (const attribute of ["", "alt", "aria-label", "placeholder"]) {
    const key = attribute ? `data-i18n-${attribute}` : "data-i18n";
    for (const el of document.querySelectorAll(`[${key}]`)) {
      const text = t(el.getAttribute(key));
      if (attribute) el.setAttribute(attribute, text);
      else el.textContent = text;
      el.removeAttribute(key);
    }
  }
}
