import { describe, expect, test } from 'vitest';
import { markPortraitImages } from '@/lib/portraitImage';
import { optimizeRichImages, speakerFromStaff, toRichTextHtml } from './richTextHtml';

const html = (staff: string[] | undefined) => toRichTextHtml('<blockquote><p>静かな住宅地です。</p></blockquote>', speakerFromStaff(staff));
const attr = (tag: string, name: string) => new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1];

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

describe('縦長の写真と画像最適化の連携（toRichTextHtml）', () => {
  const PORTRAIT_RAW = 'https://images.microcms-assets.io/a/tate.jpg';
  const LANDSCAPE_RAW = 'https://images.microcms-assets.io/a/yoko.jpg';
  const portrait = `<figure><img src="${PORTRAIT_RAW}" alt="" width="1359" height="2048"></figure>`;
  const landscape = `<figure><img src="${LANDSCAPE_RAW}" alt="" width="2048" height="1359"></figure>`;

  test('縦長は rich-portrait を付けた上で 6 割幅の sizes・srcset を付け、横長は本文幅の sizes・srcset を付ける', () => {
    const portraitOut = toRichTextHtml(portrait);
    expect(attr(portraitOut, 'class')).toBe('rich-portrait');
    expect(attr(portraitOut, 'src')).toBe(`${PORTRAIT_RAW}?w=1280&amp;fm=webp&amp;q=75&amp;fit=crop`);
    expect(attr(portraitOut, 'srcset')).toBe(
      [640, 960, 1280, 1359].map((w) => `${PORTRAIT_RAW}?w=${w}&amp;fm=webp&amp;q=75&amp;fit=crop ${w}w`).join(', '),
    );
    // markPortraitImages のあとに optimizeRichImages が走らないと 51vw / 734px になり失敗する
    expect(attr(portraitOut, 'sizes')).toBe(
      '(min-width: 1440px) 30.6vw, (min-width: 993px) 440px, (orientation: landscape) and (min-width: 768px) and (min-height: 500px) 440px, 100vw',
    );
    expect(attr(portraitOut, 'loading')).toBe('lazy');
    expect(attr(portraitOut, 'decoding')).toBe('async');
    expect(attr(portraitOut, 'data-raw-src')).toBe(PORTRAIT_RAW);

    const landscapeOut = toRichTextHtml(landscape);
    expect(attr(landscapeOut, 'class')).toBeUndefined();
    expect(attr(landscapeOut, 'src')).toBe(`${LANDSCAPE_RAW}?w=1280&amp;fm=webp&amp;q=75&amp;fit=crop`);
    expect(attr(landscapeOut, 'srcset')).toBe(
      [640, 960, 1280, 1600, 2048].map((w) => `${LANDSCAPE_RAW}?w=${w}&amp;fm=webp&amp;q=75&amp;fit=crop ${w}w`).join(', '),
    );
    expect(attr(landscapeOut, 'sizes')).toBe(
      '(min-width: 1440px) 51vw, (min-width: 993px) 734px, (orientation: landscape) and (min-width: 768px) and (min-height: 500px) 734px, 100vw',
    );
    expect(attr(landscapeOut, 'loading')).toBe('lazy');
    expect(attr(landscapeOut, 'decoding')).toBe('async');
    expect(attr(landscapeOut, 'data-raw-src')).toBe(LANDSCAPE_RAW);
  });
});

