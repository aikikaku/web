import { describe, expect, test } from 'vitest';
import { sanitizeCmsHtml } from '@/lib/cmsHtml';
import { markPortraitImages, optimizeRichImages, speakerFromStaff, toRichTextHtml } from './richTextHtml';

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
    // toRichTextHtml は、はじめに無害化する（img の閉じ方が <img … /> になる）
    const safe = sanitizeCmsHtml(portrait + landscape);
    expect(toRichTextHtml(portrait + landscape, undefined, { keepPortrait: true })).toBe(optimizeRichImages(markPortraitImages(safe)));
    expect(toRichTextHtml(portrait + landscape)).toBe(optimizeRichImages(safe));
  });
});

describe('本文の写真を縮めて読み込む', () => {
  const RAW = 'https://images.microcms-assets.io/a/yoko.jpg';
  const at = (w: number) => `${RAW}?w=${w}&amp;fm=webp&amp;q=75&amp;fit=crop`;
  const attr = (html: string, name: string) => new RegExp(`\\s${name}="([^"]*)"`).exec(html)?.[1];

  test('元の幅以下の srcset と本文の幅の sizes を付け、src は 1280 にし、画面に近づいてから読み込む', () => {
    const html = optimizeRichImages(`<figure><img src="${RAW}" alt="" width="3696" height="2456"></figure>`);
    expect(attr(html, 'src')).toBe(at(1280));
    expect(attr(html, 'srcset')).toBe([640, 960, 1280, 1600, 2048].map((w) => `${at(w)} ${w}w`).join(', '));
    expect(attr(html, 'sizes')).toBe('(min-width: 1440px) 51vw, (min-width: 993px) 734px, (orientation: landscape) and (min-width: 768px) and (min-height: 500px) 734px, 100vw');
    expect(attr(html, 'loading')).toBe('lazy');
    expect(attr(html, 'decoding')).toBe('async');
    // 画像 API が失敗した時に切り替える元の画像。width・height・alt は残す
    expect(attr(html, 'data-raw-src')).toBe(RAW);
    expect(html).toContain('alt="" width="3696" height="2456"');
  });

  test('元の写真が小さい時は、元の幅を超える幅を出さず、元の幅を最後の候補にする', () => {
    const small = optimizeRichImages(`<img src="${RAW}" width="1172" height="800">`);
    expect(attr(small, 'srcset')).toBe(`${at(640)} 640w, ${at(960)} 960w, ${at(1172)} 1172w`);
    expect(attr(small, 'src')).toBe(at(1172));
    const tiny = optimizeRichImages(`<img src="${RAW}" width="300" height="200">`);
    expect(attr(tiny, 'srcset')).toBe(`${at(300)} 300w`);
  });

  test('PC の縦長の写真は、本文の幅の 6 割を sizes にする', () => {
    const html = optimizeRichImages(markPortraitImages(`<img src="${RAW}" width="1359" height="2048">`));
    // 734 × 0.6 ≒ 440px、1440px 以上は 51% × 0.6
    expect(attr(html, 'sizes')).toBe('(min-width: 1440px) 30.6vw, (min-width: 993px) 440px, (orientation: landscape) and (min-width: 768px) and (min-height: 500px) 440px, 100vw');
  });

  test('microCMS 以外の画像・URL に ? がある写真・GIF と SVG はそのまま', () => {
    for (const html of [
      '<img src="/images/a.jpg" width="800" height="600">',
      `<img src="${RAW}?w=500" width="800" height="600">`,
      '<img src="https://images.microcms-assets.io/a/anime.gif" width="800" height="600">',
      '<img src="https://images.microcms-assets.io/a/logo.svg" width="800" height="600">',
    ]) {
      expect(optimizeRichImages(html)).toBe(html);
    }
  });

  test('loading・decoding の指定がある時は、その指定を残す', () => {
    const html = optimizeRichImages(`<img loading="eager" src="${RAW}" width="2000" height="1000">`);
    expect(html.match(/loading=/g)).toHaveLength(1);
    expect(attr(html, 'loading')).toBe('eager');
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
    const html = `<p><a href="https://open.spotify.com/album/${album}">A</a> <a href="https://open.spotify.com/track/${track}">B</a></p>`;
    expect(toRichTextHtml(html)).toBe(html);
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
      `https://open.spotify.com/user/spotify/playlist/${playlist}`,
    ];
    for (const href of cases) {
      const html = link(href, 'x');
      expect(toRichTextHtml(html)).toBe(html);
    }
  });

  test('javascript: のリンクは、プレーヤーにせず、リンク先も消す', () => {
    const out = toRichTextHtml(link(`javascript:alert('https://open.spotify.com/track/${track}')`, 'x'));
    expect(out).not.toContain('<iframe');
    expect(out).not.toContain('javascript:');
    expect(out).toContain('>x</a>');
  });

  test('リンク先の属性やクエリは、組み立てた iframe にコピーしない', () => {
    const html = `<p><a href="https://open.spotify.com/album/${album}?x=1" onclick="alert(1)" target="_blank">x</a></p>`;
    const out = toRichTextHtml(html);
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

describe('無害化', () => {
  test('スクリプト・イベント属性・javascript: のリンク先は、組み替えの前に外す', () => {
    const out = toRichTextHtml(
      '<h5 onclick="alert(1)">住まい</h5><h3>見出し<script>alert(1)</script></h3>' +
        '<figure><img src="https://images.microcms-assets.io/a/yoko.jpg" onerror="alert(1)" alt="" width="2048" height="1359"></figure>' +
        '<blockquote onmouseover="alert(1)"><p>コメント</p></blockquote><p><a href="javascript:alert(1)">リンク</a></p>',
    );
    expect(out).not.toMatch(/<script|alert|onclick|onerror|onmouseover|javascript:/);
    // 無害化のあとの組み替え（目次のラベル・見出し・写真の縮小・吹き出し）は、そのまま効く
    expect(out).toContain('<p class="rich-label" id="toc-0">住まい</p>');
    expect(out).toContain('<h2>見出し</h2>');
    expect(out).toContain('<img src="https://images.microcms-assets.io/a/yoko.jpg?w=1280');
    expect(out).toContain('<div class="rich-comment-bubble"><p>コメント</p></div>');
  });

  test('本文に書かれた class は外すので、こちらで付ける目印（rich-portrait など）を本文からは付けられない', () => {
    const out = toRichTextHtml('<p class="rich-comment">a</p><img class="rich-portrait" src="/a.jpg" width="800" height="600">');
    expect(out).toBe('<p>a</p><img src="/a.jpg" width="800" height="600" />');
  });

  test('YouTube の埋め込みは残し、認めていないホストの iframe は消す', () => {
    const youtube = '<div style="position: relative; padding-bottom: 56.25%;"><iframe src="https://www.youtube.com/embed/abcdefghijk?rel=0" allowfullscreen></iframe></div>';
    const out = toRichTextHtml(`${youtube}<iframe src="https://evil.example/"></iframe>`);
    expect(out).toContain('<iframe src="https://www.youtube.com/embed/abcdefghijk?rel=0" allowfullscreen></iframe>');
    expect(out).not.toContain('evil.example');
  });

  test('Spotify のリンクは、無害化のあとでもプレーヤーにする', () => {
    const out = toRichTextHtml('<p><a href="https://open.spotify.com/album/7sScYIMy44GyOll7TpWcak" onclick="alert(1)">x</a></p>');
    expect(out).toContain('<div class="rich-spotify"><iframe style="border-radius:12px" src="https://open.spotify.com/embed/album/7sScYIMy44GyOll7TpWcak"');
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
