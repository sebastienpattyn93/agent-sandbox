import mammoth from 'mammoth';

export interface SeoAnalysis {
  titleTag: string;
  metaDescription: string;
  keywords: string[];
  headingStructure: HeadingInfo[];
  readabilityScore: number;
  readabilityGrade: string;
  suggestions: string[];
  wordCount: number;
}

export interface HeadingInfo {
  level: number;
  text: string;
}

export async function extractTextFromDocx(buffer: Buffer): Promise<string> {
  const result = await mammoth.extractRawText({ buffer });
  return result.value;
}

export async function extractHtmlFromDocx(buffer: Buffer): Promise<string> {
  const result = await mammoth.convertToHtml({ buffer });
  return result.value;
}

export function countWords(text: string): number {
  return text.split(/\s+/).filter(w => w.length > 0).length;
}

export function countSentences(text: string): number {
  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
  return Math.max(sentences.length, 1);
}

export function countSyllables(word: string): number {
  word = word.toLowerCase().replace(/[^a-z]/g, '');
  if (word.length <= 3) return 1;

  word = word.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '');
  word = word.replace(/^y/, '');

  const vowelGroups = word.match(/[aeiouy]{1,2}/g);
  return vowelGroups ? Math.max(vowelGroups.length, 1) : 1;
}

export function fleschReadingEase(text: string): number {
  const words = text.split(/\s+/).filter(w => w.length > 0);
  const wordCount = words.length;
  if (wordCount === 0) return 0;

  const sentenceCount = countSentences(text);
  const syllableCount = words.reduce((sum, w) => sum + countSyllables(w), 0);

  const score = 206.835 - 1.015 * (wordCount / sentenceCount) - 84.6 * (syllableCount / wordCount);
  return Math.round(Math.max(0, Math.min(100, score)) * 10) / 10;
}

export function readabilityGrade(score: number): string {
  if (score >= 90) return 'Very Easy';
  if (score >= 80) return 'Easy';
  if (score >= 70) return 'Fairly Easy';
  if (score >= 60) return 'Standard';
  if (score >= 50) return 'Fairly Difficult';
  if (score >= 30) return 'Difficult';
  return 'Very Difficult';
}

export function extractKeywords(text: string, topN = 10): string[] {
  const stopWords = new Set([
    'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
    'of', 'with', 'by', 'from', 'is', 'are', 'was', 'were', 'be', 'been',
    'being', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would',
    'could', 'should', 'may', 'might', 'shall', 'can', 'need', 'dare',
    'this', 'that', 'these', 'those', 'it', 'its', 'i', 'we', 'you', 'he',
    'she', 'they', 'me', 'us', 'him', 'her', 'them', 'my', 'our', 'your',
    'his', 'their', 'what', 'which', 'who', 'whom', 'when', 'where', 'why',
    'how', 'not', 'no', 'nor', 'as', 'if', 'then', 'than', 'too', 'very',
    'just', 'about', 'above', 'after', 'again', 'all', 'also', 'am', 'any',
    'because', 'before', 'between', 'both', 'each', 'few', 'further', 'get',
    'got', 'here', 'into', 'more', 'most', 'new', 'now', 'only', 'other',
    'over', 'own', 'same', 'so', 'some', 'such', 'there', 'through', 'under',
    'up', 'out', 'down', 'off', 'once', 'while', 'during',
  ]);

  const words = text.toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/).filter(w => w.length > 2);
  const freq: Record<string, number> = {};

  for (const w of words) {
    if (stopWords.has(w)) continue;
    freq[w] = (freq[w] || 0) + 1;
  }

  return Object.entries(freq)
    .sort((a, b) => b[1] - a[1])
    .slice(0, topN)
    .map(([word]) => word);
}

export function extractHeadings(html: string): HeadingInfo[] {
  const headings: HeadingInfo[] = [];
  const regex = /<h([1-6])[^>]*>(.*?)<\/h[1-6]>/gi;
  let match;

  while ((match = regex.exec(html)) !== null) {
    headings.push({
      level: parseInt(match[1], 10),
      text: match[2].replace(/<[^>]+>/g, '').trim(),
    });
  }

  return headings;
}

export function generateSuggestions(analysis: Omit<SeoAnalysis, 'suggestions'>): string[] {
  const suggestions: string[] = [];

  if (analysis.titleTag.length > 60) {
    suggestions.push('Title tag exceeds 60 characters. Consider shortening for better SEO.');
  }
  if (analysis.titleTag.length < 30) {
    suggestions.push('Title tag is very short. Consider making it more descriptive (30-60 chars).');
  }

  if (analysis.metaDescription.length > 160) {
    suggestions.push('Meta description exceeds 160 characters. Shorten for search engine display.');
  }
  if (analysis.metaDescription.length < 70) {
    suggestions.push('Meta description is too short. Aim for 70-160 characters.');
  }

  if (analysis.headingStructure.length === 0) {
    suggestions.push('No headings found. Add H1-H3 headings to improve document structure.');
  } else {
    const h1Count = analysis.headingStructure.filter(h => h.level === 1).length;
    if (h1Count === 0) {
      suggestions.push('No H1 heading found. Add exactly one H1 as the main title.');
    } else if (h1Count > 1) {
      suggestions.push(`Found ${h1Count} H1 headings. Use only one H1 per page.`);
    }
  }

  if (analysis.readabilityScore < 50) {
    suggestions.push('Readability is low. Simplify sentences and use shorter words.');
  }

  if (analysis.wordCount < 300) {
    suggestions.push('Content is thin (under 300 words). Longer content tends to rank better.');
  }

  if (analysis.keywords.length < 3) {
    suggestions.push('Few distinct keywords detected. Consider enriching the topic coverage.');
  }

  return suggestions;
}

export async function analyzeSeo(docxBuffer: Buffer): Promise<SeoAnalysis> {
  const text = await extractTextFromDocx(docxBuffer);
  const html = await extractHtmlFromDocx(docxBuffer);

  const wordCount = countWords(text);
  const keywords = extractKeywords(text);
  const headingStructure = extractHeadings(html);
  const score = fleschReadingEase(text);
  const grade = readabilityGrade(score);

  const firstLine = text.split(/\n/).find(l => l.trim().length > 0) || '';
  const titleTag = firstLine.slice(0, 70).trim();

  const firstParagraph = text.split(/\n\n/).find(p => p.trim().length > 20) || text.slice(0, 200);
  const metaDescription = firstParagraph.slice(0, 165).trim();

  const partial: Omit<SeoAnalysis, 'suggestions'> = {
    titleTag,
    metaDescription,
    keywords,
    headingStructure,
    readabilityScore: score,
    readabilityGrade: grade,
    wordCount,
  };

  return {
    ...partial,
    suggestions: generateSuggestions(partial),
  };
}
