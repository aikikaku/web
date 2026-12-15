import { describe, expect, it } from 'vitest';
import postcss from 'postcss';
// eslint-disable-next-line @typescript-eslint/no-require-imports
const layoutUnit = require('../../postcss/layout-unit.cjs');

const run = (css: string) => postcss([layoutUnit()]).process(css, { from: undefined }).css;

describe('postcss/layout-unit（rem をレイアウト用の単位 --u に書き換える）', () => {
  it('幅・余白などの rem を calc(N * var(--u)) にする', () => {
    expect(run('.a { width: 40.375rem; padding: 1rem 2.5rem }')).toBe('.a { width: calc(40.375 * var(--u)); padding: calc(1 * var(--u)) calc(2.5 * var(--u)) }');
  });

  it('負の値・小数点始まり・calc の中の rem も書き換える', () => {
    expect(run('.a { margin-top: -1.75rem; gap: .5rem; height: calc(100vh - 5rem) }')).toBe(
      '.a { margin-top: calc(-1.75 * var(--u)); gap: calc(.5 * var(--u)); height: calc(100vh - calc(5 * var(--u))) }',
    );
  });

  it('文字に関わる指定（font-size / line-height / letter-spacing）は rem のまま', () => {
    const css = '.a { font-size: 1.125rem; line-height: 1.75rem; letter-spacing: 0.00625rem }';
    expect(run(css)).toBe(css);
  });

  it('単位そのものの定義（--u / --fx）は書き換えない', () => {
    const css = 'html { --u: clamp(1rem, 1.1111vw, 1.3333rem); --fx: 0.0625rem }';
    expect(run(css)).toBe(css);
  });

  it('Tailwind のカスタムプロパティに入った rem も書き換える', () => {
    expect(run('.a { --tw-translate-x: 1.5rem }')).toBe('.a { --tw-translate-x: calc(1.5 * var(--u)) }');
  });

  it('rem を含まない値・px・em・メディアクエリの条件は変えない', () => {
    const css = '@media (min-width: 62rem) { .a { width: 10px; margin: 1em; color: red } }';
    expect(run(css)).toBe(css);
  });
});
