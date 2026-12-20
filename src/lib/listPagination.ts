/** 一覧の 3 列グリッド。PC は 3 列 × 3 行 */
export const GRID_PER_PAGE = 9;

export interface ListPageWindow {
  offset: number;
  limit: number;
}

/** クエリの page を 1 以上の整数にする。不正な値は 1 ページ目 */
export function parseListPage(value?: string): number {
  const page = Number(value);
  if (!Number.isFinite(page) || page < 1) return 1;
  return Math.floor(page);
}

/**
 * 一覧の取得範囲。
 * leadItem が true のときは、1 ページ目だけ大きいカード 1 件 + グリッド perPage 件を取る。
 * 2 ページ目以降はグリッド perPage 件ずつで、1 ページ目で出した分の直後から続ける。
 */
export function listPageWindow(page: number, perPage: number = GRID_PER_PAGE, leadItem = false): ListPageWindow {
  const currentPage = parseListPage(String(page));
  if (!leadItem) {
    return { offset: (currentPage - 1) * perPage, limit: perPage };
  }
  if (currentPage === 1) {
    return { offset: 0, limit: perPage + 1 };
  }
  return { offset: perPage + 1 + (currentPage - 2) * perPage, limit: perPage };
}

/**
 * 総ページ数。leadItem の 1 ページ目は perPage + 1 件（大きいカード + グリッド）まで収まる。
 * 0 件は 0。Pagination 側は totalCount === 0 のときページ送りを出さない。
 */
export function listTotalPages(totalCount: number, perPage: number = GRID_PER_PAGE, leadItem = false): number {
  if (totalCount <= 0) return 0;
  if (!leadItem) return Math.ceil(totalCount / perPage);
  const firstPageSize = perPage + 1;
  if (totalCount <= firstPageSize) return 1;
  return 1 + Math.ceil((totalCount - firstPageSize) / perPage);
}

/** 1 ページ目だけ先頭を大きいカードにし、残りをグリッドにする */
export function splitLeadItemPage<T>(contents: T[], page: number): { lead: T | undefined; grid: T[] } {
  if (parseListPage(String(page)) === 1 && contents[0]) {
    return { lead: contents[0], grid: contents.slice(1) };
  }
  return { lead: undefined, grid: contents };
}

/** 大きいカードと同じ ID をグリッドから除き、perPage 件までに揃える */
export function excludeLeadItem<T extends { id: string }>(contents: T[], leadId: string | undefined, perPage: number = GRID_PER_PAGE): T[] {
  const grid = leadId ? contents.filter((item) => item.id !== leadId) : contents;
  return grid.slice(0, perPage);
}
