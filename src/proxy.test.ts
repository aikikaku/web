import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { proxy } from './proxy';

const basic = (value: string) => `Basic ${Buffer.from(value).toString('base64')}`;

function send(authorization?: string) {
  const headers = authorization === undefined ? undefined : { authorization };
  return proxy(new NextRequest('https://www.example.test/', { headers }));
}

/** 通したときは、Next が次へ進める印を付ける */
const passed = (res: Response) => res.headers.get('x-middleware-next') === '1';

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('Basic 認証（環境変数があるとき）', () => {
  beforeEach(() => {
    vi.stubEnv('BASIC_AUTH_USER', 'staff');
    vi.stubEnv('BASIC_AUTH_PASSWORD', 'open:sesame');
  });

  it('Authorization が無ければ 401 を返し、入力を求める', () => {
    const res = send();
    expect(res.status).toBe(401);
    expect(res.headers.get('www-authenticate')).toContain('Basic');
  });

  it('base64 として読めない値でも、例外にせず 401 を返す', () => {
    // どれも atob が例外を投げる値
    for (const value of ['Basic %%%', 'Basic a', 'Basic ab=cd']) expect(send(value).status, value).toBe(401);
  });

  it('「:」の無い値・Basic 以外の方式は 401', () => {
    expect(send(basic('staff')).status).toBe(401);
    expect(send('Bearer abc').status).toBe(401);
    expect(send('Basic').status).toBe(401);
  });

  it('ID かパスワードが違えば 401（前半だけ合う・後ろに足した値も通さない）', () => {
    for (const value of ['staff:wrong', 'other:open:sesame', 'staff:open', 'staff:open:sesame!', 'staf:open:sesame', ':open:sesame', 'staff:']) {
      const res = send(basic(value));
      expect(res.status, value).toBe(401);
      expect(passed(res), value).toBe(false);
    }
  });

  it('ID とパスワードが合えば通す（パスワードの中の「:」はそのまま扱う）', () => {
    const res = send(basic('staff:open:sesame'));
    expect(res.status).toBe(200);
    expect(passed(res)).toBe(true);
  });
});

describe('Basic 認証（環境変数が無いとき）', () => {
  it('どちらかが無ければ、認証なしで通す', () => {
    expect(passed(send())).toBe(true);
    vi.stubEnv('BASIC_AUTH_USER', 'staff');
    expect(passed(send())).toBe(true);
  });
});
