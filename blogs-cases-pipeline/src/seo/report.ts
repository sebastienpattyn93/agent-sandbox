import { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType } from 'docx';
import { SeoAnalysis } from './analyzer';

export async function generateSeoReport(analysis: SeoAnalysis, originalFileName: string): Promise<Buffer> {
  const children: Paragraph[] = [];

  children.push(new Paragraph({
    text: `SEO Analysis Report`,
    heading: HeadingLevel.HEADING_1,
    alignment: AlignmentType.CENTER,
  }));

  children.push(new Paragraph({
    children: [
      new TextRun({ text: 'Original Document: ', bold: true }),
      new TextRun(originalFileName),
    ],
    spacing: { after: 200 },
  }));

  children.push(new Paragraph({
    children: [
      new TextRun({ text: 'Generated: ', bold: true }),
      new TextRun(new Date().toISOString()),
    ],
    spacing: { after: 400 },
  }));

  // Title Tag
  children.push(new Paragraph({ text: 'Suggested Title Tag', heading: HeadingLevel.HEADING_2 }));
  children.push(new Paragraph({
    children: [new TextRun(analysis.titleTag)],
    spacing: { after: 200 },
  }));

  // Meta Description
  children.push(new Paragraph({ text: 'Suggested Meta Description', heading: HeadingLevel.HEADING_2 }));
  children.push(new Paragraph({
    children: [new TextRun(analysis.metaDescription)],
    spacing: { after: 200 },
  }));

  // Keywords
  children.push(new Paragraph({ text: 'Top Keywords', heading: HeadingLevel.HEADING_2 }));
  children.push(new Paragraph({
    children: [new TextRun(analysis.keywords.join(', '))],
    spacing: { after: 200 },
  }));

  // Readability
  children.push(new Paragraph({ text: 'Readability', heading: HeadingLevel.HEADING_2 }));
  children.push(new Paragraph({
    children: [
      new TextRun({ text: 'Flesch Reading Ease: ', bold: true }),
      new TextRun(`${analysis.readabilityScore} (${analysis.readabilityGrade})`),
    ],
  }));
  children.push(new Paragraph({
    children: [
      new TextRun({ text: 'Word Count: ', bold: true }),
      new TextRun(`${analysis.wordCount}`),
    ],
    spacing: { after: 200 },
  }));

  // Heading Structure
  children.push(new Paragraph({ text: 'Heading Structure', heading: HeadingLevel.HEADING_2 }));
  if (analysis.headingStructure.length === 0) {
    children.push(new Paragraph({ text: 'No headings detected in document.', spacing: { after: 200 } }));
  } else {
    for (const h of analysis.headingStructure) {
      children.push(new Paragraph({
        children: [
          new TextRun({ text: `H${h.level}: `, bold: true }),
          new TextRun(h.text),
        ],
      }));
    }
    children.push(new Paragraph({ text: '', spacing: { after: 200 } }));
  }

  // Suggestions
  children.push(new Paragraph({ text: 'SEO Suggestions', heading: HeadingLevel.HEADING_2 }));
  if (analysis.suggestions.length === 0) {
    children.push(new Paragraph({ text: 'No issues found. Document looks well-optimised!' }));
  } else {
    for (const suggestion of analysis.suggestions) {
      children.push(new Paragraph({
        children: [new TextRun(`- ${suggestion}`)],
      }));
    }
  }

  const doc = new Document({ sections: [{ children }] });
  return Buffer.from(await Packer.toBuffer(doc));
}
