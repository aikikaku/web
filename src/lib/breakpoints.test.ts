import { describe, expect, it } from 'vitest';
import postcss from 'postcss';
import { imageSizes, PC_MEDIA, SP_MEDIA } from './breakpoints';
// eslint-disable-next-line @typescript-eslint/no-require-imports
const pcBreakpoint = require('../../postcss/pc-breakpoint.cjs');

const run = (css: string) => postcss([pcBreakpoint()]).process(css, { from: undefined }).css;

describe('postcss/pc-breakpoint（横長で高さ 500px 以上の画面は 768px から PC のレイアウト）', () => {
  it('tablet: の (min-width: 993px) に、横長で幅 768px 以上・高さ 500px 以上を足す', () => {
    expect(run('@media (min-width: 993px) { .tablet\\:flex { display: flex } }')).toBe(
      '@media (min-width: 993px), (orientation: landscape) and (min-width: 768px) and (min-height: 500px) { .tablet\\:flex { display: flex } }',
    );
  });

  it('max-tablet: はその逆（縦長で 993px 未満、768px 未満、または 993px 未満で高さ 500px 未満）', () => {
    expect(run('@media not all and (min-width: 993px) { .a { display: none } }')).toBe(
      '@media (orientation: portrait) and (max-width: 992.98px), (max-width: 767.98px), (max-width: 992.98px) and (max-height: 499.98px) { .a { display: none } }',
    );
  });

  it('入れ子のメディアクエリ（motion-safe:tablet: など）も書き換える', () => {
    expect(run('@media (prefers-reduced-motion: no-preference) { @media (min-width: 993px) { .a { display: flex } } }')).toBe(
      '@media (prefers-reduced-motion: no-preference) { @media (min-width: 993px), (orientation: landscape) and (min-width: 768px) and (min-height: 500px) { .a { display: flex } } }',
    );
  });

  it('ほかのメディアクエリ（1440px・範囲指定・横長だけ）は変えない', () => {
    const css = '@media (min-width: 1440px) { .a { x: 1 } } @media (min-width: 993px) and (max-width: 1439.98px) { .b { x: 1 } } @media (orientation: landscape) { .c { x: 1 } }';
    expect(run(css)).toBe(css);
  });

  it('JS と sizes で使う条件（breakpoints.ts）と同じ', () => {
    expect(pcBreakpoint.PC).toBe(PC_MEDIA);
    expect(pcBreakpoint.SP).toBe(SP_MEDIA);
  });
});

describe('imageSizes（next/image の sizes）', () => {
  it('1440px 以上・PC（993px 以上と横長の 768px 以上）・SP の順に並べる', () => {
    expect(imageSizes({ wide: '46.88vw', pc: '675px', sp: '100vw' })).toBe(
      '(min-width: 1440px) 46.88vw, (min-width: 993px) 675px, (orientation: landscape) and (min-width: 768px) and (min-height: 500px) 675px, 100vw',
    );
  });

  it('wide を省くと 1440px 以上も pc の大きさ', () => {
    expect(imageSizes({ pc: '0px', sp: '100vw' })).toBe('(min-width: 993px) 0px, (orientation: landscape) and (min-width: 768px) and (min-height: 500px) 0px, 100vw');
  });
});
