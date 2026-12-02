import { cookies, draftMode } from 'next/headers';
import { redirect } from 'next/navigation';
import type { NextRequest } from 'next/server';
import { getProperty, getStory } from '@/lib/microcms/queries';
import {
  PREVIEW_COOKIE,
  parsePreviewPage,
  parsePreviewTarget,
  previewPath,
  toPreviewCookie,
} from '@/lib/microcms/preview';

/**
 * microCMS の「画面プレビュー」の遷移先。下書きを取れることを確かめてから、
 * Draft Mode を有効にして記事のページへ移る（決まりは lib/microcms/preview.ts）。
 */

const text = (body: string, status: number) =>
  new Response(body, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const page = parsePreviewPage({ endpoint: params.get('endpoint'), id: params.get('id') });
  if (!page) return text('プレビューの URL が正しくありません。', 400);

  // 公開中で下書きのない記事は、microCMS が draftKey を空で渡す。そのときは公開中のページをそのまま開く
  const draftKey = params.get('draftKey');
  if (!draftKey) {
    (await draftMode()).disable();
    (await cookies()).delete(PREVIEW_COOKIE);
    redirect(previewPath(page));
  }

  const target = parsePreviewTarget({ ...page, draftKey });
  if (!target) return text('プレビューの URL が正しくありません。', 400);

  const getDraft = target.endpoint === 'properties' ? getProperty : getStory;
  const draft = await getDraft(target.id, target.draftKey).catch(() => null);
  if (!draft) return text('下書きが見つかりません。', 404);

  (await draftMode()).enable();
  (await cookies()).set(PREVIEW_COOKIE, toPreviewCookie(target), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  });
  redirect(previewPath(target));
}
