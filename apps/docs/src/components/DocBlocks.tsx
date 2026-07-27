import type { DocBlock } from '../content/types';

export function DocBlocks({ blocks }: { blocks: DocBlock[] }) {
  return (
    <>
      {blocks.map((block, index) => {
        const key = `${block.type}-${index}`;
        if (block.type === 'p') return <p key={key}>{block.text}</p>;
        if (block.type === 'h2') return <h2 key={key}>{block.text}</h2>;
        if (block.type === 'h3') return <h3 key={key}>{block.text}</h3>;
        if (block.type === 'ul') {
          return (
            <ul key={key}>
              {block.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          );
        }
        if (block.type === 'ol') {
          return (
            <ol key={key}>
              {block.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ol>
          );
        }
        if (block.type === 'callout') {
          return (
            <aside key={key} className="docs-callout">
              <strong>{block.title}</strong>
              <p>{block.text}</p>
            </aside>
          );
        }
        if (block.type === 'code') {
          return (
            <figure key={key} className="docs-code">
              {block.title ? <figcaption>{block.title}</figcaption> : null}
              <pre>
                <code>{block.text}</code>
              </pre>
            </figure>
          );
        }
        if (block.type === 'table') {
          return (
            <div key={key} className="docs-table-wrap">
              <table className="docs-table">
                <thead>
                  <tr>
                    {block.headers.map((header) => (
                      <th key={header}>{header}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {block.rows.map((row) => (
                    <tr key={row.join('|')}>
                      {row.map((cell, cellIndex) => (
                        <td key={`${cell}-${cellIndex}`}>{cell}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }
        return (
          <div key={key} className="docs-steps">
            {block.items.map((item, stepIndex) => (
              <article key={item.title} className="docs-step">
                <span className="docs-step__num">{String(stepIndex + 1).padStart(2, '0')}</span>
                <div>
                  <strong>{item.title}</strong>
                  <p>{item.text}</p>
                </div>
              </article>
            ))}
          </div>
        );
      })}
    </>
  );
}