describe('本文の写真を縮めて読み込む', () => {
  const RAW = 'https://images.microcms-assets.io/a/yoko.jpg';
  const at = (w: number) => `${RAW}?w=${w}&amp;fm=webp&amp;q=75&amp;fit=crop`;

  test('元の幅以下の srcset と本文の幅の sizes を付け、src は 1280 にし、画面に近づいてから読み込む', () => {
    const out = optimizeRichImages(`<figure><img src="${RAW}" alt="" width="3696" height="2456"></figure>`);
    expect(attr(out, 'src')).toBe(at(1280));
    expect(attr(out, 'srcset')).toBe([640, 960, 1280, 1600, 2048].map((w) => `${at(w)} ${w}w`).join(', '));
    expect(attr(out, 'sizes')).toBe('(min-width: 1440px) 51vw, (min-width: 993px) 734px, (orientation: landscape) and (min-width: 768px) and (min-height: 500px) 734px, 100vw');
    expect(attr(out, 'loading')).toBe('lazy');
    expect(attr(out, 'decoding')).toBe('async');
    // 画像 API が失敗した時に切り替える元の画像。width・height・alt は残す
    expect(attr(out, 'data-raw-src')).toBe(RAW);
    expect(out).toContain('alt="" width="3696" height="2456"');
  });

  test('元の写真が小さい時は、元の幅を超える幅を出さず、元の幅を最後の候補にする', () => {
    const small = optimizeRichImages(`<img src="${RAW}" width="1172" height="800">`);
    expect(attr(small, 'srcset')).toBe(`${at(640)} 640w, ${at(960)} 960w, ${at(1172)} 1172w`);
    expect(attr(small, 'src')).toBe(at(1172));
    const tiny = optimizeRichImages(`<img src="${RAW}" width="300" height="200">`);
    expect(attr(tiny, 'srcset')).toBe(`${at(300)} 300w`);
  });

  test('PC の縦長の写真は、本文の幅の 6 割を sizes にする', () => {
    const out = optimizeRichImages(markPortraitImages(`<img src="${RAW}" width="1359" height="2048">`));
    // 734 × 0.6 ≒ 440px、1440px 以上は 51% × 0.6
    expect(attr(out, 'sizes')).toBe('(min-width: 1440px) 30.6vw, (min-width: 993px) 440px, (orientation: landscape) and (min-width: 768px) and (min-height: 500px) 440px, 100vw');
  });

  test('microCMS 以外の画像・URL に ? がある写真・GIF と SVG はそのまま', () => {
    for (const img of [
      '<img src="/images/a.jpg" width="800" height="600">',
      `<img src="${RAW}?w=500" width="800" height="600">`,
      '<img src="https://images.microcms-assets.io/a/anime.gif" width="800" height="600">',
      '<img src="https://images.microcms-assets.io/a/logo.svg" width="800" height="600">',
    ]) {
      expect(optimizeRichImages(img)).toBe(img);
    }
  });

  test('loading・decoding の指定がある時は、その指定を残す', () => {
    const out = optimizeRichImages(`<img loading="eager" src="${RAW}" width="2000" height="1000">`);
    expect(out.match(/loading=/g)).toHaveLength(1);
    expect(attr(out, 'loading')).toBe('eager');
  });
});

