import { beforeEach, describe, expect, test, vi } from 'vitest';

const getList = vi.hoisted(() => vi.fn());
vi.mock('./client', () => ({ client: { getList } }));
vi.mock('@/lib/env', () => ({ isMockMode: false }));

import { getCustomerVoices, getLatestCustomerVoices } from './queries';

const voice = (id: string, content: unknown) => ({ id, customerName: 'A 様', title: `声 ${id}`, date: '2026-01-01', order: 1, content });

describe('お客様の声の本文', () => {
  beforeEach(() => {
    getList.mockReset();
  });

  test('microCMS から受け取った本文は、無害化して返す（/voice はこの HTML をそのまま画面に入れる）', async () => {
    getList.mockResolvedValue({
      contents: [
        voice('safe', '<p>丁寧に対応していただきました。</p><p>ありがとうございました。</p>'),
        voice('evil', '<p onclick="alert(1)">本文</p><img src="x" onerror="alert(1)"><script>alert(1)</script><a href="javascript:alert(1)">リンク</a>'),
      ],
      totalCount: 2,
      offset: 0,
      limit: 50,
    });

    const data = await getCustomerVoices();

    expect(getList).toHaveBeenCalledWith(expect.objectContaining({ endpoint: 'customer-voices' }));
    expect(data.contents[0].content).toBe('<p>丁寧に対応していただきました。</p><p>ありがとうございました。</p>');
    expect(data.contents[1].content).toBe('<p>本文</p><img src="x" /><a>リンク</a>');
    // 本文のほかの項目と、件数などはそのまま
    expect(data.contents[1].title).toBe('声 evil');
    expect(data.totalCount).toBe(2);
  });

  test('トップのカルーセル用に取る声も、同じく無害化して返す', async () => {
    getList.mockResolvedValue({ contents: [voice('evil', '<p>本文<script>alert(1)</script></p>')], totalCount: 1, offset: 0, limit: 5 });
    const data = await getLatestCustomerVoices();
    expect(data.contents[0].content).toBe('<p>本文</p>');
  });

  test('本文が空の声は、そのまま返す', async () => {
    getList.mockResolvedValue({ contents: [voice('empty', undefined)], totalCount: 1, offset: 0, limit: 50 });
    const data = await getCustomerVoices();
    expect(data.contents[0].content).toBeUndefined();
  });
});
