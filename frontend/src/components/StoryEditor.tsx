'use client';

import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ImagePlus, X } from 'lucide-react';
import api from '@/lib/api';
import { apiErrorMessage } from '@/lib/utils';
// Preview only: keep the Markdown + syntax highlighter out of the editor's
// initial bundle.
const MarkdownBody = lazy(() => import('@/components/MarkdownBody'));

export interface StoryPayload {
  title: string;
  subtitle?: string;
  content: string;
  coverImage?: string;
  tags: string[];
  published: boolean;
}

export interface StoryInitial {
  title: string;
  subtitle: string;
  content: string;
  coverImage: string;
  tags: string;
  published: boolean;
}

interface StoryEditorProps {
  mode: 'create' | 'edit';
  username: string;
  initial?: StoryInitial;
  onSubmit: (payload: StoryPayload) => Promise<void>;
  onCancel: () => void;
}

const EMPTY: StoryInitial = {
  title: '',
  subtitle: '',
  content: '',
  coverImage: '',
  tags: '',
  published: true,
};

const ALLOWED = ['image/png', 'image/jpeg', 'image/gif'];
const MAX_SIZE = 5 * 1024 * 1024;

/** Grow a textarea to fit its content. */
function useAutosize(ref: React.RefObject<HTMLTextAreaElement | null>, value: string) {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [ref, value]);
}

