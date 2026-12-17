import { fetchAllPages, getCustomerVoices } from '@/lib/microcms/queries';
import VoiceContent from '@/components/voice/VoiceContent';
import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/pageMetadata';
import Breadcrumb from '@/components/ui/navigation/Breadcrumb';
import { SITE_URL } from '@/lib/site';
import { serializeJsonLd } from '@/lib/jsonLd';

export const metadata: Metadata = pageMetadata({
  title: 'お客様の声',
  description:
    'アイ企画をご利用いただいたお客様の声をご紹介します。静岡県三島市を中心に、不動産のご相談から取引を終えるまでの感想を、物件の種別・地域とあわせて掲載しています。',
  path: '/voice',
});

export const revalidate = 3600;

export default async function VoicePage() {
  // 全件を出す（1 回の取得は最大 100 件。既定の 50 件のままだと 51 件目以降が出ない）
  const data = { contents: await fetchAllPages((q) => getCustomerVoices(q)).catch(() => []) };

  return (
    <div className="bg-cream">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd({
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'ホーム', item: SITE_URL },
              { '@type': 'ListItem', position: 2, name: 'お客様の声' },
            ],
          }),
        }}
      />
      <Breadcrumb items={[{ label: 'お客様の声' }]} />

      {/* Section heading + Voice list (Figma SP 4211:11177: pt-60 / gap-60 / pb-120) */}
      <section className="px-4 tablet:px-[4.6875rem] pt-[3.75rem] tablet:pt-24 pb-[7.5rem] tablet:pb-36 max-w-[90rem] mx-auto flex flex-col gap-[3.75rem] tablet:gap-24">
        <div className="max-w-[80.625rem] flex flex-col gap-4 tablet:gap-8">
          <h1 className="font-mincho text-heading-32 tablet:text-heading-48 text-dark-green text-left">
            お客様の声
          </h1>
          <p className="font-gothic font-medium text-[1rem] leading-[1.5] tablet:leading-[1.6] text-dark-green">
            アイ企画をご利用いただいた皆さまから、うれしいお言葉をいただいています。
          </p>
        </div>
        <VoiceContent voices={data.contents} />
      </section>
    </div>
  );
}
