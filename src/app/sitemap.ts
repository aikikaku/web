import { MetadataRoute } from 'next';
import { getProperties, getStories } from '@/lib/microcms/queries';
import { SITE_URL } from '@/lib/site';
import { isDocsOnlyProperty } from '@/lib/webListing';
import type { Property } from '@/types/microcms';

interface Entry {
  id: string;
  updatedAt: string;
  webListing?: Property['webListing'];
}

/**
 * 一覧を全件取る（id と更新日だけ）。microCMS は 1 回に 100 件までしか返さないので、offset を進めて取る。
 * 100 件で止めると、それより後の物件のページがサイトマップに載らない。取れなかった時は、取れた分までを返す
 */
async function allEntries(
  fetchPage: (queries: Record<string, unknown>) => Promise<{ contents: Entry[]; totalCount: number }>,
  fields: string,
): Promise<Entry[]> {
  const LIMIT = 100;
  const all: Entry[] = [];
  try {
    for (let offset = 0; ; offset += LIMIT) {
      const page = await fetchPage({ limit: LIMIT, offset, fields });
      all.push(...page.contents);
      if (page.contents.length === 0 || offset + LIMIT >= page.totalCount) break;
    }
  } catch {
    // 途中で失敗しても、サイトマップ自体は返す
  }
  return all;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticPages = [
    { url: SITE_URL, lastModified: new Date(), changeFrequency: 'weekly' as const, priority: 1 },
    { url: `${SITE_URL}/properties`, lastModified: new Date(), changeFrequency: 'daily' as const, priority: 0.9 },
    { url: `${SITE_URL}/stories`, lastModified: new Date(), changeFrequency: 'weekly' as const, priority: 0.8 },
    { url: `${SITE_URL}/about`, lastModified: new Date(), changeFrequency: 'monthly' as const, priority: 0.6 },
    { url: `${SITE_URL}/message`, lastModified: new Date(), changeFrequency: 'monthly' as const, priority: 0.5 },
    { url: `${SITE_URL}/staff-interview`, lastModified: new Date(), changeFrequency: 'monthly' as const, priority: 0.5 },
    { url: `${SITE_URL}/for-customer`, lastModified: new Date(), changeFrequency: 'monthly' as const, priority: 0.7 },
    { url: `${SITE_URL}/for-owner`, lastModified: new Date(), changeFrequency: 'monthly' as const, priority: 0.7 },
    { url: `${SITE_URL}/voice`, lastModified: new Date(), changeFrequency: 'monthly' as const, priority: 0.5 },
    { url: `${SITE_URL}/contact`, lastModified: new Date(), changeFrequency: 'yearly' as const, priority: 0.5 },
    { url: `${SITE_URL}/privacy-policy`, lastModified: new Date(), changeFrequency: 'yearly' as const, priority: 0.3 },
  ];

  const [properties, stories] = await Promise.all([
    allEntries(getProperties, 'id,updatedAt,webListing'),
    allEntries(getStories, 'id,updatedAt'),
  ]);

  const propertyPages = properties.filter((p) => !isDocsOnlyProperty(p)).map((p) => ({
    url: `${SITE_URL}/properties/${p.id}`,
    lastModified: new Date(p.updatedAt),
    changeFrequency: 'weekly' as const,
    priority: 0.8,
  }));

  const storyPages = stories.map((s) => ({
    url: `${SITE_URL}/stories/${s.id}`,
    lastModified: new Date(s.updatedAt),
    changeFrequency: 'monthly' as const,
    priority: 0.7,
  }));

  return [...staticPages, ...propertyPages, ...storyPages];
}
