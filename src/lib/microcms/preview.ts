import { cookies, draftMode } from 'next/headers';

/**
 * microCMS の「画面プレビュー」で、公開前の下書きを本サイトのページで見る。
 *
 * microCMS の API 設定 → 画面プレビュー の遷移先 URL（API ごとに 1 つ）
 *   物件       https://<サイトのドメイン>/api/preview?endpoint=properties&id={CONTENT_ID}&draftKey={DRAFT_KEY}
 *   ストーリー https://<サイトのドメイン>/api/preview?endpoint=stories&id={CONTENT_ID}&draftKey={DRAFT_KEY}
 *
 * /api/preview が下書きを取れることを確かめてから、Next.js の Draft Mode を有効にし、
 * どの記事の下書きかを cookie に入れて記事のページへ移る。記事のページは、cookie の記事と
 * 同じ ID のときだけ下書きを読む（ほかのページは公開中の内容のまま）。
 */

export const PREVIEW_COOKIE = 'microcms_preview';

/** プレビューできる API と、その記事のページのパス */
export const PREVIEW_PATHS = {
  properties: '/properties',
  stories: '/stories',
} as const;

export type PreviewEndpoint = keyof typeof PREVIEW_PATHS;
export type PreviewTarget = { endpoint: PreviewEndpoint; id: string; draftKey: string };

// microCMS のコンテンツ ID と draftKey に使われる文字だけ通す（cookie とパスにそのまま入れるため）
const TOKEN = /^[A-Za-z0-9_-]{1,100}$/;

const isEndpoint = (value: unknown): value is PreviewEndpoint =>
  typeof value === 'string' && Object.hasOwn(PREVIEW_PATHS, value);

/** URL の endpoint・id を確かめる。足りない・形が違うときは null */
export function parsePreviewPage(input: {
  endpoint?: unknown;
  id?: unknown;
}): { endpoint: PreviewEndpoint; id: string } | null {
  const { endpoint, id } = input;
  if (!isEndpoint(endpoint)) return null;
  if (typeof id !== 'string' || !TOKEN.test(id)) return null;
  return { endpoint, id };
}

/** URL の endpoint・id・draftKey を確かめる。足りない・形が違うときは null */
export function parsePreviewTarget(input: {
  endpoint?: unknown;
  id?: unknown;
  draftKey?: unknown;
}): PreviewTarget | null {
  const page = parsePreviewPage(input);
  const { draftKey } = input;
  if (!page || typeof draftKey !== 'string' || !TOKEN.test(draftKey)) return null;
  return { ...page, draftKey };
}

/** 記事のページのパス（例: /properties/abc123） */
export function previewPath(target: { endpoint: PreviewEndpoint; id: string }): string {
  return `${PREVIEW_PATHS[target.endpoint]}/${target.id}`;
}

/** cookie に入れる値（例: properties:abc123:xyz789）。3 つとも「:」を含まない */
export function toPreviewCookie(target: PreviewTarget): string {
  return [target.endpoint, target.id, target.draftKey].join(':');
}

export function fromPreviewCookie(value: string | undefined): PreviewTarget | null {
  if (!value) return null;
  const [endpoint, id, draftKey, ...rest] = value.split(':');
  if (rest.length > 0) return null;
  return parsePreviewTarget({ endpoint, id, draftKey });
}

/** プレビューを終えたあとに戻るパス。サイト内のパス（/ で始まり、// で始まらない）だけ通す */
export function safeReturnPath(value: string | null | undefined): string {
  return value && /^\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_-]*$/.test(value) ? value : '/';
}

/** このページで読む下書きの draftKey。プレビュー中でない・ほかの記事のプレビュー中なら undefined */
export async function previewDraftKey(endpoint: PreviewEndpoint, id: string): Promise<string | undefined> {
  // Draft Mode でないときは cookie を読まない（読むとページが静的に作られなくなるため）
  const { isEnabled } = await draftMode();
  if (!isEnabled) return undefined;
  const target = fromPreviewCookie((await cookies()).get(PREVIEW_COOKIE)?.value);
  return target && target.endpoint === endpoint && target.id === id ? target.draftKey : undefined;
}
