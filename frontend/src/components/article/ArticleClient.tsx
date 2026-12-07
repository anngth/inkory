'use client';

/**
 * Interactive islands of the (server-rendered) article page. One context
 * holds claps / bookmark / follow / response count so both action bars and
 * both follow buttons stay in sync.
 */
import { createContext, useContext, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Bookmark, Check, Hand, Link2, MessageCircle } from 'lucide-react';
import api from '@/lib/api';
import { apiErrorMessage, formatShortDate } from '@/lib/utils';
import { useAuthStore } from '@/store/authStore';
import Avatar from '@/components/Avatar';
import type { Comment } from '@/types';

interface ArticleStateValue {
  articleId: string;
  authorId: string;
  isAuthor: boolean;
  totalClaps: number;
  userClaps: number;
  bookmarked: boolean;
  following: boolean;
  commentsTotal: number;
  clap: () => Promise<void>;
  toggleBookmark: () => Promise<void>;
  toggleFollow: () => Promise<void>;
  setCommentsTotal: (n: number) => void;
}

const ArticleState = createContext<ArticleStateValue | null>(null);

function useArticle() {
  const ctx = useContext(ArticleState);
  if (!ctx) throw new Error('Article islands must be inside <ArticleProvider>');
  return ctx;
}

export function ArticleProvider({
  articleId,
  authorId,
  initial,
  children,
}: {
  articleId: string;
  authorId: string;
  initial: {
    totalClaps: number;
    userClaps: number;
    bookmarked: boolean;
    following: boolean;
    commentsTotal: number;
  };
  children: React.ReactNode;
}) {
  const router = useRouter();
  const user = useAuthStore(s => s.user);
  const isAuthor = user?.id === authorId;
  const [totalClaps, setTotalClaps] = useState(initial.totalClaps);
  const [userClaps, setUserClaps] = useState(initial.userClaps);
  const [bookmarked, setBookmarked] = useState(initial.bookmarked);
  const [following, setFollowing] = useState(initial.following);
  const [commentsTotal, setCommentsTotal] = useState(initial.commentsTotal);
  const [clapping, setClapping] = useState(false);

  const requireLogin = () => {
    if (user) return false;
    router.push('/login');
    return true;
  };

  const value: ArticleStateValue = {
    articleId,
    authorId,
    isAuthor,
    totalClaps,
    userClaps,
    bookmarked,
    following,
    commentsTotal,
    setCommentsTotal,
    clap: async () => {
      if (requireLogin() || isAuthor || userClaps >= 50 || clapping) return;
      setClapping(true);
      // optimistic
      setUserClaps(n => n + 1);
      setTotalClaps(n => n + 1);
      try {
        await api.post(`/articles/${articleId}/claps`, { count: 1 });
      } catch (error) {
        console.error('Failed to clap:', error);
        setUserClaps(n => n - 1);
        setTotalClaps(n => n - 1);
      } finally {
        setClapping(false);
      }
    },
    toggleBookmark: async () => {
      if (requireLogin()) return;
      try {
        const r = await api.post(`/bookmarks/articles/${articleId}`);
        setBookmarked(r.data.bookmarked);
      } catch (error) {
        console.error('Failed to toggle bookmark:', error);
      }
    },
    toggleFollow: async () => {
      if (requireLogin()) return;
      try {
        const r = await api.post(`/follows/users/${authorId}`);
        setFollowing(r.data.following);
      } catch (error) {
        console.error('Failed to toggle follow:', error);
      }
    },
  };

  return <ArticleState.Provider value={value}>{children}</ArticleState.Provider>;
}

export function ActionBar() {
  const a = useArticle();
  const user = useAuthStore(s => s.user);
  const [copied, setCopied] = useState(false);

  const clapLabel = !user
    ? 'Sign in to clap'
    : a.isAuthor
      ? 'You cannot clap for your own story'
      : a.userClaps >= 50
        ? 'You reached the 50-clap limit'
        : 'Clap for this story';
  const clapped = a.userClaps > 0;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <div className="flex items-center justify-between px-2 py-[10px] border-y border-line">
      <div className="flex items-center gap-6">
        <div className="flex items-center gap-1.5">
          <button
            onClick={a.clap}
            disabled={!!user && (a.isAuthor || a.userClaps >= 50)}
            aria-label={clapLabel}
            title={clapLabel}
            className={`icon-btn ${clapped ? 'text-ink' : ''} disabled:cursor-default`}
          >
            <Hand size={22} strokeWidth={1.5} className={clapped ? 'fill-current' : ''} />
          </button>
          <span className="text-[13px] text-ink-2 tabular-nums">{a.totalClaps}</span>
          {user && clapped && (
            <span className="text-[13px] text-ink-3 ml-1 hidden sm:inline">
              You clapped {a.userClaps} time{a.userClaps > 1 ? 's' : ''}
            </span>
          )}
        </div>
        <a href="#responses" className="icon-btn text-[13px]" aria-label="Responses">
          <MessageCircle size={22} strokeWidth={1.5} />
          {a.commentsTotal}
        </a>
      </div>
      <div className="flex items-center gap-5">
        <button
          onClick={a.toggleBookmark}
          className="icon-btn"
          aria-label="Toggle bookmark"
          aria-pressed={a.bookmarked}
          title={a.bookmarked ? 'Remove from library' : 'Save to library'}
        >
          <Bookmark
            size={22}
            strokeWidth={1.5}
            className={a.bookmarked ? 'fill-current text-ink' : ''}
          />
        </button>
        <button onClick={copyLink} className="icon-btn" aria-label="Copy link" title="Copy link">
          {copied ? <Check size={22} strokeWidth={1.5} /> : <Link2 size={22} strokeWidth={1.5} />}
        </button>
      </div>
    </div>
  );
}

