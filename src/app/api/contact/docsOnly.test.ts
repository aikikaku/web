import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Property } from '@/types/microcms';

const mocks = vi.hoisted(() => ({
  getProperty: vi.fn(),
  deliverInquiry: vi.fn(),
}));

vi.mock('botid/server', () => ({
  checkBotId: async () => ({ isBot: false }),
}));

vi.mock('@/lib/microcms/queries', () => ({
  getProperty: mocks.getProperty,
}));

vi.mock('@/lib/contact/deliver', () => ({
  deliverInquiry: mocks.deliverInquiry,
}));

vi.mock('@/lib/monitoring', () => ({
  reportError: vi.fn(),
}));

import { POST } from './route';

const property = (overrides: Partial<Property> = {}): Property =>
  ({
    id: 'prop-1',
    title: '問い合わせ対象の物件',
    location: '三島市',
    status: 'available',
    ...overrides,
  }) as Property;

const inquiryBody = (propertyId: string) => ({
  kind: 'property',
  propertyId,
  consent: true,
  values: {
    name: '山田 太郎',
    kana: 'ヤマダ タロウ',
    phone: '090-1234-5678',
    email: 'yamada@example.jp',
    requests: ['実際に物件を見たい'],
    message: '内見したい',
  },
});

beforeEach(() => {
  vi.clearAllMocks();
  mocks.deliverInquiry.mockResolvedValue({ ok: true });
});

describe('物件問い合わせ API の HP掲載', () => {
  it('掲載中の物件なら受け付ける', async () => {
    mocks.getProperty.mockResolvedValue(property());
    const response = await POST(
      new Request('https://www.aikikaku.net/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(inquiryBody('prop-1')),
      }),
    );
    expect(response.status).toBe(200);
    expect(mocks.deliverInquiry).toHaveBeenCalled();
  });

  it('docsOnly の物件は存在しない物件と同じ扱いにする', async () => {
    mocks.getProperty.mockResolvedValue(property({ id: 'prop-docs', webListing: ['docsOnly'] }));
    const response = await POST(
      new Request('https://www.aikikaku.net/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(inquiryBody('prop-docs')),
      }),
    );
    expect(response.status).toBe(400);
    expect(mocks.deliverInquiry).not.toHaveBeenCalled();
  });
});
