import { createHash, timingSafeEqual } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';

/**
 * 公開前の Basic 認証（Next.js 16 の proxy。旧 middleware）。
 *
 * - 環境変数 BASIC_AUTH_USER / BASIC_AUTH_PASSWORD が設定されている時のみ有効。
 *   未設定なら認証なし (本番公開後に環境変数を外せば全公開モードに戻せる)。
 * - 認証は HTTP Basic 認証 (Authorization: Basic base64(user:pass))。
 * - /_next/static, favicon, /robots.txt 等の公開アセットは除外。
 * - 本番（Production）環境には設定せず、プレビュー環境にだけ設定する。
 */

/**
 * 2 つの文字列が同じか。SHA-256 にしてから timingSafeEqual で比べる。
 * === は違う文字が見つかった所で止まるので、かかった時間から、先頭の何文字が合っているかを推測できる。
 * ハッシュにするのは、長さを 32 バイトにそろえるため（timingSafeEqual は長さが違うと例外を投げる）。
 */
function sameText(a: string, b: string): boolean {
  const digest = (value: string) => createHash('sha256').update(value).digest();
  return timingSafeEqual(digest(a), digest(b));
}

export function proxy(req: NextRequest) {
  const user = process.env.BASIC_AUTH_USER;
  const password = process.env.BASIC_AUTH_PASSWORD;

  // 環境変数未設定 → 認証スキップ
  if (!user || !password) {
    return NextResponse.next();
  }

  const auth = req.headers.get('authorization');
  if (auth) {
    const [scheme, encoded] = auth.split(' ');
    if (scheme === 'Basic' && encoded) {
      // base64 として読めない値は atob が例外を投げる。500 にせず、認証の失敗（401）として扱う
      let decoded = '';
      try {
        decoded = atob(encoded);
      } catch {
        decoded = '';
      }
      const idx = decoded.indexOf(':');
      const u = idx >= 0 ? decoded.slice(0, idx) : '';
      const p = idx >= 0 ? decoded.slice(idx + 1) : '';
      // ID が違っても、パスワードも比べる（どちらが違うかを、かかった時間から読み取れないように）
      const userOk = sameText(u, user);
      const passwordOk = sameText(p, password);
      if (idx >= 0 && userOk && passwordOk) {
        return NextResponse.next();
      }
    }
  }

  return new NextResponse('Authentication required', {
    status: 401,
    headers: {
      'WWW-Authenticate': 'Basic realm="ai-kikaku preview"',
    },
  });
}

// 静的アセット系・public 配下は認証対象から除外
export const config = {
  matcher: [
    // 全ページに適用しつつ、以下を除外:
    //   /_next/static, /_next/image, /images, /robots.txt, /sitemap.xml
    '/((?!_next/static|_next/image|images|robots\\.txt|sitemap\\.xml).*)',
  ],
};
