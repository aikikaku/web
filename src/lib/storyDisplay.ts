import type { Story } from '@/types/microcms';

/**
 * ストーリーのカード（CardStorySp）に渡す項目だけにする。
 * カードをブラウザ側の部品（StoryCarousel）の中で使うと、渡したストーリーの中身がページのソースにそのまま載る。
 * ストーリーにつないだ物件（property。成約済みでも、所在地や物件資料の URL まで入っている）と、
 * カードに出さない本文・写真は渡さない
 */
export function toCardStory(story: Story): Story {
  return {
    id: story.id,
    createdAt: story.createdAt,
    updatedAt: story.updatedAt,
    publishedAt: story.publishedAt,
    revisedAt: story.revisedAt,
    title: story.title,
    content: '',
    thumbnail: story.thumbnail,
    regions: story.regions,
    category: story.category,
  };
}
