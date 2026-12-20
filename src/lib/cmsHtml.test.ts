import { describe, expect, test } from 'vitest';
import { sanitizeCmsHtml } from './cmsHtml';

describe('リッチエディタが出す HTML は残す', () => {
  test('見出し・本文・区切り・吹き出し・写真・キャプションは、中身も属性もそのまま', () => {
    const html =
      '<h5 id="h5e7c57bc93">この土地との出会い</h5><h3 id="hacfda30079">長泉の暮らしやすさ</h3>' +
      '<p>本文<strong>太字</strong><em>斜体</em><u>下線</u><s>取り消し</s></p><p></p><hr />' +
      '<blockquote><p>担当者のコメント</p></blockquote>' +
      '<figure><img src="https://images.microcms-assets.io/assets/a/b/photo.jpg" alt="" width="4032" height="3024" /><figcaption>写真の説明</figcaption></figure>' +
      '<ul><li>箇条書き</li></ul><ol start="3"><li>番号付き</li></ol>' +
      '<table><thead><tr><th colspan="2" scope="col">表</th></tr></thead><tbody><tr><td rowspan="2">a</td><td>b</td></tr></tbody></table>';
    expect(sanitizeCmsHtml(html)).toBe(html);
  });

  test('リンクは、サイト内・外部・メール・電話のどれも残す', () => {
    const html =
      '<p><a href="https://www.instagram.com/example/">外部</a><a href="/properties">サイト内</a>' +
      '<a href="mailto:info@example.com">メール</a><a href="tel:0550000000">電話</a></p>';
    expect(sanitizeCmsHtml(html)).toBe(html);
  });

  test('YouTube の埋め込み（16:9 に保つ枠と iframe）は残す', () => {
    const out = sanitizeCmsHtml(
      '<div style="left: 0; width: 100%; height: 0; position: relative; padding-bottom: 56.25%;">' +
        '<iframe src="https://www.youtube.com/embed/abcdefghijk?rel=0" style="top: 0; left: 0; width: 100%; height: 100%; position: absolute; border: 0;" allowfullscreen scrolling="no" allow="accelerometer *; encrypted-media *;" referrerpolicy="strict-origin"></iframe></div>',
    );
    expect(out).toBe(
      '<div style="left:0;width:100%;height:0;position:relative;padding-bottom:56.25%">' +
        '<iframe src="https://www.youtube.com/embed/abcdefghijk?rel=0" style="top:0;left:0;width:100%;height:100%;position:absolute;border:0" allowfullscreen scrolling="no" allow="accelerometer *; encrypted-media *;" referrerpolicy="strict-origin"></iframe></div>',
    );
  });

  test('文字揃え・文字色・コードの言語名は残す', () => {
    const html =
      '<p style="text-align:center">中央</p><h3 style="text-align:right">右</h3>' +
      '<p><span style="color:#ff0000">赤</span><span style="background-color:rgb(255, 255, 0)">マーカー</span></p>' +
      '<pre><code class="language-js">const a = 1;</code></pre>';
    expect(sanitizeCmsHtml(html)).toBe(html);
  });
});

describe('画面で動くもの・表示を乗っ取れるものは外す', () => {
  test('script・style は中身ごと消し、フォームや svg などはタグを外す', () => {
    expect(sanitizeCmsHtml('<p>前<script>alert(1)</script>後</p><style>p{display:none}</style>')).toBe('<p>前後</p>');
    const out = sanitizeCmsHtml(
      '<form action="https://evil.example"><input name="password"><button>送信</button></form><svg><script>alert(1)</script></svg><object data="x"></object><embed src="x">',
    );
    expect(out).toBe('送信');
  });

  test('on〜 のイベント属性は消す', () => {
    expect(sanitizeCmsHtml('<p onclick="alert(1)" onmouseover="alert(2)">本文</p>')).toBe('<p>本文</p>');
    expect(sanitizeCmsHtml('<img src="https://images.microcms-assets.io/a/x.jpg" onerror="alert(1)" alt="" />')).toBe(
      '<img src="https://images.microcms-assets.io/a/x.jpg" alt="" />',
    );
  });

  test('javascript: のリンク先は消す（大文字や文字参照で書いても）', () => {
    const out = sanitizeCmsHtml(
      '<a href="javascript:alert(1)">a</a><a href="JaVaScRiPt:alert(1)">b</a><a href="&#106;avascript:alert(1)">c</a><a href="data:text/html,x">d</a>',
    );
    expect(out).toBe('<a>a</a><a>b</a><a>c</a><a>d</a>');
  });

  test('別のタブで開くリンクには rel="noopener noreferrer" を付け、target は _blank だけにする', () => {
    expect(sanitizeCmsHtml('<a href="https://example.com" target="_blank">a</a><a href="https://example.com" target="_top">b</a>')).toBe(
      '<a href="https://example.com" target="_blank" rel="noopener noreferrer">a</a><a href="https://example.com" target="_blank" rel="noopener noreferrer">b</a>',
    );
  });

  test('写真は https とサイト内だけ。data: や // で始まる URL・src の無い写真は、タグごと消す', () => {
    const out = sanitizeCmsHtml(
      '<img src="data:image/svg+xml,<svg onload=alert(1)>"><img src="//evil.example/a.jpg"><img src="http://evil.example/a.jpg"><img><img src="/images/a.jpg">',
    );
    expect(out).toBe('<img src="/images/a.jpg" />');
  });

  test('埋め込みは認めたホストの https だけ。それ以外の iframe はタグごと消す', () => {
    const out = sanitizeCmsHtml(
      '<iframe src="https://evil.example/x"></iframe><iframe src="https://www.youtube.com.evil.example/embed/x"></iframe>' +
        '<iframe srcdoc="<script>alert(1)</script>"></iframe><iframe src="//www.youtube.com/embed/x"></iframe><iframe src="http://www.youtube.com/embed/x"></iframe>' +
        '<iframe src="javascript:alert(1)"></iframe><p>本文</p>',
    );
    expect(out).toBe('<p>本文</p>');
  });

  test('class・data-* と、ページ側の id に重なる id は消す', () => {
    expect(sanitizeCmsHtml('<p class="fixed inset-0 z-50" id="toc-0" data-x="1">本文</p>')).toBe('<p>本文</p>');
    expect(sanitizeCmsHtml('<h3 id="toc-1" class="rich-label">見出し</h3>')).toBe('<h3>見出し</h3>');
    expect(sanitizeCmsHtml('<code class="language-js fixed">x</code>')).toBe('<code class="language-js">x</code>');
  });

  test('style は認めた指定だけ残す（画面全体を覆う指定や url() は消える）', () => {
    expect(
      sanitizeCmsHtml('<div style="position:fixed;top:0;left:0;width:100%;height:100%;z-index:9999;background:url(https://evil.example/a.png)">x</div>'),
    ).toBe('<div style="left:0;width:100%;height:100%">x</div>');
    expect(sanitizeCmsHtml('<p style="text-align:center;position:fixed;font-size:99px">x</p>')).toBe('<p style="text-align:center">x</p>');
    expect(sanitizeCmsHtml('<span style="color:expression(alert(1))">x</span><a href="/a" style="position:fixed">y</a>')).toBe(
      '<span>x</span><a href="/a">y</a>',
    );
  });
});
