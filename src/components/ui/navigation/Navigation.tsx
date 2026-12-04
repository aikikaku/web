'use client';

import Link from 'next/link';
import Image from 'next/image';
import Arrow from '@/components/ui/interactive/Arrow';
import { useState, useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { usePresence, presenceClass } from '@/lib/usePresence';
import { NAKABITO_URL } from '@/lib/site';
import { useBodyScrollLock, useCloseOnDesktopWidth } from '@/lib/useBodyScrollLock';

const navLinks = [
  { href: '/properties', label: '物件を探す' },
  { href: '/stories', label: '暮らしを知る' },
];

const dropdownLinks = [
  { href: '/about', label: 'アイ企画について' },
  { href: '/message', label: 'ご挨拶' },
  { href: '/staff-interview', label: 'スタッフインタビュー' },
];

const dropdownCards = [
  {
    href: '/for-customer',
    label: '不動産をお探しの方へ',
    sub: '買いたい・借りたい',
    image: '/images/about/service-customer.jpg',
  },
  {
    href: '/for-owner',
    label: '不動産をお持ちの方へ',
    sub: '売りたい・貸したい',
    image: '/images/about/service-owner.jpg',
  },
];

const navLinksAfter = [
  { href: '/voice', label: 'お客様の声' },
  { href: '/contact', label: 'お問い合わせ' },
];

// Mobile用: 全navItems
const allNavItems = [
  { href: '/properties', label: '物件を探す' },
  { href: '/stories', label: '暮らしを知る' },
  {
    label: 'アイ企画を知る',
    children: dropdownLinks,
    cards: dropdownCards,
  },
  { href: '/voice', label: 'お客様の声' },
  { href: '/contact', label: 'お問い合わせ' },
  { href: NAKABITO_URL, label: '仲人', external: true, showExternalIcon: true },
];

export default function Navigation() {
  const pathname = usePathname();
  // SP メニューは「開いた時のページ」で持つ。ページが変わると（メニューを開いたままロゴを押した時、
  // ブラウザの戻る／進むで移った時も）閉じた状態になる。以前は開閉だけを持っていたため、
  // メニューの中のリンク以外でページを移ると、メニューが新しいページを覆ったまま残った
  const [mobileOpenAt, setMobileOpenAt] = useState<string | null>(null);
  const mobileOpen = mobileOpenAt === pathname;
  const setMobileOpen = (open: boolean) => setMobileOpenAt(open ? pathname : null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  // 開閉のフェード（出る時も消える時もふわっと）
  const mega = usePresence(dropdownOpen, 300);
  const mobileMenu = usePresence(mobileOpen, 400);

  // 表示中のページが属するナビ項目（詳細ページ含む）。「アイ企画を知る」配下は 'about'
  const inSection = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const currentKey =
    [...navLinks, ...navLinksAfter].find((l) => l.href.startsWith('/') && inSection(l.href))?.href ??
    ([...dropdownLinks, ...dropdownCards].some((l) => inSection(l.href)) ? 'about' : null);

  const navItemClass = (key: string) => {
    const isCurrent = key === currentKey;
    const dimmed = dropdownOpen ? key !== 'about' : currentKey !== null && !isCurrent;
    return [
      'font-gothic font-medium text-base leading-none text-dark-green transition-opacity',
      dimmed ? 'opacity-40' : '',
      // メガメニューを開いている間はホバーで濃淡を変えない。
      // 表示中のページの項目は、ほかの項目をホバーしても透過させない（濃いまま）
      dropdownOpen || isCurrent ? '' : 'group-has-[>*:hover]/nav:opacity-40 hover:!opacity-100',
    ].join(' ');
  };
  const headerRef = useRef<HTMLElement>(null);
  // ホバーインテント: トリガー/パネルから離れたら遅延して閉じる（トリガー↔パネル間の
  // 隙間を跨ぐ猶予）。トリガー配下の不可視ブリッジと併用してチラつきを防ぐ。
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearCloseTimer = () => {
    if (closeTimer.current) {
      clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  };
  const openDropdown = () => {
    clearCloseTimer();
    setDropdownOpen(true);
  };
  // トリガー/パネルから離れたら閉じる（他ナビ項目へ移っても閉じる）。250ms の猶予で隙間を跨ぐ。
  const scheduleCloseDropdown = () => {
    clearCloseTimer();
    closeTimer.current = setTimeout(() => setDropdownOpen(false), 250);
  };
  // クリックはトグル: 開いていれば閉じ、閉じていれば開く。
  const toggleDropdown = () => {
    clearCloseTimer();
    setDropdownOpen((prev) => !prev);
  };
  const closeDropdown = () => {
    clearCloseTimer();
    setDropdownOpen(false);
  };

  // SP メニューを開いている間は、後ろのページをスクロールさせない
  useBodyScrollLock(mobileOpen);
  // 画面を PC 幅に広げたら SP メニューは閉じる（スクロールを止めたままにしない）
  useCloseOnDesktopWidth(mobileOpen, () => setMobileOpenAt(null));

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key !== 'Escape') return;
      setDropdownOpen(false);
      setMobileOpenAt(null);
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
      if (closeTimer.current) clearTimeout(closeTimer.current);
    };
  }, []);

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-50 bg-cream"
    >
      {/* ナビゲーションバー */}
      {/* 上下の余白 30px は文字と同じ単位（--fx）で持ち、1440px 以上でもヘッダーの高さ（98px）を変えない */}
      <nav className="px-[2.8125rem] py-[calc(30*var(--fx))] max-w-[90rem] mx-auto max-tablet:px-4 max-tablet:py-4">
        <div className="flex items-center justify-between">
          {/* Logo。ヘッダーの中身（ロゴ・ナビの文字・項目の間隔）は、1440px 以上でも大きさを変えない（u-fixed）。
              ヘッダーの左右の余白と最大幅だけ、ページのレイアウトと一緒に広がる */}
          <Link href="/" onClick={() => setMobileOpenAt(null)} className="u-fixed block shrink-0 transition-opacity hover:opacity-70">
            <Image
              src="/images/logo-dark.svg"
              alt="有限会社 アイ企画"
              width={232}
              height={38}
              priority
              className="w-[11rem] h-auto tablet:w-[14.5rem]"
            />
          </Link>

          {/* Desktop nav。表示中のページの項目以外、ホバー中の項目以外、メガメニューを開いている時は
              「アイ企画を知る」以外を 40% に透過する (Figma Header Type=Open 4470:13222 の表現。
              2026-10-14 MTG でホバーにも適用)。クリック範囲は文字だけにするため項目に padding は持たせず、
              項目間 32px は gap で取る (Figma の各ボタン左右 padding 16px 相当)。 */}
          <div className="u-fixed group/nav hidden tablet:flex items-center gap-8">
            {navLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={currentKey === item.href ? 'page' : undefined}
                className={navItemClass(item.href)}
              >
                {item.label}
              </Link>
            ))}

            {/* アイ企画を知る (ドロップダウントリガー)。ホバーで開き、トリガー/パネルから
                離れると閉じる (#17)。クリックはトグル（開いていれば閉じる）。 */}
            <button
              onClick={toggleDropdown}
              aria-expanded={dropdownOpen}
              className={navItemClass('about')}
            >
              <span
                onMouseEnter={openDropdown}
                onMouseLeave={scheduleCloseDropdown}
                // ホバーで開く範囲は、文字の上下をヘッダーの上端〜下端まで広げる（文字だけだと狭く開きにくい。
                // デザインレビュー3 コメント 3dI818B98FGN）。左右は項目間 32px の内側 8px まで
                className="relative flex items-center gap-1 before:absolute before:-inset-x-2 before:-inset-y-10 before:content-['']"
              >
                アイ企画を知る
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className={`transition-transform ${dropdownOpen ? 'rotate-180' : ''}`}
                >
                  <path d="M6 9l6 6 6-6" />
                </svg>
                {/* 文字↔パネル間の隙間（nav 下 padding 30px + ロゴとの高さ差）を跨ぐ
                    不可視ブリッジ（開いている時のみ・文字幅のみ）。 */}
                {dropdownOpen && (
                  <span
                    aria-hidden
                    className="absolute left-0 right-0 top-full h-[3rem]"
                  />
                )}
              </span>
            </button>

            {navLinksAfter.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={currentKey === item.href ? 'page' : undefined}
                className={navItemClass(item.href)}
              >
                {item.label}
              </Link>
            ))}
          </div>

          {/* Mobile hamburger */}
          <button
            className="tablet:hidden p-2 -mr-2"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="メニュー"
            aria-expanded={mobileOpen}
            aria-controls="sp-menu"
          >
            {/* Figma 4470:16321 (ハンバーガー) / 4470:16320 (×): stroke 1.5, linecap square */}
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" strokeLinejoin="round">
              {mobileOpen ? (
                <path d="M18 6L6 18M6 6l12 12" />
              ) : (
                <path d="M3 6h18M3 12h18M3 18h18" />
              )}
            </svg>
          </button>
        </div>
      </nav>

      {/* Desktop: フル幅ドロップダウンセクション。ホバー維持し、離れたら閉じる (#17)。
          ヘッダーの下に重ねて出す（ヘッダーの中に並べると、開いた分だけページ全体が押し下げられる。
          デザインレビュー3 コメント 250QL3zQ0pUX） */}
      {mega.mounted && (
        <div
          className={`hidden tablet:block absolute inset-x-0 top-full bg-light-green paper-texture paper-texture-light ${presenceClass(mega.visible)}`}
          onMouseEnter={openDropdown}
          onMouseLeave={scheduleCloseDropdown}
        >
          {/* パネルが開いてから中身が少し遅れてふわっと出る */}
          <div
            className={`flex items-start justify-between px-[4.6875rem] py-12 max-w-[90rem] mx-auto transition-opacity duration-500 ease-out motion-reduce:transition-none ${
              mega.visible ? 'opacity-100 delay-100' : 'opacity-0'
            }`}
          >
            {/* 左: サブページリンク */}
            <div className="flex flex-col gap-4 w-[34.875rem] py-[1.875rem]">
              {dropdownLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="font-gothic font-medium text-[1.125rem] leading-none tracking-[0.00112rem] text-dark-green hover:text-accent-blue transition-colors"
                  onClick={closeDropdown}
                >
                  {link.label}
                </Link>
              ))}
            </div>

            {/* 右: カードリンク */}
            <div className="flex gap-3">
              {dropdownCards.map((card) => (
                <Link
                  key={card.href}
                  href={card.href}
                  className="bg-cream rounded-3xl overflow-hidden p-6 flex flex-col gap-[1.875rem] group"
                  onClick={closeDropdown}
                >
                  {/* テキスト + 矢印 */}
                  <div className="flex items-end w-full">
                    <div className="flex-1 flex flex-col gap-1 px-3">
                      <span
                        className="font-mincho text-heading-18 text-dark-green"
                        style={{ fontFeatureSettings: "'palt' 1" }}
                      >
                        {card.label}
                      </span>
                      <span className="font-gothic font-medium text-body-m text-dark-green">
                        {card.sub}
                      </span>
                    </div>
                    <Arrow />
                  </div>

                  {/* 画像（hover で拡大、他カードと統一 #43） */}
                  <div className="w-[18.375rem] h-[13.75rem] relative rounded-xl overflow-hidden">
                    <Image
                      src={card.image}
                      alt={card.label}
                      fill
                      className="object-cover transition-transform duration-[800ms] group-hover:scale-[1.02]"
                    />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Mobile menu (Figma 4211:25413 SP_nav_open 準拠: bg-light-green, px-56/py-80, gap-32)。
          ヘッダーの下から画面の下端までを覆い、ページの上に重ねて出す（ヘッダーの中に並べない）。
          以前はヘッダーの中に並べていたため、開くとヘッダーが 680px に伸び、
          - 画面の下にページが見えたまま（下に余白）になり、開いたままページがスクロールできた（デザインレビュー eGgWV_nAQSRI）
          - その状態で別ページへ移ると、Next.js が「新しいページの先頭はもう画面内にある」と判定して先頭へ戻さず、
            メニューが消えた後にページの途中が表示された（スクロールの自動補正が無い Safari で発生。デザインレビュー ejcKMbDAaNEZ）
          高さは「画面の高さ − ヘッダーの高さ」。中身が収まらない時はメニューの中だけをスクロールする */}
      {mobileMenu.mounted && (
        // 外側: 位置と背景（紙のテクスチャ）。内側: 中身のスクロール。
        // 1 つの要素にまとめると、テクスチャが中身と一緒にスクロールし、下端にテクスチャの無い帯が出る
        <div
          id="sp-menu"
          className={`tablet:hidden absolute inset-x-0 top-full h-[calc(100vh-100%)] supports-[height:100dvh]:h-[calc(100dvh-100%)] bg-light-green paper-texture paper-texture-light ${presenceClass(mobileMenu.visible, 'duration-[400ms]')}`}
        >
        <div className="h-full overflow-y-auto overscroll-contain px-[3.5rem] py-[5rem] flex flex-col gap-8">
          {allNavItems.map((item) =>
            'children' in item && item.children ? (
              <div key={item.label} className="flex flex-col gap-4">
                <p className="font-gothic font-medium text-[1.25rem] leading-none text-dark-green">
                  {item.label}
                </p>
                <div className="flex flex-col gap-4 pl-4 pt-2">
                  {[...item.children, ...(('cards' in item && item.cards) || [])].map((child) => (
                    <Link
                      key={child.href}
                      href={child.href}
                      className="block font-gothic font-medium text-[1rem] leading-none text-dark-green hover:opacity-60 transition-opacity"
                      onClick={() => setMobileOpen(false)}
                    >
                      {child.label}
                    </Link>
                  ))}
                </div>
              </div>
            ) : (
              <Link
                key={item.href}
                href={item.href!}
                target={'external' in item && item.external ? '_blank' : undefined}
                rel={'external' in item && item.external ? 'noopener noreferrer' : undefined}
                className="inline-flex items-end gap-2 font-gothic font-medium text-[1.25rem] leading-none text-dark-green hover:opacity-60 transition-opacity"
                onClick={() => setMobileOpen(false)}
              >
                {item.label}
                {'showExternalIcon' in item && item.showExternalIcon && (
                  // 外部リンクアイコン (Figma 4470:16320: 四角 + 右上矢印, 16px, stroke 1.5)
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" className="shrink-0 mb-0.5">
                    <path d="M12 8.66667V12.6667C12 13.0203 11.8595 13.3594 11.6095 13.6095C11.3594 13.8595 11.0203 14 10.6667 14H3.33333C2.97971 14 2.64057 13.8595 2.39052 13.6095C2.14048 13.3594 2 13.0203 2 12.6667V5.33333C2 4.97971 2.14048 4.64057 2.39052 4.39052C2.64057 4.14048 2.97971 4 3.33333 4H7.33333" />
                    <path d="M10 2H14V6" />
                    <path d="M8 8L14 2" />
                  </svg>
                )}
              </Link>
            )
          )}
        </div>
        </div>
      )}
    </header>
  );
}
