import { Icon } from './Icon';
import { BRAND_KEYS } from './sprite';
type L = Record<string, string | number>;
export function FindGrid({ links }: { links: L[] }) {
  return (<div className="find-grid">{links.map(l => {
    const icon = BRAND_KEYS.includes(String(l.platform)) ? <Icon n={String(l.platform)} brand /> : <Icon n="globe" />;
    const label = String(l.label || l.platform);
    return (<a key={String(l.platform)} className={`find-card${l.featured ? ' featured' : ''}`} href={String(l.url)} target="_blank" rel="noopener noreferrer" aria-label={`${label} (opens in a new tab)`}>
      <span className="find-ico">{icon}</span><span className="find-tx"><b>{label}</b>{l.handle ? <small>{String(l.handle)}</small> : null}{l.description ? <span className="find-d">{String(l.description)}</span> : null}</span>
      <span className="find-cta">{String(l.cta || 'Open')}<Icon n="external" /></span></a>);
  })}</div>);
}
