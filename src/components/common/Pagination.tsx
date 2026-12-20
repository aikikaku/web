'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useLayoutEffect, useOptimistic, useTransition } from 'react';
import { startNavigation } from '@/lib/navigation';

/** ページ送りの行き先。新しいページが差し込まれたら PaginationScrollRestorer がここへ移す */
let pendingScrollTargetId: string | null = null;
let fadeSafetyTimer = 0;
let fadeClearTimer = 0;
/** フェードの状態。out = 薄くして待っている / in = 新しい一覧を出している */
let fadePhase: 'out' | 'in' | null = null;

// ページ送りは、今の一覧をフェードアウト → 一覧の先頭へ移動（見えない間に）→ 新しい一覧をフェードイン、で切り替える。
// 以前は一覧の先頭まで smooth スクロールで上へ戻していた（デザインレビュー qI-qpRylkeb_ で「スクロールアップではなくフェード」に変更）
const FADE_OUT_MS = 250;
const FADE_IN_MS = 450;
// フェードアウトで止める濃さ。完全には消さない: 新しいページが届くまで（応答 + 写真の読み込み待ち）この状態で待つので、
// 0 にすると回線が遅い時にヘッダーだけの画面が続く。届いたら 0 から出し直すので、速い時の見え方は変わらない
const FADE_OUT_OPACITY = '0.2';
// 応答が来ないまま薄いままにならないための保険
const FADE_SAFETY_MS = 10000;

function scrollTargetTop(id: string): number {
  const target = id ? document.getElementById(id) : null;
  return target ? target.getBoundingClientRect().top + window.scrollY - 80 : 0;
}

/** フェードさせる範囲。上に固定しているヘッダー以外（本文とフッター） */
function fadeTargets(): HTMLElement[] {
  return [document.querySelector('main'), document.querySelector('body > footer')].filter((el): el is HTMLElement => el instanceof HTMLElement);
}

function reducedMotion(): boolean {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

function setFade(opacity: string, ms: number) {
  for (const el of fadeTargets()) {
    el.style.transition = ms > 0 ? `opacity ${ms}ms ease` : 'none';
    el.style.opacity = opacity;
  }
}

function clearFade() {
  for (const el of fadeTargets()) {
    el.style.transition = '';
    el.style.opacity = '';
  }
}

function fadeOut() {
  window.clearTimeout(fadeClearTimer);
  window.clearTimeout(fadeSafetyTimer);
  fadePhase = 'out';
  setFade(FADE_OUT_OPACITY, FADE_OUT_MS);
  fadeSafetyTimer = window.setTimeout(() => {
    pendingScrollTargetId = null;
    fadeIn();
  }, FADE_SAFETY_MS);
}

function fadeIn() {
  window.clearTimeout(fadeSafetyTimer);
  window.clearTimeout(fadeClearTimer);
  if (reducedMotion()) {
    fadePhase = null;
    clearFade();
    return;
  }
  fadePhase = 'in';
  // 透明な状態を 1 回描いてから濃くする（同じフレームにまとめるとフェードにならない）
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      // 出し始める前に次の番号が押されていたら、そちらのフェードアウトを優先する
      if (fadePhase !== 'in') return;
      setFade('1', FADE_IN_MS);
      fadeClearTimer = window.setTimeout(() => {
        fadePhase = null;
        clearFade();
      }, FADE_IN_MS + 50);
    }),
  );
}

/**
 * 同じページの中で URL だけが変わる移動（ページ送り・絞り込み）から、ブラウザの「戻る／進む」で戻った時の位置。
 *
 * こういう移動では、ブラウザが覚える位置がずれる。新しい一覧が差し込まれて文書が短くなった後の位置で覚えるため、
 * 戻ると一覧の途中や最下部に出る（実測: 暮らしを知るの 2 ページ目から戻ると、Safari と同じエンジンではフッターまで下がり、
 * Chrome では 1,900px 上に出た）。そのため URL ごとの位置を自前で持ち、戻った後に置き直す。
 * 別のページへ移って戻る時は、ブラウザの復元が正しく動くので対象にしない。
 */
const scrollMemory = new Map<string, number>();
/** いま表示している URL */
let shownKey: string | null = null;
/** 位置を記録してよいか。戻る／進むの後、置き直しが済むまでは止める（ブラウザのずれた復元を記録しないため） */
let recording = true;
/** 置き直しの途中なら、それを打ち切る関数 */
let cancelRestore: (() => void) | null = null;
const urlKey = () => location.pathname + location.search;
const pathOf = (key: string) => key.split('?')[0];

// 置き直しを見張る時間の上限と、位置が落ち着いたとみなす描画回数
const RESTORE_LIMIT_MS = 1500;
const RESTORE_SETTLED_FRAMES = 8;
const USER_INPUT_EVENTS = ['wheel', 'touchstart', 'keydown', 'mousedown'] as const;

