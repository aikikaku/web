import { cookies, draftMode } from 'next/headers';
import { redirect } from 'next/navigation';
import type { NextRequest } from 'next/server';
import { PREVIEW_COOKIE, safeReturnPath } from '@/lib/microcms/preview';

/** プレビューを終えて、公開中の内容に戻す（?path= のページへ戻る） */
export async function GET(request: NextRequest) {
  (await draftMode()).disable();
  (await cookies()).delete(PREVIEW_COOKIE);
  redirect(safeReturnPath(request.nextUrl.searchParams.get('path')));
}
