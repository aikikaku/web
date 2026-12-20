import { describe, expect, test } from 'vitest';
import { isPortraitImage, markPortraitImages, PORTRAIT_IMAGE_CLASS } from './portraitImage';

describe('isPortraitImage', () => {
  test('height が width より大きい正の数値のときだけ true', () => {
    expect(isPortraitImage({ width: 1359, height: 2048 })).toBe(true);
    expect(isPortraitImage({ width: 2400, height: 3000 })).toBe(true);
  });

  test('横長・正方形・寸法が欠けている・0 以下のときは false', () => {
    expect(isPortraitImage({ width: 2048, height: 1359 })).toBe(false);
    expect(isPortraitImage({ width: 800, height: 800 })).toBe(false);
    expect(isPortraitImage({ width: 0, height: 10 })).toBe(false);
    expect(isPortraitImage({ width: -10, height: 20 })).toBe(false);
    expect(isPortraitImage({ width: Number.NaN, height: 20 })).toBe(false);
    expect(isPortraitImage({ width: 10, height: Number.POSITIVE_INFINITY })).toBe(false);
    expect(isPortraitImage({})).toBe(false);
    expect(isPortraitImage(undefined)).toBe(false);
    expect(isPortraitImage(null)).toBe(false);
  });
});

describe('markPortraitImages', () => {
  const portrait = '<figure><img src="https://images.microcms-assets.io/a/tate.jpg" alt="" width="1359" height="2048"></figure>';
  const landscape = '<figure><img src="https://images.microcms-assets.io/a/yoko.jpg" alt="" width="2048" height="1359"></figure>';

  test('縦長の写真に rich-portrait クラスを付ける', () => {
    expect(markPortraitImages(portrait)).toBe(
      `<figure><img class="${PORTRAIT_IMAGE_CLASS}" src="https://images.microcms-assets.io/a/tate.jpg" alt="" width="1359" height="2048"></figure>`,
    );
  });

  test('横長・正方形・寸法が分からない写真はそのまま', () => {
    const square = '<img src="/a.jpg" width="800" height="800">';
    const unknown = '<img src="/a.jpg" alt="">';
    for (const html of [landscape, square, unknown]) expect(markPortraitImages(html)).toBe(html);
  });

  test('すでに class がある写真は、その class を残して先頭に足す', () => {
    expect(markPortraitImages('<img class="m-hide" src="/a.jpg" width="3" height="4">')).toBe(
      `<img class="${PORTRAIT_IMAGE_CLASS} m-hide" src="/a.jpg" width="3" height="4">`,
    );
  });
});
