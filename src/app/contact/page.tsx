import ContactForm from './ContactForm';
import PropertySummary from './PropertySummary';
import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/pageMetadata';
import Breadcrumb from '@/components/ui/navigation/Breadcrumb';
import type { FormKind } from '@/lib/contact/inquiry';
import { getProperty } from '@/lib/microcms/queries';
import { isDocsOnlyProperty } from '@/lib/webListing';

export const metadata: Metadata = pageMetadata({
  title: 'お問い合わせ',
  description:
    '不動産の購入・売却・賃貸のご相談や、掲載物件へのお問い合わせは、こちらのフォームから。静岡県三島市のアイ企画が承ります。お電話は 055-976-5300（月曜日〜土曜日 9:00〜19:00）へ。',
  path: '/contact',
});

/**
 * お問い合わせ。総合・購入相談・売却相談をタブで切り替える。?category=buy|sell でそのタブを開く。
 * ?property=<物件ID> のときは、物件お問い合わせのフォームだけを出す（物件ページからだけ開く）。
 */
export default async function ContactPage(props: { searchParams: Promise<{ category?: string; property?: string }> }) {
  const searchParams = await props.searchParams;
  const fetched = searchParams.property ? await getProperty(searchParams.property).catch(() => null) : null;
  // 「資料のみ」の物件は、存在しない物件と同じ扱い（カードも物件フォームも出さない）
  const found = fetched && !isDocsOnlyProperty(fetched) ? fetched : null;
  // 成約済みの物件は、物件ページと同じく所在地を出さない（物件 ID を書き換えた URL で開いても、番地が見えないように）
  const property = found ? { id: found.id, title: found.title, location: found.status === 'sold' ? '' : (found.location ?? '') } : null;
  const initialKind: FormKind = searchParams.category === 'buy' || searchParams.category === 'sell' ? searchParams.category : 'general';

  const heading = (
    <>
      {/* Heading */}
      <div className="flex flex-col gap-4 mb-12">
        <h1 className="tracking-wider">お問い合わせ</h1>
        <p className="text-body-m font-gothic font-medium text-dark-green/70">
          不動産に関するご相談やお問い合わせは、下記フォームよりお気軽にご連絡ください。
          <br />
          内容を確認次第、担当者よりご連絡いたします。
        </p>
      </div>
    </>
  );
  const contactInfo = (
    <>
      {/* Contact info */}
      <div className="bg-light-green rounded-2xl p-6 tablet:p-8 mb-12">
        <div className="flex flex-col tablet:flex-row gap-6 tablet:gap-12">
          <div className="flex flex-col gap-1">
            <p className="font-gothic font-medium text-body-s text-dark-green/60">お電話でのお問い合わせ</p>
            <p className="font-gothic font-medium text-lg text-dark-green">TEL: 055-976-5300</p>
          </div>
          <div className="flex flex-col gap-1">
            <p className="font-gothic font-medium text-body-s text-dark-green/60">所在地</p>
            <p className="font-gothic font-medium text-body-m text-dark-green">静岡県三島市加茂18番地の7</p>
          </div>
          <div className="flex flex-col gap-1">
            <p className="font-gothic font-medium text-body-s text-dark-green/60">営業時間</p>
            <p className="font-gothic font-medium text-body-m text-dark-green">
              9:00〜19:00
              <br />
              定休日：日曜日・祝日
            </p>
          </div>
        </div>
      </div>
    </>
  );

  return (
    <div className="bg-cream">
      <Breadcrumb items={[{ label: 'お問い合わせ' }]} />
      <section className="page-container py-16 tablet:py-24">
        {found ? (
          <>
            {heading}
            {/* 物件お問い合わせ: 物件カードを左に出し続け、どの物件の問い合わせかを見失わないようにする（10/27 MTG） */}
            <div className="flex flex-col tablet:grid tablet:grid-cols-[minmax(0,22.5rem)_minmax(0,1fr)] tablet:gap-16 tablet:items-start">
              <aside className="mb-12 tablet:mb-0 tablet:sticky tablet:top-[calc(120*var(--fx))]">
                <PropertySummary property={found} />
              </aside>
              <div className="min-w-0">
                {contactInfo}
                <ContactForm initialKind={initialKind} property={property} />
              </div>
            </div>
          </>
        ) : (
          <div className="max-w-[49.5rem] mx-auto">
            {heading}
            {contactInfo}
            <ContactForm initialKind={initialKind} property={null} />
          </div>
        )}
      </section>
    </div>
  );
}
