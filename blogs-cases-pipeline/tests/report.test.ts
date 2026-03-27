import { generateSeoReport } from '../src/seo/report';
import { SeoAnalysis } from '../src/seo/analyzer';

describe('SEO Report Generator', () => {
  const mockAnalysis: SeoAnalysis = {
    titleTag: 'Test Blog Post About Automation',
    metaDescription: 'This is a comprehensive blog post about automation pipelines and how they improve workflow efficiency.',
    keywords: ['automation', 'pipeline', 'workflow', 'efficiency', 'blog'],
    headingStructure: [
      { level: 1, text: 'Main Title' },
      { level: 2, text: 'Section One' },
      { level: 2, text: 'Section Two' },
    ],
    readabilityScore: 65.2,
    readabilityGrade: 'Standard',
    wordCount: 450,
    suggestions: [
      'Consider adding more internal links.',
      'Meta description could include more keywords.',
    ],
  };

  it('generates a valid .docx buffer', async () => {
    const buffer = await generateSeoReport(mockAnalysis, 'test-blog.docx');
    expect(buffer).toBeInstanceOf(Buffer);
    expect(buffer.length).toBeGreaterThan(0);
    // Check DOCX magic bytes (PK zip header)
    expect(buffer[0]).toBe(0x50); // P
    expect(buffer[1]).toBe(0x4b); // K
  });

  it('produces different reports for different analyses', async () => {
    const buffer1 = await generateSeoReport(mockAnalysis, 'blog1.docx');
    const altAnalysis = { ...mockAnalysis, titleTag: 'Completely Different Title' };
    const buffer2 = await generateSeoReport(altAnalysis, 'blog2.docx');
    // Buffers should be different (different content)
    expect(buffer1.equals(buffer2)).toBe(false);
  });
});
