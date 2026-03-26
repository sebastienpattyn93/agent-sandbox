import { buildChecklistHtml } from '../src/hubspot/email';

describe('HubSpot Email', () => {
  describe('buildChecklistHtml', () => {
    it('includes blog post title', () => {
      const html = buildChecklistHtml({
        to: 'test@example.com',
        blogPostTitle: 'My Test Blog',
        previewUrl: 'https://hubspot.com/preview/123',
      });
      expect(html).toContain('My Test Blog');
    });

    it('includes preview URL', () => {
      const html = buildChecklistHtml({
        to: 'test@example.com',
        blogPostTitle: 'Test',
        previewUrl: 'https://hubspot.com/preview/123',
      });
      expect(html).toContain('https://hubspot.com/preview/123');
    });

    it('includes checklist items', () => {
      const html = buildChecklistHtml({
        to: 'test@example.com',
        blogPostTitle: 'Test',
        previewUrl: 'https://hubspot.com/preview/123',
      });
      expect(html).toContain('Check HubSpot preview URL');
      expect(html).toContain('Create visual/banner');
    });

    it('produces valid HTML structure', () => {
      const html = buildChecklistHtml({
        to: 'test@example.com',
        blogPostTitle: 'Test',
        previewUrl: 'https://hubspot.com/preview/123',
      });
      expect(html).toContain('<!DOCTYPE html>');
      expect(html).toContain('</html>');
    });
  });
});
