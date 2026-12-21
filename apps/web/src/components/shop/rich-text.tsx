import Markdown from 'react-markdown';

/**
 * A product description with bullets, bold and italics. Only those few elements are allowed, so
 * headings, links, pictures and raw HTML typed into the text can never reach the page.
 */
export function RichText({ children }: { children: string }) {
  return (
    <div className="flex flex-col gap-2">
      <Markdown
        allowedElements={['p', 'strong', 'em', 'ul', 'ol', 'li', 'br']}
        unwrapDisallowed
        components={{
          ul: ({ children: items }) => <ul className="list-disc space-y-1 pl-6">{items}</ul>,
          ol: ({ children: items }) => <ol className="list-decimal space-y-1 pl-6">{items}</ol>,
        }}
      >
        {children}
      </Markdown>
    </div>
  );
}
