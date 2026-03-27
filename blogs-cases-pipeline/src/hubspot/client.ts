import fetch from 'isomorphic-fetch';

export interface HubSpotConfig {
  accessToken: string;
  blogGroupId: string;
}

export interface BlogPost {
  id: string;
  name: string;
  slug: string;
  state: string;
  url: string;
  previewUrl: string;
}

export interface CreateBlogPostParams {
  name: string;
  contentGroupId: string;
  postBody: string;
  slug?: string;
  metaDescription?: string;
  state?: 'DRAFT' | 'PUBLISHED';
}

export class HubSpotClient {
  private baseUrl = 'https://api.hubapi.com';

  constructor(private cfg: HubSpotConfig) {}

  private headers(): Record<string, string> {
    return {
      Authorization: `Bearer ${this.cfg.accessToken}`,
      'Content-Type': 'application/json',
    };
  }

  async createBlogPost(params: CreateBlogPostParams): Promise<BlogPost> {
    const url = `${this.baseUrl}/cms/v3/blogs/posts`;
    const slug = params.slug || params.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

    const body = {
      name: params.name,
      contentGroupId: params.contentGroupId || this.cfg.blogGroupId,
      postBody: params.postBody,
      slug,
      metaDescription: params.metaDescription || '',
      state: params.state || 'DRAFT',
      htmlTitle: params.name,
    };

    const res = await fetch(url, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      throw new Error(`HubSpot createBlogPost failed: ${res.status} ${await res.text()}`);
    }

    const data = await res.json();
    return {
      id: data.id,
      name: data.name,
      slug: data.slug,
      state: data.state,
      url: data.url || '',
      previewUrl: data.previewUrl || `https://app.hubspot.com/blog/${data.id}/preview`,
    };
  }
}
