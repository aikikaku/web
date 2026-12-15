/**
 * PC のレイアウトに切り替える幅を、折りたたみを開いた画面などの横長の画面では 768px からにする。
 *
 * SP と PC の切り替えは Tailwind の tablet:（幅 993px 以上）。折りたたみのスマホを開いた画面（横長で 890×626 など）は
 * 幅が 993px 未満なので SP のレイアウトになり、写真が画面に収まらなかった。横長で幅 768px 以上・高さ 500px 以上の画面は
 * PC のレイアウト（1440px のデザインを画面幅に合わせて縮小する。globals.css）にする（デザインレビュー 2026-12-15
 * 「PC サイズで見せるブレイクポイントを下げる」）。
 *   スマホの横向き（高さ 500px 未満。Safari の iPhone は幅 712〜838px）は SP のまま。PC にすると本文の文字が 8〜9px になる。
 *     SP のまま、横長の画面用に写真を画面の高さに収める（tailwind.config.ts の sp-landscape:）
 *   縦長の画面（タブレットの縦向きなど）は今までどおり 993px から。
 *
 * クラス名は tablet: / max-tablet: のまま変えずに済むよう、出力される CSS のメディアクエリだけをここで書き換える。
 *   tablet:     (min-width: 993px)             → 幅 993px 以上、または横長で幅 768px 以上・高さ 500px 以上
 *   max-tablet: not all and (min-width: 993px) → その逆（縦長で幅 993px 未満、幅 768px 未満、または幅 993px 未満で高さ 500px 未満）
 * globals.css に手で書いた (min-width: 993px) も同じく書き換わる。
 * JS（matchMedia）と img の sizes は src/lib/breakpoints.ts の同じ条件を使う（breakpoints.test.ts で突き合わせる）。
 */
const PC = '(min-width: 993px), (orientation: landscape) and (min-width: 768px) and (min-height: 500px)';
const SP = '(orientation: portrait) and (max-width: 992.98px), (max-width: 767.98px), (max-width: 992.98px) and (max-height: 499.98px)';
const REWRITE = new Map([
  ['(min-width: 993px)', PC],
  ['not all and (min-width: 993px)', SP],
]);

const plugin = () => ({
  postcssPlugin: 'pc-breakpoint',
  AtRule: {
    media(atRule) {
      const next = REWRITE.get(atRule.params.trim().replace(/\s+/g, ' '));
      if (next) atRule.params = next;
    },
  },
});
plugin.postcss = true;
plugin.PC = PC;
plugin.SP = SP;

module.exports = plugin;
