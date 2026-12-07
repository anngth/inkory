import ReactMarkdown, { type ExtraProps } from 'react-markdown';
import remarkGfm from 'remark-gfm';
// Import the synchronous Prism build directly: the package index also loads
// the async variants, which extend React.PureComponent and crash under RSC.
import SyntaxHighlighter from 'react-syntax-highlighter/dist/esm/prism';

/**
 * Renders article Markdown with the reading typography (.article-body).
 * Server-safe (no hooks, no window): rendered as a server component on the
 * article page, so the highlighter never ships to readers. The editor
 * preview lazy-loads it on the client.
 * Code tokens get class names (useInlineStyles=false); colors live in CSS
 * so light/dark follow prefers-color-scheme.
 * No rehype-raw / custom urlTransform — react-markdown's default URL
 * sanitizing (blocks javascript: links) stays in place.
 */
export default function MarkdownBody({ content }: { content: string }) {
  return (
    <div className="article-body">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          code({
            node: _node,
            className,
            children,
            ...props
          }: React.ComponentPropsWithoutRef<'code'> & ExtraProps) {
            // Fenced blocks with a language get highlighting; others stay <code>
            const match = /language-(\w+)/.exec(className || '');
            return match ? (
              <SyntaxHighlighter
                language={match[1]}
                PreTag="div"
                className="code-block"
                useInlineStyles={false}
              >
                {String(children).replace(/\n$/, '')}
              </SyntaxHighlighter>
            ) : (
              <code className={className} {...props}>
                {children}
              </code>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
