import { mediaUrl } from '@/lib/format';
import type { Block } from '@/lib/types';
// Renders the flexible content blocks of a detail page. Text is always rendered as text (React escapes it); no raw HTML is accepted.
export function BlockRenderer({ blocks }: { blocks: Block[] }) {
  if (!blocks.length) return null;
  return (<div className="dt-blocks">{blocks.map((b, i) => {
    switch (b.type) {
      case 'heading': return b.level === 3 ? <h3 key={i} className="it-h">{b.text}</h3> : <h2 key={i} className="dt-h2">{b.text}</h2>;
      case 'paragraph': return <p key={i}>{b.text}</p>;
      case 'list': { const L = b.ordered ? 'ol' : 'ul'; return <L key={i} className="dt-list">{b.items.map((t, j) => <li key={j}>{t}</li>)}</L>; }
      case 'quote': return <blockquote key={i} className="dt-quote"><p>{b.text}</p>{b.cite && <cite>{b.cite}</cite>}</blockquote>;
      case 'image': return <figure key={i} className="dt-fig"><img src={mediaUrl(b.key)!} alt={b.alt || ''} loading="lazy" />{b.caption && <figcaption className="fig-cap">{b.caption}</figcaption>}</figure>;
      case 'gallery': return <div key={i} className="dt-gallery">{b.images.map((im, j) => <figure key={j} className="dt-fig"><img src={mediaUrl(im.key)!} alt={im.alt || ''} loading="lazy" />{im.caption && <figcaption className="fig-cap">{im.caption}</figcaption>}</figure>)}</div>;
      case 'table': return <div key={i} className="dt-table"><table>{b.head && <thead><tr>{b.head.map((h, j) => <th key={j}>{h}</th>)}</tr></thead>}<tbody>{b.rows.map((r, j) => <tr key={j}>{r.map((c, k) => <td key={k}>{c}</td>)}</tr>)}</tbody></table></div>;
      case 'references': return <section key={i}><h2 className="dt-h2">References</h2><ol className="dt-refs">{b.items.map((t, j) => <li key={j}>{t}</li>)}</ol></section>;
      default: return null;
    }
  })}</div>);
}