/**
 * 戻る／進むの後、覚えておいた位置へ置き直す。
 * 戻った直後は URL だけが切り替わり、一覧の中身は少し遅れて差し替わる（その間は文書の高さが前のページのまま）。
 * 中身が差し替わって文書が十分な高さになるのを待ち、ブラウザ自身の復元（ずれた位置への移動）が収まるまで見張る。
 * 利用者がスクロールなどの操作を始めたら、すぐにやめる。
 */
function restoreScrollWhenReady(key: string, top: number) {
  cancelRestore?.();
  recording = false;
  const startedAt = performance.now();
  let settled = 0;
  let frame = 0;
  const finish = () => {
    cancelAnimationFrame(frame);
    for (const type of USER_INPUT_EVENTS) window.removeEventListener(type, finish, true);
    cancelRestore = null;
    recording = true;
    if (urlKey() === key) scrollMemory.set(key, window.scrollY);
  };
  const tick = () => {
    if (urlKey() !== key || performance.now() - startedAt > RESTORE_LIMIT_MS) return finish();
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (max >= top - 1) {
      if (Math.abs(window.scrollY - top) > 1) {
        settled = 0;
        window.scrollTo({ top, behavior: 'instant' });
      } else if (++settled >= RESTORE_SETTLED_FRAMES) {
        return finish();
      }
    }
    frame = requestAnimationFrame(tick);
  };
  for (const type of USER_INPUT_EVENTS) window.addEventListener(type, finish, { capture: true, passive: true });
  cancelRestore = finish;
  tick();
}

/**
 * 新しいページが差し込まれた直後・描画の前に、スクロール位置を決める。
 * - ページ送り: 一覧の先頭へ移してからフェードインする
 * - 戻る／進む（同じページの中）: 覚えておいた位置へ戻す
 *
 * Next.js は router.push(..., { scroll: false }) でも、サーバーの応答が遅いと新しいページを差し込む時に
 * html.scrollTop = 0 にすることがある（Vercel のプレビューで確認）。その後に動かすため、ルートレイアウトの {children} の後ろに置く。
 */
export function PaginationScrollRestorer() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    const onScroll = () => {
      if (recording && shownKey !== null) scrollMemory.set(shownKey, window.scrollY);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useLayoutEffect(() => {
    const key = urlKey();
    const from = shownKey;
    shownKey = key;
    if (pendingScrollTargetId !== null) {
      cancelRestore?.();
      const top = scrollTargetTop(pendingScrollTargetId);
      pendingScrollTargetId = null;
      // フェードアウトの途中で届いた時も、新しい一覧は透明から出す
      if (!reducedMotion()) setFade('0', 0);
      window.scrollTo({ top, behavior: 'instant' });
      fadeIn();
      return;
    }
    // 戻る／進むによる切り替えか。React は popstate の処理の中でこの切り替えを同期で行うので、処理中のイベントで見分ける
    const viaHistory = window.event?.type === 'popstate';
    const saved = scrollMemory.get(key);
    if (viaHistory && from !== null && from !== key && pathOf(from) === pathOf(key) && saved !== undefined) {
      restoreScrollWhenReady(key, saved);
    } else if (from !== key) {
      cancelRestore?.();
    }
  }, [pathname, searchParams]);
  return null;
}

interface PaginationProps {
  totalCount: number;
  perPage: number;
  /** 指定があるときは totalCount / perPage ではなくこの値を総ページ数にする（1ページ目だけ件数が違う一覧向け） */
  totalPages?: number;
  currentPage: number;
  basePath: string;
  searchParams?: Record<string, string>;
  /** ページを切り替えた後に画面の上へ出す要素の id（指定がなければページの先頭） */
  scrollTargetId?: string;
  /** 一覧との間隔。既定は SP 32px / PC 96px（Figma 4470:14861・4470:15127 SP / 4470:14463・4470:15388 PC） */
  className?: string;
}

