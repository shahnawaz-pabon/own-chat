import { isValidElement, type ReactNode } from "react";
import ReactMarkdown, { type Components, type Options } from "react-markdown";
import remarkGfm from "remark-gfm";
import { CodeBlock } from "./CodeBlock";

type PluginList = NonNullable<Options["rehypePlugins"]>;

const SIZES = ["text-2xl", "text-xl", "text-lg", "text-base"];

/** Headings start two levels down, because the page itself already uses the first two. */
function heading(level: 1 | 2 | 3 | 4) {
  const Tag = (["h3", "h4", "h5", "h6"] as const)[level - 1] ?? "h6";
  return function Heading({ children }: { children?: ReactNode }) {
    return <Tag className={`heading ${SIZES[level - 1]}`}>{children}</Tag>;
  };
}

const components: Components = {
  h1: heading(1),
  h2: heading(2),
  h3: heading(3),
  h4: heading(4),
  h5: heading(4),
  h6: heading(4),
  a: ({ href, children }) => (
    <a href={href} target="_blank" rel="noreferrer nofollow">
      {children}
    </a>
  ),
  // Loading a remote image would tell its server about the reader, and could leak chat contents
  // through the address. A link leaves that choice to the user.
  img: ({ src, alt }) =>
    typeof src === "string" && src ? (
      <a href={src} target="_blank" rel="noreferrer nofollow">
        Image: {alt || src}
      </a>
    ) : (
      <span>{alt}</span>
    ),
  pre: ({ children }) => {
    const child = Array.isArray(children) ? children[0] : children;
    if (!isValidElement<{ className?: string; children?: ReactNode }>(child)) {
      return <pre>{children}</pre>;
    }
    const { className, children: code } = child.props;
    const label = /language-(\S+)/.exec(className ?? "")?.[1] ?? "";
    return (
      <CodeBlock label={label} code={typeof code === "string" ? code.replace(/\n$/, "") : ""} />
    );
  },
  table: ({ children }) => (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- lets the keyboard scroll it
    <section className="overflow-x-auto" tabIndex={0} aria-label="Table">
      <table>{children}</table>
    </section>
  ),
};

interface MarkdownBaseProps {
  children: string;
  remarkPlugins?: PluginList;
  rehypePlugins?: PluginList;
}

const NONE: PluginList = [];

/**
 * Renders model output. HTML in the text is shown as text, never parsed, and react-markdown drops
 * links with unsafe protocols such as `javascript:`.
 */
export function MarkdownBase({
  children,
  remarkPlugins = NONE,
  rehypePlugins = NONE,
}: MarkdownBaseProps) {
  return (
    <div className="markdown">
      <ReactMarkdown
        components={components}
        remarkPlugins={[remarkGfm, ...remarkPlugins]}
        rehypePlugins={rehypePlugins}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
