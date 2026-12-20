import type { MicroCMSListResponse, Property } from '@/types/microcms';

/** microCMS の選択フィールド「HP掲載」（webListing）で「資料のみ」を選んだときの値 */
export const DOCS_ONLY_WEB_LISTING = 'docsOnly';

/**
 * HP に出してよい物件だけを取る microCMS の絞り込み。
 * 未設定（空欄）の物件も出すため、not_exists と not_contains を or でつなぐ
 */
export const PUBLIC_WEB_LISTING_FILTER =
  '(webListing[not_exists][or]webListing[not_contains]docsOnly)';

type WebListingValue = Property['webListing'] | string | null;

/**
 * 「資料のみ」の物件か。microCMS のセレクトは配列で返る。
 * 未設定・空配列・別の値は HP に出す
 */
export function isDocsOnlyProperty(property: { webListing?: WebListingValue } | null | undefined): boolean {
  if (!property) return false;
  const value = property.webListing;
  if (value == null || value === '') return false;
  const list = Array.isArray(value) ? value : [value];
  return list.map(String).includes(DOCS_ONLY_WEB_LISTING);
}

/** 一覧から「資料のみ」の物件を除く（モックや、展開済みの関連物件など） */
export function excludeDocsOnlyProperties<T extends { webListing?: WebListingValue }>(items: T[]): T[] {
  return items.filter((item) => !isDocsOnlyProperty(item));
}

/**
 * 既存の microCMS filters に、HP 掲載の条件を [and] で足す。
 * すでに同じ条件が入っていれば重ねない
 */
export function withPublicWebListingFilter(filters?: string): string {
  const trimmed = filters?.trim();
  if (!trimmed) return PUBLIC_WEB_LISTING_FILTER;
  if (trimmed.includes(PUBLIC_WEB_LISTING_FILTER) || trimmed.includes('webListing[not_contains]docsOnly')) {
    return trimmed;
  }
  return `${trimmed}[and]${PUBLIC_WEB_LISTING_FILTER}`;
}

/** fields 指定があるとき、アプリ側の除外判定に使う webListing を足す */
export function withWebListingField(fields: string): string {
  const parts = fields
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
  if (parts.includes('webListing')) return parts.join(',');
  return [...parts, 'webListing'].join(',');
}

/** 物件一覧の取得条件に、HP 掲載の絞り込み（と fields の webListing）を足す */
export function publicPropertyListQueries(queries: Record<string, unknown> = {}): Record<string, unknown> {
  const next: Record<string, unknown> = {
    ...queries,
    filters: withPublicWebListingFilter(typeof queries.filters === 'string' ? queries.filters : undefined),
  };
  if (typeof queries.fields === 'string') {
    next.fields = withWebListingField(queries.fields);
  }
  return next;
}

/** 一覧レスポンスから「資料のみ」を除く。API 側で既に除けていれば件数はそのまま */
export function excludeDocsOnlyFromList(data: MicroCMSListResponse<Property>): MicroCMSListResponse<Property> {
  const contents = excludeDocsOnlyProperties(data.contents);
  const removed = data.contents.length - contents.length;
  return removed === 0 ? data : { ...data, contents, totalCount: Math.max(0, data.totalCount - removed) };
}