describe('Spotify の埋め込み', () => {
  const album = '7sScYIMy44GyOll7TpWcak';
  const track = '4cOdK2wGLETKBW3PvgPWqT';
  const playlist = '37i9dQZF1DXcBWIGoYBM5M';
  const episode = '0Q86acNRm6V9GYx55SXKwf';
  const show = '6kAsbP8pxwaU2kPibKTuHE';
  const artist = '7w29T9mEjGJqTwnRhM6iq8';
  const link = (href: string, text = href) =>
    `<p><a href="${href}" target="_blank" rel="noopener noreferrer">${text}</a></p>`;

  test('段落に Spotify のリンクだけがあるときは、公式のプレーヤーにする', () => {
    const out = toRichTextHtml(link(`https://open.spotify.com/album/${album}`));
    expect(out).toContain('class="rich-spotify"');
    expect(out).toContain(`src="https://open.spotify.com/embed/album/${album}"`);
    expect(out).toContain('width="100%"');
    expect(out).toContain('height="352"');
    expect(out).toContain('loading="lazy"');
    expect(out).toContain('allowfullscreen=""');
    expect(out).toContain('allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"');
    expect(out).not.toContain('<a ');
    expect(out).not.toContain('target=');
  });

  test('曲・エピソード・番組は高さ 152、プレイリストとアーティストは 352', () => {
    expect(toRichTextHtml(link(`https://open.spotify.com/track/${track}`, '曲'))).toContain(
      `src="https://open.spotify.com/embed/track/${track}" width="100%" height="152"`,
    );
    expect(toRichTextHtml(link(`https://open.spotify.com/episode/${episode}`))).toContain(
      `src="https://open.spotify.com/embed/episode/${episode}" width="100%" height="152"`,
    );
    expect(toRichTextHtml(link(`https://open.spotify.com/show/${show}`))).toContain(
      `src="https://open.spotify.com/embed/show/${show}" width="100%" height="152"`,
    );
    expect(toRichTextHtml(link(`https://open.spotify.com/playlist/${playlist}`))).toContain(
      `src="https://open.spotify.com/embed/playlist/${playlist}" width="100%" height="352"`,
    );
    expect(toRichTextHtml(link(`https://open.spotify.com/artist/${artist}`))).toContain(
      `src="https://open.spotify.com/embed/artist/${artist}" width="100%" height="352"`,
    );
  });

  test('同じ段落にリンクが二つあるときは、そのまま', () => {
    const out = `<p><a href="https://open.spotify.com/album/${album}">A</a> <a href="https://open.spotify.com/track/${track}">B</a></p>`;
    expect(toRichTextHtml(out)).toBe(out);
  });

  test('文の途中のリンクと、Spotify 以外のリンクは、そのまま', () => {
    const inline = `<p>ジャケットは<a href="https://open.spotify.com/album/${album}">Vespertine</a>です。</p>`;
    const instagram = '<p><a href="https://www.instagram.com/summit_saito/" target="_blank" rel="noopener noreferrer">https://www.instagram.com/summit_saito/</a></p>';
    const sentence = `<p>Instagram：<a href="https://www.instagram.com/summit_saito/">https://www.instagram.com/summit_saito/</a></p>`;
    expect(toRichTextHtml(inline)).toBe(inline);
    expect(toRichTextHtml(instagram)).toBe(instagram);
    expect(toRichTextHtml(sentence)).toBe(sentence);
  });

  test('言語やクエリ、すでに embed の URL、http でも、embed のパスだけを組み立てる', () => {
    const intl = toRichTextHtml(
      link(`https://open.spotify.com/intl-ja/album/${album}?si=abc&amp;utm_source=copy-link`),
    );
    expect(intl).toContain(`src="https://open.spotify.com/embed/album/${album}"`);
    expect(intl).not.toContain('si=');
    expect(intl).not.toContain('utm_source');

    const already = toRichTextHtml(link(`https://open.spotify.com/embed/playlist/${playlist}?utm_source=generator`));
    expect(already).toContain(`src="https://open.spotify.com/embed/playlist/${playlist}"`);

    const http = toRichTextHtml(link(`http://open.spotify.com/track/${track}`));
    expect(http).toContain(`src="https://open.spotify.com/embed/track/${track}"`);
  });

  test('open.spotify.com の embed 以外はプレーヤーにしない', () => {
    const cases = [
      `https://evil.example/embed/album/${album}`,
      `https://open.spotify.com.evil.example/album/${album}`,
      `https://open.spotify.com/search/vespertine`,
      `https://notspotify.com/track/${track}`,
      `javascript:alert('https://open.spotify.com/track/${track}')`,
      `https://open.spotify.com/user/spotify/playlist/${playlist}`,
    ];
    for (const href of cases) {
      const input = link(href, 'x');
      expect(toRichTextHtml(input)).toBe(input);
    }
  });

  test('リンク先の属性やクエリは、組み立てた iframe にコピーしない', () => {
    const input = `<p><a href="https://open.spotify.com/album/${album}?x=1" onclick="alert(1)" target="_blank">x</a></p>`;
    const out = toRichTextHtml(input);
    expect(out).toContain(`src="https://open.spotify.com/embed/album/${album}"`);
    expect(out).not.toContain('onclick');
    expect(out).not.toContain('alert');
    expect(out).not.toContain('?x=');
  });

  test('URL だけの段落もプレーヤーにし、前後の本文はそのまま', () => {
    const before = '<p>デザインを志すきっかけとなったのは、意外にも音楽でした。</p>';
    const bare = `<p>https://open.spotify.com/album/${album}</p>`;
    const after = '<p>帰国後に、多摩美術大学グラフィックデザイン科へ入学した齋藤さん。</p>';
    const out = toRichTextHtml(before + bare + after);
    expect(out.startsWith(before)).toBe(true);
    expect(out.endsWith(after)).toBe(true);
    expect(out).toContain(`src="https://open.spotify.com/embed/album/${album}"`);
  });
});

describe('見出しの段階', () => {
  const content = '<h5>住まい</h5><h3>家族の手で仕上げた、リノベの家。</h3><p>本文</p><h5 id="x" class="y">移住の決め手</h5><h3 style="text-align:center">東京の子育て</h3>';

  test('h5 は目次のラベル（見出しではない p）にし、目次用の id を順に付ける', () => {
    const out = toRichTextHtml(content);
    expect(out).toContain('<p class="rich-label" id="toc-0">住まい</p>');
    expect(out).toContain('<p class="rich-label" id="toc-1">移住の決め手</p>');
    expect(out).not.toMatch(/<\/?h5/);
  });

  test('h3 は本文の見出し（h2）にする。属性は残す', () => {
    const out = toRichTextHtml(content);
    expect(out).toContain('<h2>家族の手で仕上げた、リノベの家。</h2>');
    expect(out).toContain('<h2 style="text-align:center">東京の子育て</h2>');
    expect(out).not.toMatch(/<\/?h3/);
  });
});