export default function StoryEditor({
  mode,
  username,
  initial = EMPTY,
  onSubmit,
  onCancel,
}: StoryEditorProps) {
  const [title, setTitle] = useState(initial.title);
  const [subtitle, setSubtitle] = useState(initial.subtitle);
  const [content, setContent] = useState(initial.content);
  const [coverImage, setCoverImage] = useState(initial.coverImage);
  const [tags, setTags] = useState(initial.tags);
  const [view, setView] = useState<'write' | 'preview'>('write');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const titleRef = useRef<HTMLTextAreaElement>(null);
  const subtitleRef = useRef<HTMLTextAreaElement>(null);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  useAutosize(titleRef, title);
  useAutosize(subtitleRef, subtitle);
  useAutosize(bodyRef, view === 'write' ? content : '');

  useEffect(() => {
    if (!dialogOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !saving && setDialogOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [dialogOpen, saving]);

  const tagList = tags
    .split(',')
    .map(tag => tag.trim())
    .filter(tag => tag.length > 0);

  const canSave = title.trim().length > 0 && content.trim().length > 0;
  const words = content.trim() ? content.trim().split(/\s+/).length : 0;

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError('');

    if (!ALLOWED.includes(file.type)) {
      setError('Invalid file type. Please upload PNG, JPEG, or GIF images only.');
      return;
    }
    if (file.size > MAX_SIZE) {
      setError('File size exceeds 5MB limit. Please choose a smaller image.');
      return;
    }

    setUploading(true);
    const formData = new FormData();
    formData.append('image', file);
    try {
      const response = await api.post('/upload/image', formData);
      setCoverImage(response.data.url);
    } catch (err) {
      console.error('Failed to upload image:', err);
      setError(apiErrorMessage(err, 'Failed to upload image'));
    } finally {
      setUploading(false);
    }
  };

  const submit = async (published: boolean) => {
    if (!canSave) return;
    setSaving(true);
    setError('');
    try {
      await onSubmit({
        title,
        subtitle: subtitle || undefined,
        content,
        // In edit mode '' clears a removed cover; on create omit it.
        coverImage: coverImage || (mode === 'edit' ? '' : undefined),
        tags: tagList,
        published,
      });
    } catch (err) {
      setError(apiErrorMessage(err, 'Failed to save story'));
      setSaving(false);
    }
  };

  const primaryLabel = mode === 'create' ? 'Publish' : 'Save';

  return (
    <div className="pb-32">
      {/* Editor bar */}
      <div className="sticky top-[57px] z-40 bg-page">
        <div className="mx-auto max-w-[1032px] px-6 h-14 flex items-center justify-between gap-4">
          <div className="text-sm text-ink-2 truncate">
            {mode === 'create' ? 'Draft' : 'Editing'} in{' '}
            <span className="text-ink">{username}</span>
            {words > 0 && <span className="hidden sm:inline"> · {words} words</span>}
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <div className="flex rounded-full bg-soft p-0.5 text-[13px]" role="tablist">
              {(['write', 'preview'] as const).map(v => (
                <button
                  key={v}
                  type="button"
                  role="tab"
                  aria-selected={view === v}
                  onClick={() => setView(v)}
                  className={`px-3 py-1 rounded-full capitalize ${
                    view === v ? 'bg-page text-ink shadow-sm' : 'text-ink-2'
                  }`}
                >
                  {v === 'write' ? 'Write' : 'Preview'}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onCancel}
              className="hidden sm:inline-flex btn btn-sm text-ink-2 hover:text-ink"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!canSave}
              onClick={() => setDialogOpen(true)}
              className="btn btn-accent btn-sm"
            >
              {primaryLabel}
            </button>
          </div>
        </div>
      </div>

      <div className="reading pt-10">
        {error && !dialogOpen && <div className="alert alert-error mb-6">{error}</div>}

        {view === 'write' ? (
          <>
            <textarea
              ref={titleRef}
              rows={1}
              value={title}
              onChange={e => setTitle(e.target.value.replace(/\n/g, ' '))}
              placeholder="Title"
              aria-label="Article title"
              maxLength={300}
              className="editor-title"
            />
            <textarea
              ref={subtitleRef}
              rows={1}
              value={subtitle}
              onChange={e => setSubtitle(e.target.value.replace(/\n/g, ' '))}
              placeholder="Subtitle (optional)"
              aria-label="Article subtitle (optional)"
              maxLength={500}
              className="editor-subtitle mt-2"
            />
            <textarea
              ref={bodyRef}
              value={content}
              onChange={e => setContent(e.target.value)}
              placeholder="Tell your story… (Markdown supported)"
              aria-label="Write your story..."
              className="editor-body mt-8"
            />
          </>
        ) : (
          <>
            <h1 className="text-[32px] leading-[40px] sm:text-[42px] sm:leading-[52px] font-bold tracking-[-0.011em] text-ink break-words">
              {title || <span className="text-ink-3">Untitled story</span>}
            </h1>
            {subtitle && <p className="mt-3 text-[22px] leading-7 text-ink-2">{subtitle}</p>}
            {coverImage && <img src={coverImage} alt="" className="mt-10 w-full" />}
            <div className="mt-10">
              <Suspense fallback={<div className="skeleton h-40 w-full" />}>
                <MarkdownBody content={content || '*Nothing to preview yet.*'} />
              </Suspense>
            </div>
          </>
        )}
      </div>

      {/* Publish dialog */}
      {dialogOpen && (
        <div
          className="fixed inset-0 z-[60] bg-page/95 backdrop-blur-sm overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="publish-title"
        >
          <div className="mx-auto max-w-[1040px] px-6 py-10 sm:py-24 relative">
            <button
              type="button"
              onClick={() => !saving && setDialogOpen(false)}
              className="absolute right-6 top-6 icon-btn"
              aria-label="Close"
            >
              <X size={26} strokeWidth={1.5} />
            </button>

            <div className="grid md:grid-cols-2 gap-12 md:gap-16">
              {/* Preview side */}
              <section>
                <h2 className="text-lg font-bold text-ink">Story preview</h2>
                <label
                  className={`mt-4 flex items-center justify-center bg-soft text-ink-2 text-sm text-center cursor-pointer aspect-[16/9] overflow-hidden ${
                    uploading ? 'opacity-60' : ''
                  }`}
                >
                  {coverImage ? (
                    <img src={coverImage} alt="Cover" className="w-full h-full object-cover" />
                  ) : (
                    <span className="flex flex-col items-center gap-2 px-6">
                      <ImagePlus size={28} strokeWidth={1.25} />
                      {uploading
                        ? 'Uploading…'
                        : 'Add a cover image (PNG, JPG, GIF up to 5MB)'}
                    </span>
                  )}
                  <input
                    type="file"
                    className="hidden"
                    accept="image/png, image/jpeg, image/gif"
                    onChange={handleImageUpload}
                    disabled={uploading}
                  />
                </label>
                {coverImage && (
                  <button
                    type="button"
                    onClick={() => setCoverImage('')}
                    className="mt-2 text-[13px] text-ink-2 hover:text-danger"
                  >
                    Remove cover image
                  </button>
                )}
                <p className="mt-6 pb-2 border-b border-line-2 font-bold text-ink break-words">
                  {title}
                </p>
                <p className="mt-3 pb-2 border-b border-line-2 text-sm text-ink-2 break-words">
                  {subtitle || 'No subtitle'}
                </p>
                <p className="mt-4 text-[13px] text-ink-2">
                  Changes here affect how your story appears in public places like the home
                  page and topic pages.
                </p>
              </section>

              {/* Settings side */}
              <section>
                <h2 id="publish-title" className="text-lg text-ink">
                  Publishing to: <span className="font-bold">{username}</span>
                </h2>
                <label htmlFor="story-tags" className="block mt-6 text-sm text-ink-2">
                  Add or change topics (comma-separated, up to 10) so readers know what your
                  story is about.
                </label>
                <input
                  id="story-tags"
                  type="text"
                  value={tags}
                  onChange={e => setTags(e.target.value)}
                  placeholder="javascript, react, tutorial"
                  className="field-box mt-3"
                />
                {tagList.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {tagList.map((t, i) => (
                      <span key={`${t}-${i}`} className="chip chip-sm">
                        {t}
                      </span>
                    ))}
                  </div>
                )}

                {error && <div className="alert alert-error mt-6">{error}</div>}

                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={saving || uploading || !canSave}
                    onClick={() => submit(true)}
                    className="btn btn-accent"
                  >
                    {saving ? 'Saving…' : mode === 'create' ? 'Publish now' : 'Save and publish'}
                  </button>
                  <button
                    type="button"
                    disabled={saving || uploading || !canSave}
                    onClick={() => submit(false)}
                    className="btn btn-ghost"
                  >
                    {mode === 'edit' && initial.published ? 'Unpublish and save as draft' : 'Save as draft'}
                  </button>
                </div>
                <p className="mt-4 text-[13px] text-ink-2">
                  Drafts are only visible to you. You can publish them later from the editor.
                </p>
              </section>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
