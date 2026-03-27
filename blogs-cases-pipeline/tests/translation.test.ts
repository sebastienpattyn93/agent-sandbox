import { detectLanguage } from '../src/translation/detector';
import { translateDocument, translatedFileName, TranslateFn } from '../src/translation/translator';

describe('Language Detection', () => {
  it('detects English text', () => {
    const text = 'The quick brown fox jumps over the lazy dog. This is a sentence with common English words and patterns that should be detected.';
    expect(detectLanguage(text)).toBe('en');
  });

  it('detects Dutch text', () => {
    const text = 'Het is een mooie dag vandaag. De kinderen spelen in het park en de zon schijnt helder aan de hemel.';
    expect(detectLanguage(text)).toBe('nl');
  });

  it('detects French text', () => {
    const text = 'Les enfants jouent dans le parc. Cette une belle journee pour une promenade dans les rues de la ville.';
    expect(detectLanguage(text)).toBe('fr');
  });

  it('returns unknown for very short text', () => {
    expect(detectLanguage('hi')).toBe('unknown');
  });
});

describe('Translator', () => {
  const mockTranslate: TranslateFn = async (_text, _src, target) => {
    return `[Translated to ${target}]: ${_text.slice(0, 50)}`;
  };

  it('produces 4 translation variants', async () => {
    const text = 'The quick brown fox jumps over the lazy dog. This is a sentence with common English words and patterns.';
    const result = await translateDocument(text, mockTranslate);
    expect(result.translations).toHaveLength(4);
    expect(result.translations.map(t => t.languageCode)).toEqual(['NL-NL', 'NL-BE', 'EN', 'FR']);
  });

  it('keeps original text for source language match', async () => {
    const text = 'The quick brown fox jumps over the lazy dog. This is a sentence with common English words and patterns.';
    const result = await translateDocument(text, mockTranslate);
    const enTranslation = result.translations.find(t => t.languageCode === 'EN');
    expect(enTranslation?.translatedText).toBe(text);
  });

  it('detects source language', async () => {
    const text = 'The quick brown fox jumps over the lazy dog. This is a sentence with common English words and patterns.';
    const result = await translateDocument(text, mockTranslate);
    expect(result.sourceLanguage).toBe('en');
  });
});

describe('translatedFileName', () => {
  it('inserts language variant before extension', () => {
    expect(translatedFileName('blog-post.docx', 'NL-NL')).toBe('blog-post_NL-NL.docx');
  });

  it('appends language variant when no extension', () => {
    expect(translatedFileName('blog-post', 'FR')).toBe('blog-post_FR');
  });

  it('handles multiple dots in filename', () => {
    expect(translatedFileName('my.blog.post.docx', 'EN')).toBe('my.blog.post_EN.docx');
  });
});