export default function Pagination({
  totalCount,
  perPage,
  totalPages: totalPagesOverride,
  currentPage: urlPage,
  basePath,
  searchParams = {},
  scrollTargetId,
  className = 'mt-8 tablet:mt-24',
}: PaginationProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  // 押した番号を読み込みを待たずに「今のページ」にする（押したことがすぐ分かるように）
  const [currentPage, setOptimisticPage] = useOptimistic(urlPage);
  const totalPages = totalPagesOverride ?? Math.ceil(totalCount / perPage);

  const buildHref = useCallback(
    (page: number) => {
      const params = new URLSearchParams(searchParams);
      if (page > 1) params.set('page', page.toString());
      else params.delete('page');
      const qs = params.toString();
      return qs ? `${basePath}?${qs}` : basePath;
    },
    [searchParams, basePath],
  );

  const handleNavigate = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>, page: number) => {
      // 新しいタブ・新しいウィンドウで開く操作（Cmd / Ctrl / Shift + クリック等）は、ブラウザに任せる
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (page === currentPage || page < 1 || page > Math.max(1, totalPages)) return;
      e.preventDefault();
      pendingScrollTargetId = scrollTargetId ?? '';
      if (!reducedMotion()) fadeOut();
      startNavigation();
      startTransition(() => {
        setOptimisticPage(page);
        router.push(buildHref(page), { scroll: false });
      });
    },
    [router, buildHref, currentPage, totalPages, scrollTargetId, setOptimisticPage],
  );

  // 移動が URL を変えずに終わった時（届く前に元の番号を押し直した時など）は PaginationScrollRestorer が動かない。
  // 薄いまま残さないよう、移動が終わった時点でまだ待ちの状態なら元に戻す
  useEffect(() => {
    if (isPending || fadePhase !== 'out') return;
    pendingScrollTargetId = null;
    fadeIn();
  }, [isPending]);

  // 1 件以下なら totalPages = 0 になりうるので、常に少なくとも 1 ページ分の nav を出す
  const effectiveTotalPages = Math.max(1, totalPages);

  // Build page numbers with ellipsis
  const getPageNumbers = (): (number | '...')[] => {
    if (effectiveTotalPages <= 7) {
      return Array.from({ length: effectiveTotalPages }, (_, i) => i + 1);
    }

    const pages: (number | '...')[] = [];
    pages.push(1);
    if (currentPage > 3) pages.push('...');
    const start = Math.max(2, currentPage - 1);
    const end = Math.min(effectiveTotalPages - 1, currentPage + 1);
    for (let i = start; i <= end; i++) pages.push(i);
    if (currentPage < effectiveTotalPages - 2) pages.push('...');
    if (effectiveTotalPages > 1) pages.push(effectiveTotalPages);
    return pages;
  };

  const pageNumbers = getPageNumbers();

  // 0件（絞り込みで該当なし）のときは、押せないページ送りだけが残って紛らわしいので出さない
  if (totalCount === 0) return null;

  const hasPrev = currentPage > 1;
  const hasNext = currentPage < effectiveTotalPages;
  // 前へ / 次へ: 塗りの丸をやめ、カルーセルの矢印と同じルールにそろえる（アウトラインの丸 + 矢印。デザインレビュー aVS88AMLv6P2）。
  // 押せない時とホバー時は同じグレー（ダークグリーン 20%。NavigationSlideshow の矢印と同じ）
  const arrowClass = (enabled: boolean) =>
    `size-8 flex items-center justify-center rounded-full border transition-colors ${
      enabled
        ? 'border-dark-green text-dark-green hover:border-dark-green/20 hover:text-dark-green/20'
        : 'border-dark-green/20 text-dark-green/20 pointer-events-none'
    }`;

  return (
    <nav aria-label="ページネーション" aria-busy={isPending || undefined} className={`flex justify-center ${className}`}>
      {/* 番号と矢印は、1440px 以上でレイアウトが広がっても大きさを変えない */}
      {/* 389px 以下は間隔を 4px に詰める: 矢印と番号が 9 個並ぶと 8px 間隔では 352px 必要で、
          375px では左右の余白にはみ出し、320px では画面の外に出て横スクロールが出る */}
      <div className="u-fixed flex items-center gap-1 min-[390px]:gap-2">
        <Link
          href={hasPrev ? buildHref(currentPage - 1) : '#'}
          onClick={(e) => handleNavigate(e, currentPage - 1)}
          className={arrowClass(hasPrev)}
          aria-label="前のページ"
          aria-disabled={!hasPrev}
          tabIndex={hasPrev ? undefined : -1}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M19 12H5M12 19l-7-7 7-7" />
          </svg>
        </Link>

        {pageNumbers.map((page, index) =>
          page === '...' ? (
            <span
              key={`ellipsis-${index}`}
              className="w-8 h-8 flex items-center justify-center font-gothic font-medium text-[0.875rem] text-dark-green"
            >
              ...
            </span>
          ) : (
            <Link
              key={page}
              href={buildHref(page)}
              onClick={(e) => handleNavigate(e, page)}
              aria-current={page === currentPage ? 'page' : undefined}
              // Figma 4211:10338 / 4211:11254 準拠: 現在ページは太字、それ以外は半透明テキストのみ
              className={`w-8 h-8 inline-flex items-center justify-center text-[0.875rem] rounded-[0.25rem] transition-colors ${
                page === currentPage
                  ? 'font-gothic font-bold text-dark-green pointer-events-none'
                  : 'font-gothic font-medium text-dark-green/40 hover:text-dark-green'
              }`}
            >
              {page}
            </Link>
          ),
        )}

        <Link
          href={hasNext ? buildHref(currentPage + 1) : '#'}
          onClick={(e) => handleNavigate(e, currentPage + 1)}
          className={arrowClass(hasNext)}
          aria-label="次のページ"
          aria-disabled={!hasNext}
          tabIndex={hasNext ? undefined : -1}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12h14M12 5l7 7-7 7" />
          </svg>
        </Link>
      </div>
    </nav>
  );
}
