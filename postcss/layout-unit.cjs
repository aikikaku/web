/**
 * レイアウト用の単位（--u）への書き換え。
 *
 * このサイトは寸法をすべて rem で書いている。1440px より広い画面では「レイアウトだけ広げ、文字とボタンは
 * 1440px の時の大きさのまま」にする（デザインレビュー K8eiAa15hXFS）ため、rem を 2 つの役割に分ける。
 *
 *   - 文字に関わる指定（font-size / line-height / letter-spacing）… rem のまま。ルートの文字サイズに従う
 *   - それ以外の寸法（幅・高さ・余白・間隔・角丸など）          … calc(N * var(--u)) に書き換える
 *
 * --u は globals.css で決める（SP と 1439px までは 1rem、1440px 以上は画面幅に比例、1920px で停止）。
 * ボタンやタグなど大きさを変えない部品は、globals.css の .u-fixed（--u: 1rem）で文字と同じ単位に戻す。
 *
 * クラス名や Tailwind の書き方は変えずに済むよう、出力される CSS の値だけをここで書き換える。
 */
const TEXT_PROPS = new Set(['font-size', 'line-height', 'letter-spacing', 'font']);
// 単位そのものを定義するカスタムプロパティ（書き換えると自分自身を参照してしまう）
const UNIT_PROPS = new Set(['--u', '--fx']);
const REM = /(-?(?:\d+\.?\d*|\.\d+))rem\b/g;

const plugin = () => ({
  postcssPlugin: 'layout-unit',
  Declaration(decl) {
    if (!decl.value.includes('rem')) return;
    const prop = decl.prop.toLowerCase();
    if (TEXT_PROPS.has(prop) || UNIT_PROPS.has(prop)) return;
    decl.value = decl.value.replace(REM, (_, n) => `calc(${n} * var(--u))`);
  },
});
plugin.postcss = true;

module.exports = plugin;
