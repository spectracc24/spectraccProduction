export function Icon({ n, className = '', brand = false }: { n: string; className?: string; brand?: boolean }) {
  return (<svg className={`ic${brand ? ' brand' : ''}${className ? ' ' + className : ''}`} aria-hidden="true"><use href={`#${brand ? 'b-' : 'i-'}${n.replace(/^i-/, '')}`} /></svg>);
}
