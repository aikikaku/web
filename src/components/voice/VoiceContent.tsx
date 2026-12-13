'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { CustomerVoice } from '@/types/microcms';
import { useAccordionHeight } from '@/lib/useAccordionHeight';
import AccordionChevron from '@/components/ui/content/AccordionChevron';
import { usePresence, presenceClass } from '@/lib/usePresence';
import { useBodyScrollLock, useCloseOnDesktopWidth } from '@/lib/useBodyScrollLock';

const categories = [
  { key: 'all', label: 'すべて' },
  { key: 'inherited', label: '不動産を継承した方' },
  { key: 'found', label: '不動産を見つけた方' },
  { key: 'other', label: 'その他' },
] as const;

type CategoryKey = (typeof categories)[number]['key'];

function getCategoryKey(voice: CustomerVoice): Exclude<CategoryKey, 'all'> {
  const pt = voice.propertyType || '';
  if (pt.includes('相続') || pt.includes('売却')) return 'inherited';
  if (pt.includes('購入') || pt.includes('見つ')) return 'found';
  return 'other';
}

function VoiceItem({
  voice,
  isOpen,
  onToggle,
}: {
  voice: CustomerVoice;
  isOpen: boolean;
  onToggle: () => void;
}) {
  const open = isOpen;
  const { contentRef, maxHeight } = useAccordionHeight(open, [voice.content, voice.image]);
  // Figma は見出しが一言、下の行が名前。見出しが空の時は名前を見出しに出すので、下の行では名前を繰り返さない
  // （microCMS の 55 件中 49 件は見出しが空で、名前が 2 回並んでいた）
  const place = [voice.location, voice.propertyType].filter(Boolean).join(' / ');
  const subline = [voice.title ? voice.customerName : '', place].filter(Boolean).join('　');

  // Figma 4211:11537: 質問アコーディオン (FaqAccordion) と同パターン
  // border-b + py-6 + smooth max-h transition (duration-500 ease-in-out)
  // Figma Handoff 20260724 PC Question-list 4470:15711: 下線 dark-green/20、Item pr-8、タイトル black /
  // SP Question-list-sp 4470:15314: 下線 light-green、Content pl-8、タイトル dark-green
  // 見出し→本文の gap-24 は閉じている時に残らないよう、開閉ラッパーの内側 (pt-6) で持つ
  // (Figma Question-sp 閉 105px = py-24 + 見出し 57 / I4470:15315;4671:15725)
  return (
    <div className="border-b border-light-green tablet:border-dark-green/20 py-6 flex flex-col">
      <button
        type="button"
        onClick={onToggle}
        className="w-full flex items-start justify-between pl-2 tablet:pl-0 tablet:pr-2 text-left cursor-pointer hover:opacity-70 transition-opacity gap-3"
      >
        <div className="flex-1 min-w-0">
          <p className="font-gothic font-medium text-body-m text-dark-green tablet:text-black">
            {voice.title || voice.customerName}
          </p>
          {subline && <p className="font-gothic font-medium text-body-s text-dark-green/60">{subline}</p>}
        </div>
        <AccordionChevron isOpen={open} className="mt-0.5" />
      </button>
      <div
        ref={contentRef}
        className="overflow-hidden transition-[max-height] duration-500 ease-in-out"
        style={{ maxHeight: `${maxHeight}px` }}
      >
        {/* Item-open: PC px-30 py-32 rounded-16 gap-48 本文 black (4470:15711) /
            SP px-29 py-32 rounded-12 gap-24 本文 dark-green (4470:15314)。背景はどちらも light-green */}
        <div className="pt-6">
          <div className="bg-light-green rounded-xl tablet:rounded-2xl px-[1.8125rem] py-8 tablet:px-[1.875rem] flex flex-col gap-6 tablet:gap-12">
            <div
              className="font-gothic font-medium text-body-m text-dark-green tablet:text-black whitespace-pre-line voice-rich"
              dangerouslySetInnerHTML={{ __html: voice.content }}
            />
            {voice.image && (
              <div className="relative w-full aspect-[260/368] overflow-hidden rounded-2xl">
                <Image
                  src={voice.image.url}
                  alt=""
                  fill
                  className="object-cover"
                  sizes="(min-width: 1440px) 48.89vw, (min-width: 992px) 704px, 100vw"
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * /voice ページのコンテンツ。Figma 4211:11517 準拠。
 *
 * - カテゴリ別に voice を group 分けし、各 group を section (id="voice-cat-{key}") としてレンダリング
 * - 左サイドバーは sticky で、スクロール位置に応じて active カテゴリを更新
 * - サイドバー click で該当 section へ smooth scroll
 *
 * 「すべて」は最上部の主見出し用 anchor。下にスクロールすると個別カテゴリ section に切り替わる。
 */
export default function VoiceContent({ voices }: { voices: CustomerVoice[] }) {
  const [activeCategory, setActiveCategory] = useState<CategoryKey>('all');
  const containerRef = useRef<HTMLDivElement>(null);

  // カテゴリ別に分類
  const grouped: Record<Exclude<CategoryKey, 'all'>, CustomerVoice[]> = {
    inherited: [],
    found: [],
    other: [],
  };
  for (const v of voices) {
    grouped[getCategoryKey(v)].push(v);
  }

  // アコーディオンは常に 1 つだけ開く（別の項目を開くと他は閉じる）。初期は先頭を開く
  const [openId, setOpenId] = useState<string | null>(grouped.inherited[0]?.id ?? null);

  // スクロール位置から active カテゴリを更新
  useEffect(() => {
    const update = () => {
      const scrollY = window.scrollY + window.innerHeight * 0.3;
      let current: CategoryKey = 'all';
      for (const cat of categories) {
        const el = document.getElementById(`voice-cat-${cat.key}`);
        if (el && el.offsetTop <= scrollY) {
          current = cat.key;
        }
      }
      setActiveCategory(current);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  const handleClick = (key: CategoryKey) => {
    const el = document.getElementById(`voice-cat-${key}`);
    if (el) {
      const y = el.getBoundingClientRect().top + window.scrollY - 100;
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
  };

  return (
    <div ref={containerRef} className="flex flex-col tablet:flex-row tablet:gap-8 tablet:justify-between">
      {/* SP: floating 検索バー (Figma 4211:12143/12157) — 別コンポーネント MobileVoiceFilter で実装 */}
      <MobileVoiceFilter activeKey={activeCategory} onSelect={handleClick} />

      {/* PC: 左サイドバー (sticky, scroll 連動).
          sticky の containing block を「PC では tablet:w-[20.1875rem]」「flex row stretch で tall」にすると、
          sticky 要素が containing block の height 内に room を持って top-24 で stick する */}
      <aside className="hidden tablet:block tablet:w-[20.1875rem] shrink-0">
        {/* Figma 4470:15692: 各行 h-40、左 40px 幅の列の中央に 10px の丸、テキスト 16px/1.5 */}
        <div className="sticky top-[calc(96*var(--fx))] bg-light-green rounded-[2rem] px-[1.875rem] py-[2.8125rem]">
          <nav className="flex flex-col">
            {categories.map((cat) => {
              const isActive = activeCategory === cat.key;
              return (
                <button
                  key={cat.key}
                  type="button"
                  onClick={() => handleClick(cat.key)}
                  className={`flex items-center h-10 text-left cursor-pointer transition-opacity duration-300 ${
                    isActive ? 'opacity-100' : 'opacity-50'
                  }`}
                >
                  <span className="w-10 h-full flex items-center justify-center shrink-0">
                    <span
                      className={`u-fixed w-[0.625rem] h-[0.625rem] rounded-full transition-colors ${
                        isActive ? 'bg-dark-green' : 'bg-dark-green/40'
                      }`}
                    />
                  </span>
                  <span className="font-gothic font-medium text-[1rem] leading-[1.5] text-dark-green">
                    {cat.label}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>
      </aside>

      {/* ボイスリスト (カテゴリ別 section).
          data-voice-filter-start: SP floating 絞り込みバーをここから表示開始
          data-voice-filter-end: ここで非表示に戻る */}
      <div className="w-full tablet:flex-1 tablet:max-w-[44rem]" data-voice-filter-start>
        {/* 最上部 anchor (= 「すべて」). このスクロール領域に入っている間 = active="all" */}
        <div id="voice-cat-all" />

        {(['inherited', 'found', 'other'] as const).map((key) => {
          const cat = categories.find((c) => c.key === key)!;
          const list = grouped[key];
          if (list.length === 0) return null;
          return (
            <section key={key} id={`voice-cat-${key}`} className="tablet:pt-16 tablet:first:pt-0">
              {/* Figma SP 4211:11177 はカテゴリ見出し非表示。SP 用ナビは MobileVoiceFilter (絞り込みモーダル) で代替 */}
              <h2 className="hidden tablet:block font-mincho text-[1.5rem] leading-[1.5] tracking-[0.04em] text-dark-green mb-6">
                {cat.label}
              </h2>
              {list.map((voice) => (
                <VoiceItem
                  key={voice.id}
                  voice={voice}
                  isOpen={openId === voice.id}
                  onToggle={() => setOpenId((prev) => (prev === voice.id ? null : voice.id))}
                />
              ))}
            </section>
          );
        })}

        {voices.length === 0 && (
          <p className="font-gothic text-[1rem] text-dark-green/60 py-12">
            まだお客様の声はありません
          </p>
        )}
        {/* SP 絞り込みバーをここで非表示に戻す sentinel */}
        <div data-voice-filter-end />
      </div>
    </div>
  );
}

/**
 * SP 用の floating カテゴリ絞り込みボタン + モーダル。
 * Figma 4211:12143 (closed) / 4211:12157 (open) 準拠。
 *
 * - bottom-4 中央に「絞り込む + filter icon」のピル
 * - クリックで全画面モーダル表示 → カテゴリ radio リスト + 「絞り込み」ボタン + ×
 * - 「絞り込み」 = 選択カテゴリへ smooth scroll、× = キャンセル
 */
function MobileVoiceFilter({
  activeKey,
  onSelect,
}: {
  activeKey: CategoryKey;
  onSelect: (key: CategoryKey) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  // 開く時も閉じる時もふわっと（背景とパネルを一緒にフェード）
  const modal = usePresence(isOpen, 300);
  const [showBar, setShowBar] = useState(false);
  const [draftKey, setDraftKey] = useState<CategoryKey>(activeKey);

  // /properties や /staff-interview と同じパターン:
  // [data-voice-filter-start] が viewport に入ってから [data-voice-filter-end] を抜けるまでの間だけ floating bar を表示
  useEffect(() => {
    const start = document.querySelector('[data-voice-filter-start]');
    const end = document.querySelector('[data-voice-filter-end]');
    if (!start) return;

    const checkVisibility = () => {
      const startRect = start.getBoundingClientRect();
      const isPastStart = startRect.top < window.innerHeight * 0.8;
      let isBeforeEnd = true;
      if (end) {
        const endRect = end.getBoundingClientRect();
        isBeforeEnd = endRect.top > window.innerHeight * 0.5;
      }
      setShowBar(isPastStart && isBeforeEnd);
    };

    checkVisibility();
    window.addEventListener('scroll', checkVisibility, { passive: true });
    window.addEventListener('resize', checkVisibility, { passive: true });
    return () => {
      window.removeEventListener('scroll', checkVisibility);
      window.removeEventListener('resize', checkVisibility);
    };
  }, []);

  const open = () => {
    setDraftKey(activeKey);
    setIsOpen(true);
  };
  const close = () => setIsOpen(false);
  // 開いている間は後ろをスクロールさせない。開いたまま別のページへ移った時・PC 幅に広げた時も解除する
  useBodyScrollLock(isOpen);
  useCloseOnDesktopWidth(isOpen, close);
  const apply = () => {
    onSelect(draftKey);
    close();
  };

  return (
    <div className="tablet:hidden">
      {/* Closed: 中央寄せピル (Figma 4211:12143 358×56) — voice list 範囲内のみ表示 */}
      <button
        type="button"
        onClick={open}
        className={`fixed bottom-4 left-1/2 -translate-x-1/2 z-40 inline-flex items-center bg-cream border border-dark-green/10 rounded-full pl-10 pr-5 py-2 shadow-[0_-1px_4px_rgba(0,0,0,0.1)] w-[21.375rem] max-w-[calc(100vw-2rem)] h-14 transition-opacity duration-300 ${showBar ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        aria-label="カテゴリを絞り込む"
      >
        <span className="flex-1 text-center font-gothic font-medium text-body-s text-dark-green">
          絞り込む
        </span>
        <span className="size-5 inline-flex items-center justify-center shrink-0">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <path d="M3 5h14" className="stroke-dark-green" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M3 10h14" className="stroke-dark-green" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M3 15h14" className="stroke-dark-green" strokeWidth="1.5" strokeLinecap="round" />
            <circle cx="7" cy="5" r="1.5" className="fill-cream stroke-dark-green" strokeWidth="1.5" />
            <circle cx="13" cy="10" r="1.5" className="fill-cream stroke-dark-green" strokeWidth="1.5" />
            <circle cx="9" cy="15" r="1.5" className="fill-cream stroke-dark-green" strokeWidth="1.5" />
          </svg>
        </span>
      </button>

      {/* Open: 全画面モーダル (Figma 4211:12157) */}
      {modal.mounted && (
        <div className={`fixed inset-0 z-50 ${presenceClass(modal.visible)}`}>
          <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={close} />
          <div className="absolute inset-0 flex items-center justify-center px-6 py-12">
            <div className="flex flex-col items-end gap-2 w-full max-w-[21.375rem]">
              {/* close (×) right-top */}
              <button
                type="button"
                onClick={close}
                className="size-11 rounded-full bg-dark-green flex items-center justify-center shrink-0"
                aria-label="閉じる"
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path d="M12 4L4 12M4 4l8 8" stroke="white" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              </button>

              {/* main panel */}
              <div className="bg-cream rounded-3xl shadow-[0_0_8px_rgba(0,0,0,0.16)] w-full px-6 py-8 flex flex-col gap-8">
                {/* category radio list */}
                <ul className="flex flex-col gap-1">
                  {categories.map((cat) => {
                    const isActive = draftKey === cat.key;
                    return (
                      <li key={cat.key}>
                        <button
                          type="button"
                          onClick={() => setDraftKey(cat.key)}
                          className="flex items-center gap-3 h-10 w-full text-left"
                        >
                          <span
                            className={`u-fixed size-[0.625rem] rounded-full shrink-0 transition-colors ${
                              isActive ? 'bg-dark-green' : 'bg-dark-green/40'
                            }`}
                          />
                          <span className="font-gothic font-medium text-body-s text-dark-green">
                            {cat.label}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>

                {/* action: 絞り込み + × clear */}
                <div className="flex gap-2 h-10 shrink-0">
                  <button
                    type="button"
                    onClick={apply}
                    className="flex-1 h-full bg-dark-green text-white rounded-lg font-gothic font-medium text-[0.875rem] leading-none"
                  >
                    絞り込み
                  </button>
                  <button
                    type="button"
                    onClick={close}
                    className="w-[3.8125rem] h-full border border-dark-green rounded-lg flex items-center justify-center shrink-0"
                    aria-label="キャンセル"
                  >
                    <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                      <path d="M13.5 4.5L4.5 13.5M4.5 4.5l9 9" className="stroke-dark-green" strokeWidth="1.5" strokeLinecap="round" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
