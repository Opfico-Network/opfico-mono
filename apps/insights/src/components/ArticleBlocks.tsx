import type { InsightBlock } from '../content/types';

export function ArticleBlocks({ blocks }: { blocks: InsightBlock[] }) {
  return (
    <>
      {blocks.map((block, index) => {
        const key = `${block.type}-${index}`;
        if (block.type === 'p') return <p key={key}>{block.text}</p>;
        if (block.type === 'h2') return <h2 key={key}>{block.text}</h2>;
        if (block.type === 'ul') {
          return (
            <ul key={key}>
              {block.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          );
        }
        if (block.type === 'quote') {
          return (
            <blockquote key={key} className="insights-quote">
              <p>{block.text}</p>
              {block.cite ? <cite>{block.cite}</cite> : null}
            </blockquote>
          );
        }
        return (
          <aside key={key} className="insights-callout">
            <strong>{block.title}</strong>
            <p>{block.text}</p>
          </aside>
        );
      })}
    </>
  );
}
