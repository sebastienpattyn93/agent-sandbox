import fetch from 'isomorphic-fetch';
import { detectLanguage, DetectedLanguage } from './detector';

export interface TranslationResult {
  languageCode: string;
  languageName: string;
  translatedText: string;
}

export const TARGET_LANGUAGES = [
  { code: 'nl', variant: 'NL-NL', name: 'Dutch (Netherlands)' },
  { code: 'nl', variant: 'NL-BE', name: 'Dutch (Belgium)' },
  { code: 'en', variant: 'EN', name: 'English' },
  { code: 'fr', variant: 'FR', name: 'French' },
];

export type TranslateFn = (text: string, sourceLang: string, targetLang: string) => Promise<string>;

export async function googleTranslate(text: string, sourceLang: string, targetLang: string, apiKey: string): Promise<string> {
  const url = `https://translation.googleapis.com/language/translate/v2`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      q: text,
      source: sourceLang,
      target: targetLang,
      key: apiKey,
      format: 'text',
    }),
  });

  if (!res.ok) {
    throw new Error(`Google Translate failed: ${res.status} ${await res.text()}`);
  }

  const data = await res.json();
  return data.data.translations[0].translatedText;
}

export async function translateDocument(
  text: string,
  translateFn: TranslateFn,
): Promise<{ sourceLanguage: DetectedLanguage; translations: TranslationResult[] }> {
  const sourceLanguage = detectLanguage(text);
  const translations: TranslationResult[] = [];

  for (const target of TARGET_LANGUAGES) {
    // Skip translating into the source language (exact match only)
    if (target.code === sourceLanguage && target.variant.toLowerCase().startsWith(sourceLanguage)) {
      translations.push({
        languageCode: target.variant,
        languageName: target.name,
        translatedText: text, // Keep original
      });
      continue;
    }

    const translated = await translateFn(text, sourceLanguage === 'unknown' ? 'auto' : sourceLanguage, target.code);

    // For NL-BE variant: apply minor regional adjustments
    let finalText = translated;
    if (target.variant === 'NL-BE' && target.code === 'nl') {
      finalText = applyBelgianDutchVariant(translated);
    }

    translations.push({
      languageCode: target.variant,
      languageName: target.name,
      translatedText: finalText,
    });
  }

  return { sourceLanguage, translations };
}

function applyBelgianDutchVariant(text: string): string {
  // Apply common Belgian Dutch variations
  const replacements: Array<[RegExp, string]> = [
    [/\bschool\b/gi, 'school'],   // Keep as-is, most are the same
    [/\bjij\b/gi, 'gij'],          // Common Belgian pronoun variant
    [/\bjou\b/gi, 'u'],            // Formal/Belgian preference
  ];

  let result = text;
  for (const [pattern, replacement] of replacements) {
    result = result.replace(pattern, replacement);
  }
  return result;
}

export function translatedFileName(originalName: string, languageVariant: string): string {
  const lastDot = originalName.lastIndexOf('.');
  if (lastDot === -1) return `${originalName}_${languageVariant}`;
  const base = originalName.slice(0, lastDot);
  const ext = originalName.slice(lastDot);
  return `${base}_${languageVariant}${ext}`;
}
