import { parseFormula, parseInline } from '../../handnote/content';
import { describeFlow, resolveSource } from '../../handnote/renderPage';
import type { Handnote, HandnoteBlock } from '../../handnote/types';

const Inline = ({ text }: { text: string }) =>
  parseInline(text).map(({ text: words, mark }, i) =>
    mark === 'highlight' ? <mark key={i}>{words}</mark> : mark === 'red' ? <strong key={i}>{words}</strong> : words
  );

const Block = ({ block }: { block: HandnoteBlock }) => {
  switch (block.type) {
    case 'text':
      return <p><Inline text={block.text} /></p>;
    case 'note':
      return <aside><Inline text={block.text} /></aside>;
    case 'list': {
      const List = block.ordered ? 'ol' : 'ul';
      return (
        <List>
          {block.items.map((item, i) => (
            <li key={i}><Inline text={item} /></li>
          ))}
        </List>
      );
    }
    case 'code':
      return <pre>{block.code}</pre>;
    case 'formula':
      return (
        <p>
          {parseFormula(block.formula).map(({ text, place }, i) =>
            place === 'up' ? <sup key={i}>{text}</sup> : place === 'down' ? <sub key={i}>{text}</sub> : text
          )}
          {block.meaning && ` (${block.meaning})`}
        </p>
      );
    case 'image':
      return (
        <figure>
          <img src={resolveSource(block.src)} alt={block.alt} loading="lazy" />
          {block.caption && <figcaption>{block.caption}</figcaption>}
        </figure>
      );
    case 'sketch':
      return <p>Drawing: {block.alt}.</p>;
    case 'chart':
      return <p>{block.alt}.</p>;
    case 'flow':
      return <p>{describeFlow(block)}.</p>;
    case 'links':
      return (
        <ul>
          {block.items.map(({ label, href }) => (
            <li key={href}>
              <a href={href} {...(/^https?:/.test(href) ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{label}</a>
            </li>
          ))}
        </ul>
      );
  }
};

/** The whole handnote as ordinary text, from the same content as the book. */
const HandnoteText = ({ note }: { note: Handnote }) => (
  <div className="hn-text">
    {note.pages.map((page, i) => (
      <section key={i}>
        <h3>{page.title}</h3>
        {'scan' in page ? (
          <>
            <img src={resolveSource(page.scan.src)} alt={page.scan.alt} loading="lazy" />
            {page.scan.transcript && <p>{page.scan.transcript}</p>}
          </>
        ) : (
          page.blocks.map((block, k) => <Block key={k} block={block} />)
        )}
      </section>
    ))}
  </div>
);

export default HandnoteText;
