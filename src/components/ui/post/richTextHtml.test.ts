import { describe, expect, test } from 'vitest';
import { markPortraitImages, speakerFromStaff, toRichTextHtml } from './richTextHtml';

const html = (staff: string[] | undefined) => toRichTextHtml('<blockquote><p>静かな住宅地です。</p></blockquote>', speakerFromStaff(staff));

describe('吹き出しの話し手', () => {
  test('担当者を選んだ物件は、その人の名前と写真を出す', () => {
    const out = html(['髙野恒成']);
    expect(out).toContain('<span class="rich-comment-avatar-name">髙野恒成</span>');
    expect(out).toContain("background-image:url('/images/staff-interview/avatar-tsunenari.jpg')");
    expect(out).toContain('<div class="rich-comment-bubble"><p>静かな住宅地です。</p></div>');
  });

  test('大地さんを選んだ物件は、大地さんの写真を出す', () => {
    expect(html(['髙野大地'])).toContain("background-image:url('/images/staff-interview/avatar-daichi.jpg')");
  });

  test('担当者が未設定（microCMS では []）・知らない名前なら「アイ企画」のまま（写真は既定）', () => {
    for (const staff of [undefined, [], ['退職した人']]) {
      const out = html(staff);
      expect(out).toContain('<span class="rich-comment-avatar-name">アイ企画</span>');
      expect(out).toContain('<div class="rich-comment-avatar-circle"></div>');
    }
  });
});

describe('縦長の写真', () => {
  const portrait = '<figure><img src="https://images.microcms-assets.io/a/tate.jpg" alt="" width="1359" height="2048"></figure>';
  const landscape = '<figure><img src="https://images.microcms-assets.io/a/yoko.jpg" alt="" width="2048" height="1359"></figure>';

  test('height が width より大きい写真に、縦のまま出す目印を付ける', () => {
    expect(markPortraitImages(portrait)).toBe(
      '<figure><img class="rich-portrait" src="https://images.microcms-assets.io/a/tate.jpg" alt="" width="1359" height="2048"></figure>',
    );
  });

  test('横長・正方形・寸法が分からない写真はそのまま（横長の枠に切り抜く）', () => {
    const square = '<img src="/a.jpg" width="800" height="800">';
    const unknown = '<img src="/a.jpg" alt="">';
    for (const html of [landscape, square, unknown]) expect(markPortraitImages(html)).toBe(html);
  });

  test('すでに class がある写真は、その class を残して目印を足す', () => {
    expect(markPortraitImages('<img class="m-hide" src="/a.jpg" width="3" height="4">')).toBe(
      '<img class="rich-portrait m-hide" src="/a.jpg" width="3" height="4">',
    );
  });

  test('目印を付けるのは keepPortrait を指定した時だけ', () => {
    // 物件と暮らしを知る（/stories/[id]）の本文は keepPortrait を渡す。渡さない呼び出しは切り抜いたまま
    expect(toRichTextHtml(portrait + landscape, undefined, { keepPortrait: true })).toBe(markPortraitImages(portrait) + landscape);
    expect(toRichTextHtml(portrait + landscape)).toBe(portrait + landscape);
  });
});
