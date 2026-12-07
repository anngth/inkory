import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { fetchOr404, requireUser } from '@/lib/server/api';
import type { Article } from '@/types';
import { EditStory } from '@/components/EditorScreens';

export const metadata: Metadata = { title: 'Edit story – Inkory', robots: { index: false } };

export default async function EditArticlePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  // noView: opening the editor is not a read
  const article = await fetchOr404<Article>(`/articles/${id}?noView=1`);
  if (article.authorId !== user.id) redirect(`/article/${id}`);

  return (
    <EditStory
      id={id}
      username={user.username}
      initial={{
        title: article.title,
        subtitle: article.subtitle || '',
        content: article.content,
        coverImage: article.coverImage || '',
        tags: article.tags?.map(t => t.name).join(', ') || '',
        published: article.published,
      }}
    />
  );
}
