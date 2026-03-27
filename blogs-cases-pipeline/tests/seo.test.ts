import {
  countWords,
  countSentences,
  countSyllables,
  fleschReadingEase,
  readabilityGrade,
  extractKeywords,
  extractHeadings,
  generateSuggestions,
  HeadingInfo,
} from '../src/seo/analyzer';

describe('SEO Analyzer', () => {
  describe('countWords', () => {
    it('counts words in a sentence', () => {
      expect(countWords('hello world foo bar')).toBe(4);
    });

    it('handles empty string', () => {
      expect(countWords('')).toBe(0);
    });

    it('handles multiple spaces', () => {
      expect(countWords('hello   world')).toBe(2);
    });
  });

  describe('countSentences', () => {
    it('counts sentences correctly', () => {
      expect(countSentences('Hello. World. Foo!')).toBe(3);
    });

    it('returns 1 for no punctuation', () => {
      expect(countSentences('hello world')).toBe(1);
    });
  });

  describe('countSyllables', () => {
    it('counts single syllable words', () => {
      expect(countSyllables('cat')).toBe(1);
    });

    it('counts multi-syllable words', () => {
      expect(countSyllables('beautiful')).toBeGreaterThanOrEqual(2);
    });

    it('handles short words', () => {
      expect(countSyllables('the')).toBe(1);
    });
  });

  describe('fleschReadingEase', () => {
    it('returns a score between 0 and 100', () => {
      const text = 'The cat sat on the mat. The dog ran in the park. Simple words are easy to read.';
      const score = fleschReadingEase(text);
      expect(score).toBeGreaterThanOrEqual(0);
      expect(score).toBeLessThanOrEqual(100);
    });

    it('returns 0 for empty text', () => {
      expect(fleschReadingEase('')).toBe(0);
    });

    it('gives higher score for simpler text', () => {
      const simple = 'The cat sat. The dog ran. It was fun.';
      const complex = 'The multifaceted implementation necessitates comprehensive evaluation of the interconnected systematic architectural considerations.';
      expect(fleschReadingEase(simple)).toBeGreaterThan(fleschReadingEase(complex));
    });
  });

  describe('readabilityGrade', () => {
    it('returns correct grades', () => {
      expect(readabilityGrade(95)).toBe('Very Easy');
      expect(readabilityGrade(85)).toBe('Easy');
      expect(readabilityGrade(75)).toBe('Fairly Easy');
      expect(readabilityGrade(65)).toBe('Standard');
      expect(readabilityGrade(55)).toBe('Fairly Difficult');
      expect(readabilityGrade(35)).toBe('Difficult');
      expect(readabilityGrade(20)).toBe('Very Difficult');
    });
  });

  describe('extractKeywords', () => {
    it('extracts top keywords excluding stop words', () => {
      const text = 'automation pipeline builds the automation system. The pipeline processes data through the automation pipeline.';
      const keywords = extractKeywords(text, 3);
      expect(keywords).toContain('automation');
      expect(keywords).toContain('pipeline');
    });

    it('returns empty for short text', () => {
      expect(extractKeywords('the a', 5)).toEqual([]);
    });
  });

  describe('extractHeadings', () => {
    it('extracts headings from HTML', () => {
      const html = '<h1>Title</h1><p>Content</p><h2>Subtitle</h2><h3>Sub-sub</h3>';
      const headings = extractHeadings(html);
      expect(headings).toEqual([
        { level: 1, text: 'Title' },
        { level: 2, text: 'Subtitle' },
        { level: 3, text: 'Sub-sub' },
      ]);
    });

    it('returns empty for no headings', () => {
      expect(extractHeadings('<p>Just a paragraph</p>')).toEqual([]);
    });
  });

  describe('generateSuggestions', () => {
    it('warns about missing headings', () => {
      const analysis = {
        titleTag: 'A reasonable title tag for SEO purposes',
        metaDescription: 'A good meta description that is the right length for search engine results pages and provides value.',
        keywords: ['test', 'seo', 'analysis'],
        headingStructure: [] as HeadingInfo[],
        readabilityScore: 70,
        readabilityGrade: 'Fairly Easy',
        wordCount: 500,
      };
      const suggestions = generateSuggestions(analysis);
      expect(suggestions.some(s => s.includes('heading'))).toBe(true);
    });

    it('warns about low word count', () => {
      const analysis = {
        titleTag: 'A reasonable title tag for SEO purposes',
        metaDescription: 'A good meta description that is the right length for search engine results pages and provides value.',
        keywords: ['test', 'seo', 'analysis'],
        headingStructure: [{ level: 1, text: 'Title' }],
        readabilityScore: 70,
        readabilityGrade: 'Fairly Easy',
        wordCount: 100,
      };
      const suggestions = generateSuggestions(analysis);
      expect(suggestions.some(s => s.includes('300 words'))).toBe(true);
    });

    it('warns about multiple H1 headings', () => {
      const analysis = {
        titleTag: 'A reasonable title tag for SEO purposes',
        metaDescription: 'A good meta description that is the right length for search engine results pages and provides value.',
        keywords: ['test', 'seo', 'analysis'],
        headingStructure: [
          { level: 1, text: 'Title 1' },
          { level: 1, text: 'Title 2' },
        ],
        readabilityScore: 70,
        readabilityGrade: 'Fairly Easy',
        wordCount: 500,
      };
      const suggestions = generateSuggestions(analysis);
      expect(suggestions.some(s => s.includes('H1'))).toBe(true);
    });
  });
});
