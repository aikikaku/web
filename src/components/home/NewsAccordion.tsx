'use client';

import { useId, useState } from 'react';
import Link from 'next/link';
import { useAccordionHeight } from '@/lib/useAccordionHeight';
import AccordionChevron from '@/components/ui/content/AccordionChevron';
import type { NewsItem } from '@/lib/news';

interface AccordionItemProps {
  item: NewsItem;
  isOpen: boolean;
  onToggle: () => void;
}

const LINK_CLASS =
  'inline-flex items-center gap-1 font-gothic font-normal tablet:font-medium text-[0.75rem] tablet:text-[0.875rem] leading-[1.8] tablet:leading-none text-dark-green mt-6 tablet:mt-12 hover:opacity-70 transition-opacity';

function LinkArrow() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Heading({ item }: { item: NewsItem }) {
  return (
    <div className="pl-2 tablet:pl-0">
      <p className="font-gothic font-medium text-body-m text-dark-green tablet:text-black">{item.title}</p>
      <p className="font-gothic font-medium text-body-s text-dark-green opacity-60">
        <time dateTime={item.date.replace(/\./g, '-')}>{item.date}</time>
      </p>
    </div>
  );
}

function AccordionItem({ item, isOpen, onToggle }: AccordionItemProps) {
  const panelId = useId();
  const expandable = Boolean(item.body || item.link);
  const { contentRef, maxHeight } = useAccordionHeight(isOpen, [item.body]);

  // 本文もリンクも無いお知らせは、開くものが無いので見出しだけ出す
  if (!expandable) {
    return (
      <div className="border-b border-light-green tablet:border-dark-green/20 py-6 tablet:pr-2">
        <Heading item={item} />
      </div>
    );
  }

  return (
    // 罫線: SP light-green (Figma 4470:14836) / PC dark-green 20% (Figma 4470:14112)
    <div className="border-b border-light-green tablet:border-dark-green/20">
      {/* SP: タイトル pl-8・dark-green、シェブロンは上揃え (Figma 4470:14836)
          PC: pr-8・black、シェブロンは中央揃え (Figma 4470:14112) */}
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        aria-controls={panelId}
        className="flex items-start tablet:items-center justify-between w-full py-6 tablet:pr-2 text-left cursor-pointer hover:opacity-70 transition-opacity"
      >
        <Heading item={item} />
        <AccordionChevron isOpen={isOpen} />
      </button>
      <div
        id={panelId}
        ref={contentRef}
        className="overflow-hidden transition-[max-height] duration-500 ease-in-out"
        style={{ maxHeight: `${maxHeight}px` }}
        // 閉じている間は、中のリンクに Tab で移らないようにする
        inert={!isOpen}
      >
        <div className="pb-6">
          {/* SP: px-29 py-32 rounded-12 本文 dark-green、リンクまで 24px、リンクは 12px Regular (Figma 4470:14836)
              PC: px-30 pt-30 pb-32 rounded-16 本文 black、リンクまで 48px、リンクは 14px Medium (Figma 4470:14112)
              囲みには Figma と同じく紙のテクスチャを重ねる（globals.css の .paper-texture） */}
          <div className="bg-light-green paper-texture paper-texture-light rounded-xl tablet:rounded-2xl py-8 tablet:pt-[1.875rem] px-[1.8125rem] tablet:px-[1.875rem]">
            {item.body && <p className="font-gothic font-medium text-body-m text-dark-green tablet:text-black whitespace-pre-line">{item.body}</p>}
            {item.link &&
              (item.link.external ? (
                <a href={item.link.href} target="_blank" rel="noopener noreferrer" className={LINK_CLASS}>
                  {item.link.label}
                  <LinkArrow />
                </a>
              ) : (
                <Link href={item.link.href} className={LINK_CLASS}>
                  {item.link.label}
                  <LinkArrow />
                </Link>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/** トップのお知らせ欄（Figma PC 4470:14109 / SP 4470:14832）。最初の 1 件を開いた状態で出す */
export default function NewsAccordion({ items }: { items: NewsItem[] }) {
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <div className="flex-1 tablet:w-[49.5rem]">
      {items.map((item, i) => (
        <AccordionItem key={item.id} item={item} isOpen={openIndex === i} onToggle={() => setOpenIndex(openIndex === i ? -1 : i)} />
      ))}
    </div>
  );
}