/** "· Follow" link in the byline, or the outlined button in the author card. */
export function FollowButton({ variant }: { variant: 'link' | 'button' }) {
  const a = useArticle();
  if (a.isAuthor) return null;
  if (variant === 'link') {
    return (
      <>
        <span className="text-ink-2">·</span>
        <button onClick={a.toggleFollow} className="link-accent">
          {a.following ? 'Following' : 'Follow'}
        </button>
      </>
    );
  }
  return (
    <button
      onClick={a.toggleFollow}
      className={`btn shrink-0 ${a.following ? 'btn-ghost' : 'btn-dark'}`}
    >
      {a.following ? 'Following' : 'Follow'}
    </button>
  );
}

/** Edit / Delete, visible to the author only. */
export function AuthorActions() {
  const a = useArticle();
  const router = useRouter();
  if (!a.isAuthor) return null;

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this article?')) return;
    try {
      await api.delete(`/articles/${a.articleId}`);
      router.push('/');
      router.refresh();
    } catch (error) {
      alert(apiErrorMessage(error, 'Failed to delete article'));
    }
  };

  return (
    <div className="ml-auto flex items-center gap-2">
      <Link
        href={`/article/${a.articleId}/edit`}
        className="btn btn-ghost btn-sm"
        aria-label="Edit article"
      >
        Edit
      </Link>
      <button onClick={handleDelete} className="btn btn-danger btn-sm" aria-label="Delete article">
        Delete
      </button>
    </div>
  );
}

export function Responses({ initial }: { initial: Comment[] }) {
  const a = useArticle();
  const user = useAuthStore(s => s.user);
  const [comments, setComments] = useState(initial);
  const [newComment, setNewComment] = useState('');
  const [posting, setPosting] = useState(false);

  const reload = async () => {
    const r = await api.get<{ items: Comment[]; total: number }>(
      `/articles/${a.articleId}/comments`,
      { params: { limit: 50 } },
    );
    setComments(r.data.items);
    a.setCommentsTotal(r.data.total);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newComment.trim() || posting) return;
    setPosting(true);
    try {
      await api.post(`/articles/${a.articleId}/comments`, { content: newComment });
      setNewComment('');
      await reload();
    } catch (error) {
      alert(apiErrorMessage(error, 'Failed to post response'));
    } finally {
      setPosting(false);
    }
  };

  const remove = async (commentId: string) => {
    if (!confirm('Delete this response?')) return;
    try {
      await api.delete(`/articles/${a.articleId}/comments/${commentId}`);
      await reload();
    } catch (error) {
      alert(apiErrorMessage(error, 'Failed to delete response'));
    }
  };

  return (
    <section id="responses" className="pt-10 scroll-mt-20" aria-label="Responses">
      <h2 className="text-xl font-bold tracking-[-0.016em] text-ink">
        Responses ({a.commentsTotal})
      </h2>

      {user ? (
        <form
          onSubmit={submit}
          className="mt-6 rounded shadow-[0_1px_4px_rgba(0,0,0,0.12)] dark:shadow-none dark:border dark:border-line p-4"
        >
          <div className="flex items-center gap-3 mb-3">
            <Avatar name={user.username} src={user.avatar} size={32} />
            <span className="text-sm text-ink">{user.username}</span>
          </div>
          <textarea
            value={newComment}
            onChange={e => setNewComment(e.target.value)}
            placeholder="What are your thoughts?"
            aria-label="Write a comment..."
            className="w-full bg-transparent outline-none resize-none text-sm leading-6 text-ink placeholder:text-ink-3 min-h-[72px]"
            rows={3}
            maxLength={5000}
          />
          <div className="flex justify-end gap-3 mt-2">
            {newComment && (
              <button
                type="button"
                onClick={() => setNewComment('')}
                className="btn btn-sm text-ink-2"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={!newComment.trim() || posting}
              className="btn btn-dark btn-sm"
            >
              Respond
            </button>
          </div>
        </form>
      ) : (
        <p className="mt-6 text-sm text-ink-2">
          <Link href="/login" className="text-ink underline">
            Sign in
          </Link>{' '}
          to leave a response.
        </p>
      )}

      <div className="mt-6">
        {comments.length === 0 && (
          <p className="py-8 text-sm text-ink-2">
            No responses yet. Be the first to share your thoughts.
          </p>
        )}
        {comments.map(comment => (
          <div key={comment.id} className="py-6 border-b border-line">
            <div className="flex items-center gap-3">
              <Link href={`/profile/${comment.author.username}`}>
                <Avatar name={comment.author.username} src={comment.author.avatar} size={32} />
              </Link>
              <div className="min-w-0">
                <Link
                  href={`/profile/${comment.author.username}`}
                  className="block text-sm text-ink hover:underline truncate"
                >
                  {comment.author.username}
                </Link>
                <span className="block text-[13px] text-ink-2">
                  {formatShortDate(comment.createdAt)}
                </span>
              </div>
              {user?.id === comment.authorId && (
                <button
                  onClick={() => remove(comment.id)}
                  className="ml-auto text-[13px] text-ink-2 hover:text-danger"
                >
                  Delete
                </button>
              )}
            </div>
            <p className="mt-3 text-sm leading-6 text-ink whitespace-pre-wrap break-words">
              {comment.content}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
