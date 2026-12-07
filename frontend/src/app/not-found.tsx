import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="reading pt-24 pb-24 text-center">
      <p className="text-[13px] tracking-[0.2em] uppercase text-ink-2 mb-4">404</p>
      <h1 className="font-display text-4xl text-ink mb-6">Page not found</h1>
      <p className="text-ink-2 mb-8">
        The story or page may have been removed, or it is a draft only its author can see.
      </p>
      <Link href="/" className="btn btn-dark">
        Back to home
      </Link>
    </div>
  );
}
