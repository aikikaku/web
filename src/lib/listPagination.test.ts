import { describe, expect, it } from 'vitest';
import {
  GRID_PER_PAGE,
  excludeLeadItem,
  listPageWindow,
  listTotalPages,
  parseListPage,
  splitLeadItemPage,
} from './listPagination';

const ids = (count: number) => Array.from({ length: count }, (_, i) => `item-${i + 1}`);
const items = (count: number) => ids(count).map((id) => ({ id }));

function collectPages<T>(
  all: T[],
  leadItem: boolean,
  takePage: (windowItems: T[], page: number) => T[],
): { pages: T[][]; totalPages: number } {
  const totalPages = listTotalPages(all.length, GRID_PER_PAGE, leadItem);
  const pages: T[][] = [];
  for (let page = 1; page <= Math.max(totalPages, 1); page++) {
    const { offset, limit } = listPageWindow(page, GRID_PER_PAGE, leadItem);
    pages.push(takePage(all.slice(offset, offset + limit), page));
  }
  return { pages, totalPages };
}

function flatten<T>(pages: T[][]): T[] {
  return pages.flat();
}

describe('parseListPage', () => {
  it('未指定・不正な値は 1 ページ目', () => {
    expect(parseListPage(undefined)).toBe(1);
    expect(parseListPage('')).toBe(1);
    expect(parseListPage('0')).toBe(1);
    expect(parseListPage('-2')).toBe(1);
    expect(parseListPage('abc')).toBe(1);
  });

  it('正の整数はそのページ', () => {
    expect(parseListPage('1')).toBe(1);
    expect(parseListPage('2')).toBe(2);
  });
});

describe('listPageWindow（大きいカードなし）', () => {
  it('9 件ずつ、ページ境界で重複も抜けもない', () => {
    expect(listPageWindow(1, GRID_PER_PAGE, false)).toEqual({ offset: 0, limit: 9 });
    expect(listPageWindow(2, GRID_PER_PAGE, false)).toEqual({ offset: 9, limit: 9 });
    expect(listPageWindow(3, GRID_PER_PAGE, false)).toEqual({ offset: 18, limit: 9 });
  });
});

describe('listPageWindow（1 ページ目に大きいカード）', () => {
  it('1 ページ目は 10 件、2 ページ目以降は 9 件ずつで直前の直後から取る', () => {
    expect(listPageWindow(1, GRID_PER_PAGE, true)).toEqual({ offset: 0, limit: 10 });
    expect(listPageWindow(2, GRID_PER_PAGE, true)).toEqual({ offset: 10, limit: 9 });
    expect(listPageWindow(3, GRID_PER_PAGE, true)).toEqual({ offset: 19, limit: 9 });
  });
});

describe('listTotalPages', () => {
  it('大きいカードなしは 9 件ごとに 1 ページ', () => {
    expect(listTotalPages(0, GRID_PER_PAGE, false)).toBe(0);
    expect(listTotalPages(1, GRID_PER_PAGE, false)).toBe(1);
    expect(listTotalPages(9, GRID_PER_PAGE, false)).toBe(1);
    expect(listTotalPages(10, GRID_PER_PAGE, false)).toBe(2);
    expect(listTotalPages(11, GRID_PER_PAGE, false)).toBe(2);
  });

  it('大きいカードありは 10 件まで 1 ページ、11 件から 2 ページ', () => {
    expect(listTotalPages(0, GRID_PER_PAGE, true)).toBe(0);
    expect(listTotalPages(1, GRID_PER_PAGE, true)).toBe(1);
    expect(listTotalPages(9, GRID_PER_PAGE, true)).toBe(1);
    expect(listTotalPages(10, GRID_PER_PAGE, true)).toBe(1);
    expect(listTotalPages(11, GRID_PER_PAGE, true)).toBe(2);
    expect(listTotalPages(19, GRID_PER_PAGE, true)).toBe(2);
    expect(listTotalPages(20, GRID_PER_PAGE, true)).toBe(3);
  });
});

describe('splitLeadItemPage（暮らしを知る）', () => {
  it('1 ページ目は先頭をフィーチャード、残りをグリッドにする', () => {
    const page1 = ids(10);
    expect(splitLeadItemPage(page1, 1)).toEqual({ lead: 'item-1', grid: page1.slice(1) });
  });

  it('2 ページ目以降はフィーチャードなしで全件グリッド', () => {
    const page2 = ids(9);
    expect(splitLeadItemPage(page2, 2)).toEqual({ lead: undefined, grid: page2 });
  });
});

describe('excludeLeadItem（物件を探す・絞り込みなし）', () => {
  it('PICK UP と同じ ID を除き、最大 9 件にする', () => {
    const page1 = items(10);
    expect(excludeLeadItem(page1, 'item-1')).toEqual(page1.slice(1));
  });

  it('PICK UP が無いときは先頭 9 件', () => {
    expect(excludeLeadItem(items(10), undefined)).toEqual(items(9));
  });
});

