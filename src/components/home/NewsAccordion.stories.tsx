import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import NewsAccordion from './NewsAccordion';
import { toNewsItem } from '@/lib/news';
import { mockGetNews } from '@/lib/mock/data';

const meta: Meta<typeof NewsAccordion> = {
  title: 'home/NewsAccordion',
  component: NewsAccordion,
  // お知らせは microCMS の news。ここでは見本（lib/mock/data.ts）を渡す
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 792 }}>
        <Story />
      </div>
    ),
  ],
};
export default meta;

type Story = StoryObj<typeof NewsAccordion>;

// 1件目（本文+リンクあり）が開いた初期状態
export const Default: Story = {
  args: { items: mockGetNews().contents.map(toNewsItem) },
};
