// Read-only star rating (supports fractions, e.g. 4.3). Purely visual: the text label carries the meaning for screen readers.
export function Stars({ value, label }: { value: number; label?: string }) {
  const v = Math.max(0, Math.min(5, value || 0));
  return (<span className="rv-stars" role="img" aria-label={label ?? `${v.toFixed(1)} out of 5 stars`}>
    <span className="rv-stars-bg" aria-hidden="true">★★★★★</span>
    <span className="rv-stars-fg" aria-hidden="true" style={{ width: `${(v / 5) * 100}%` }}>★★★★★</span>
  </span>);
}
