'use client';
import { useRef, useState } from 'react';
import { Icon } from './Icon';
const STAGES = [
  { t: 'Scientific and Expert Mobilization', i: 'network', d: 'We match partner needs and program objectives with qualified specialists across geospatial science, forestry and other land-use sectors, environmental science and related disciplines.' },
  { t: 'Methodological and Spatial Execution', i: 'layers', d: 'We provide geospatial analysis, technical support, applied research, environmental assessments and tailored technical solutions grounded in scientific methods.' },
  { t: 'Decision-Ready Project Quality', i: 'check', d: 'We strengthen scientific rigor and technical reliability, so that decisions rest on evidence a donor, investor or regulator can check.' },
  { t: 'Institutional Technical Independence', i: 'db', d: 'We build internal competencies through knowledge transfer, standardized workflows, institutional procedures, spatial data infrastructure and applied analytical skills.' },
  { t: 'Sectoral Leadership and Collective Impact', i: 'globe', d: 'We contribute to a growing network of capable practitioners and institutions that together advance environmental sustainability.' }
];
export function Pathway() {
  const [cur, setCur] = useState(0), btns = useRef<(HTMLButtonElement | null)[]>([]);
  const go = (i: number, focus?: boolean) => { setCur(i); if (focus) setTimeout(() => btns.current[i]?.focus(), 0); };
  const s = STAGES[cur];
  return (<>
    <div className="stages" role="tablist" aria-label="Five-stage pathway">{STAGES.map((st, i) => (
      <button key={st.t} ref={el => { btns.current[i] = el; }} className="stg" role="tab" aria-selected={i === cur} tabIndex={i === cur ? 0 : -1} onClick={() => go(i)}
        onKeyDown={e => { if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); go((i + 1) % STAGES.length, true); } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); go((i + STAGES.length - 1) % STAGES.length, true); } }}>
        <span className="n">{i + 1}</span><b>{st.t}</b></button>))}</div>
    <div className="stage-detail" role="tabpanel" aria-live="polite"><Icon n={s.i} /><div><h3>Stage {cur + 1}, {s.t}</h3><p>{s.d}</p></div></div>
  </>);
}
