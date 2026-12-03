import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import LinkBanner from './LinkBanner';

// 別サイトへ案内する薄緑のバナー。駐車場バナー（ParkingBanner）もこの部品で出している
const meta: Meta<typeof LinkBanner> = {
  title: 'common/LinkBanner',
  component: LinkBanner,
  parameters: { layout: 'padded' },
};
export default meta;

type Story = StoryObj<typeof LinkBanner>;

/** 「不動産をお持ちの方へ」のブログへのバナー */
export const Blog: Story = {
  args: {
    href: 'https://izuip.com/blog/',
    label: 'アイ企画のブログ',
    title: '不動産活用に関する記事',
    titleSp: (
      <>
        不動産活用に
        <br />
        関する記事
      </>
    ),
    className: 'py-[3.75rem] tablet:py-24',
  },
};
