// Trigram-based language detection without external dependencies

const LANGUAGE_PROFILES: Record<string, string[]> = {
  en: ['the', 'and', 'ing', 'tion', 'her', 'for', 'tha', 'hat', 'ent', 'ion', 'ter', 'was', 'you', 'ith', 'ver', 'all', 'wit', 'thi', 'his', 'are'],
  nl: ['een', 'van', 'het', 'den', 'aar', 'aan', 'oor', 'ver', 'nde', 'ede', 'dat', 'die', 'ter', 'erd', 'eni', 'ijk', 'zij', 'ond', 'sch', 'wor'],
  fr: ['les', 'ent', 'ion', 'des', 'que', 'est', 'ait', 'con', 'ous', 'ans', 'par', 'eur', 'men', 'tio', 'com', 'une', 'ais', 'ont', 'pas', 'sur'],
  de: ['ein', 'und', 'der', 'sch', 'che', 'ich', 'die', 'ung', 'den', 'ber', 'eit', 'ach', 'ine', 'ier', 'ver', 'ter', 'gen', 'lic', 'ste', 'ers'],
};

function extractTrigrams(text: string): Record<string, number> {
  const trigrams: Record<string, number> = {};
  const cleaned = text.toLowerCase().replace(/[^a-z\s]/g, '');
  const words = cleaned.split(/\s+/);

  for (const word of words) {
    if (word.length < 3) continue;
    for (let i = 0; i <= word.length - 3; i++) {
      const tri = word.slice(i, i + 3);
      trigrams[tri] = (trigrams[tri] || 0) + 1;
    }
  }

  return trigrams;
}

export type DetectedLanguage = 'en' | 'nl' | 'fr' | 'de' | 'unknown';

export function detectLanguage(text: string): DetectedLanguage {
  if (text.trim().length < 20) return 'unknown';

  const trigrams = extractTrigrams(text);
  const topTrigrams = Object.entries(trigrams)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 50)
    .map(([tri]) => tri);

  let bestLang: DetectedLanguage = 'unknown';
  let bestScore = -1;

  for (const [lang, profile] of Object.entries(LANGUAGE_PROFILES)) {
    const score = profile.filter(tri => topTrigrams.includes(tri)).length;
    if (score > bestScore) {
      bestScore = score;
      bestLang = lang as DetectedLanguage;
    }
  }

  return bestScore >= 3 ? bestLang : 'unknown';
}