describe('暮らしを知るのページ送り（絞り込みあり・なし共通）', () => {
  const takeStories = (windowItems: string[], page: number) => {
    const { lead, grid } = splitLeadItemPage(windowItems, page);
    return lead ? [lead, ...grid] : grid;
  };

  it.each([0, 1, 9, 10, 11, 19, 20])('総件数 %i 件で重複・抜け・空ページが起きない', (count) => {
    const all = ids(count);
    const { pages, totalPages } = collectPages(all, true, takeStories);
    const shown = flatten(pages);

    expect(shown).toEqual(all);
    expect(new Set(shown).size).toBe(all.length);
    if (count === 0) {
      expect(totalPages).toBe(0);
      expect(pages).toEqual([[]]);
      return;
    }
    expect(totalPages).toBeGreaterThan(0);
    expect(pages.every((page) => page.length > 0)).toBe(true);
    expect(pages).toHaveLength(totalPages);
  });

  it('1 ページ目はフィーチャード 1 件 + グリッド最大 9 件', () => {
    for (const count of [1, 9, 10, 11]) {
      const all = ids(count);
      const { offset, limit } = listPageWindow(1, GRID_PER_PAGE, true);
      const { lead, grid } = splitLeadItemPage(all.slice(offset, offset + limit), 1);
      expect(lead).toBe(count > 0 ? 'item-1' : undefined);
      expect(grid).toHaveLength(Math.max(0, Math.min(GRID_PER_PAGE, count - 1)));
    }
  });

  it('10 件なら 1 ページで完結し、11 件なら 2 ページ目に残り 1 件', () => {
    const ten = collectPages(ids(10), true, takeStories);
    expect(ten.totalPages).toBe(1);
    expect(ten.pages[0]).toHaveLength(10);

    const eleven = collectPages(ids(11), true, takeStories);
    expect(eleven.totalPages).toBe(2);
    expect(eleven.pages[0]).toEqual(ids(10));
    expect(eleven.pages[1]).toEqual(['item-11']);
  });
});

describe('物件を探すのページ送り', () => {
  const takeUnfiltered = (featuredId: string | undefined) => (windowItems: { id: string }[], page: number) => {
    if (!featuredId) return windowItems.slice(0, GRID_PER_PAGE);
    // PICK UP は一覧とは別に出す。グリッドからは除く
    void page;
    return excludeLeadItem(windowItems, featuredId);
  };

  it.each([0, 1, 9, 10, 11, 19, 20])('絞り込みなし・総件数 %i 件で重複・抜け・空ページが起きない', (count) => {
    const all = items(count);
    const featuredId = all[0]?.id;
    const leadItem = Boolean(featuredId);
    const { pages, totalPages } = collectPages(all, leadItem, takeUnfiltered(featuredId));
    const gridShown = flatten(pages);
    const expectedGrid = featuredId ? all.slice(1) : all;

    expect(gridShown).toEqual(expectedGrid);
    expect(gridShown.some((item) => item.id === featuredId)).toBe(false);
    if (count === 0) {
      expect(totalPages).toBe(0);
      return;
    }
    expect(pages.every((page) => page.length > 0 || count === 1)).toBe(true);
    if (count > 1) {
      expect(pages.every((page) => page.length > 0)).toBe(true);
    }
    expect(pages).toHaveLength(Math.max(totalPages, 1));
  });

  it('絞り込みなしで 10 件なら PICK UP 1 + グリッド 9 で 1 ページ、11 件なら 2 ページ目に残り 1 件', () => {
    const ten = collectPages(items(10), true, takeUnfiltered('item-1'));
    expect(ten.totalPages).toBe(1);
    expect(ten.pages[0]).toEqual(items(10).slice(1));
    expect(ten.pages[0]).toHaveLength(9);

    const eleven = collectPages(items(11), true, takeUnfiltered('item-1'));
    expect(eleven.totalPages).toBe(2);
    expect(eleven.pages[0]).toHaveLength(9);
    expect(eleven.pages[1]).toEqual([{ id: 'item-11' }]);
  });

  it('PICK UP が無い 0 件でも壊れない', () => {
    const { offset, limit } = listPageWindow(1, GRID_PER_PAGE, false);
    const grid = excludeLeadItem(items(0).slice(offset, offset + limit), undefined);
    expect(grid).toEqual([]);
    expect(listTotalPages(0, GRID_PER_PAGE, false)).toBe(0);
  });

  it.each([0, 1, 9, 10, 11])('絞り込みありは 9 件ずつで、PICK UP をグリッドから除かない（総件数 %i）', (count) => {
    const all = items(count);
    const featuredId = all[0]?.id;
    const { pages, totalPages } = collectPages(all, false, (windowItems) => windowItems);
    const shown = flatten(pages);

    expect(shown).toEqual(all);
    if (featuredId) expect(shown).toContainEqual({ id: featuredId });
    expect(totalPages).toBe(listTotalPages(count, GRID_PER_PAGE, false));
    if (count === 0) {
      expect(totalPages).toBe(0);
      return;
    }
    expect(pages.every((page) => page.length > 0)).toBe(true);
    if (count === 10) {
      expect(totalPages).toBe(2);
      expect(pages[0]).toHaveLength(9);
      expect(pages[1]).toEqual([{ id: 'item-10' }]);
    }
  });
});
