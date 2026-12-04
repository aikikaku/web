'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useLayoutEffect, useOptimistic, useTransition } from 'react';
import { startNavigation } from '@/lib/navigation';

/** ページ送りの行き先。新しいページが差し込まれたら PaginationScrollRestorer がここへ移す */
let pendingScrollTargetId: string | null = null;
let fadeSafetyTimer = 0;

// ページ送りは、今の一覧をフェードアウト → 一覧の先頭へ移動（見えない間に）→ 新しい一覧をフェードイン、で切り替える。
// 以前は一覧の先頭まで smooth スクロールで上へ戻していた（デザインレビュー qI-qpRylkeb_ で「スクロールアップではなくフェード」に変更）
const FADE_OUT_MS = 250;
const FADE_IN_MS = 450;
// 応答が来ないまま画面が消えたままにならないための保険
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

function setFade(opacity: '0' | '1', ms: number) {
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

function fadeIn() {
  window.clearTimeout(fadeSafetyTimer);
  if (reducedMotion()) {
    clearFade();
    return;
  }
  // 透明な状態を 1 回描いてから濃くする（同じフレームにまとめるとフェードにならない）
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      setFade('1', FADE_IN_MS);
      window.setTimeout(clearFade, FADE_IN_MS + 50);
    }),
  );
}

/**
 * 新しいページが差し込まれた直後・描画の前に、一覧の先頭へ移してからフェードインする。
 * Next.js は router.push(..., { scroll: false }) でも、サーバーの応答が遅いと新しいページを差し込む時に
 * html.scrollTop = 0 にすることがある（Vercel のプレビューで確認）。その後に動かすため、ルートレイアウトの {children} の後ろに置く。
 */
export function PaginationScrollRestorer() {
  const searchParams = useSearchParams();
  useLayoutEffect(() => {
    if (pendingScrollTargetId === null) return;
    const top = scrollTargetTop(pendingScrollTargetId);
    pendingScrollTargetId = null;
    // フェードアウトの途中で届いた時も、新しい一覧は透明から出す
    if (!reducedMotion()) setFade('0', 0);
    window.scrollTo({ top, behavior: 'instant' });
    fadeIn();
  }, [searchParams]);
  return null;
}

interface PaginationProps {
  totalCount: number;
  perPage: number;
  currentPage: number;
  basePath: string;
  searchParams?: Record<string, string>;
  /** ページを切り替えた後に画面の上へ出す要素の id（指定がなければページの先頭） */
  scrollTargetId?: string;
  /** 一覧との間隔。既定は 96px（Figma 4211:10722 SP / 4211:10269 PC） */
  className?: string;
}

export default function Pagination({
  totalCount,
  perPage,
  currentPage: urlPage,
  basePath,
  searchParams = {},
  scrollTargetId,
  className = 'mt-24',
}: PaginationProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  // 押した番号を読み込みを待たずに「今のページ」にする（押したことがすぐ分かるように）
  const [currentPage, setOptimisticPage] = useOptimistic(urlPage);
  const totalPages = Math.ceil(totalCount / perPage);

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
      if (page === currentPage || page < 1 || page > Math.max(1, totalPages)) return;
      e.preventDefault();
      pendingScrollTargetId = scrollTargetId ?? '';
      if (!reducedMotion()) {
        setFade('0', FADE_OUT_MS);
        window.clearTimeout(fadeSafetyTimer);
        fadeSafetyTimer = window.setTimeout(() => {
          pendingScrollTargetId = null;
          fadeIn();
        }, FADE_SAFETY_MS);
      }
      startNavigation();
      startTransition(() => {
        setOptimisticPage(page);
        router.push(buildHref(page), { scroll: false });
      });
    },
    [router, buildHref, currentPage, totalPages, scrollTargetId, setOptimisticPage],
  );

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
      <div className="u-fixed flex items-center gap-2">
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
