import Link from 'next/link';
import type { ReactNode } from 'react';
// Static contact content, converted from the original index.html. Mail box, details and social cards are dynamic (from D1).
export function ContactContent({ mail, info, find, hasFind }: { mail: ReactNode; info: ReactNode; find: ReactNode; hasFind: boolean }) {
  return (<>
      <section className="page-head">
            <svg className="art" viewBox="0 0 520 300" fill="none" stroke="#168C91" strokeWidth="1.3" aria-hidden="true">
              <circle cx="330" cy="150" r="140" />
              <circle cx="330" cy="150" r="100" />
              <circle cx="330" cy="150" r="60" />
              <circle cx="330" cy="150" r="20" />
            </svg>
            <div className="wrap">
              <p className="eyebrow">Contact</p>
              <h1>Let’s talk about your project.</h1>
              <p>Whether you are starting out or ready to grow, send us a short email and we will help identify the next practical step.</p>
            </div>
          </section>
          <section className="sec">
            <div className="wrap">
              <div className="ct-grid">
                <div className="ct-left">
                  {mail}
                  {info}
                </div>
                <figure className="mapfig">
                    <svg viewBox="0 0 560 300" role="img"
                      aria-label="Map graphic marking the registered office in Kubu Raya, West Kalimantan">
                      <rect width="560" height="300" fill="var(--soft)" />
                      <g stroke="var(--line)" strokeWidth="1">
                        <path d="M0 50H560M0 100H560M0 150H560M0 200H560M0 250H560" />
                        <path d="M70 0V300M140 0V300M210 0V300M280 0V300M350 0V300M420 0V300M490 0V300" />
                      </g>
                      <g fill="none" stroke="var(--teal)" strokeWidth="1.4" opacity=".7">
                        <circle cx="280" cy="150" r="50" strokeDasharray="3 5" />
                        <circle cx="280" cy="150" r="100" strokeDasharray="3 5" />
                        <circle cx="280" cy="150" r="145" strokeDasharray="3 5" />
                      </g>
                      <circle className="ping" cx="280" cy="150" r="22" fill="none" stroke="var(--teal)" strokeWidth="2" />
                      <path d="M280 168s14-12 14-22a14 14 0 0 0-28 0c0 10 14 22 14 22z" fill="var(--head)" />
                      <circle cx="280" cy="146" r="5" fill="var(--bg)" />
                      <g font-family="Inter,sans-serif" fontSize="11" fill="var(--muted)"><text x="76" y="44">00°
                          00′</text><text x="76" y="294">00° 00′</text><text x="494" y="44">00° 00′</text></g>
                      <text x="280" y="196" textAnchor="middle" font-family="Manrope,sans-serif" font-weight="800"
                        fontSize="15" fill="var(--head)">Kubu Raya</text>
                      <text x="280" y="214" textAnchor="middle" font-family="Inter,sans-serif" fontSize="12"
                        fill="var(--muted)">West Kalimantan, Indonesia</text>
                    </svg>
                    <figcaption className="meta" style={{ margin: '8px 0 0' }}>Registered office region. Schematic graphic, not to scale.</figcaption>
                  </figure>
              </div>
      
              <div className="ct-brief">
                <div className="sec-h">
                  <p className="eyebrow">Before you write</p>
                  <h2>A short brief helps us reply with something useful.</h2>
                  <p>There is no form to fill in. Just cover these four points in your email.</p>
                </div>
                <ol className="ct-steps">
                  <li className="ct-step"><span className="ct-n">1</span>
                    <h3>Who you are</h3>
                    <p>Your name, organization and role in the project.</p>
                  </li>
                  <li className="ct-step"><span className="ct-n">2</span>
                    <h3>Your site and goals</h3>
                    <p>Where the project is located and what you want to achieve.</p>
                  </li>
                  <li className="ct-step"><span className="ct-n">3</span>
                    <h3>Services of interest</h3>
                    <p>Geospatial analysis and technical support, applied studies, or training.</p>
                  </li>
                  <li className="ct-step"><span className="ct-n">4</span>
                    <h3>Stage and timing</h3>
                    <p>Early, mid-stage or growing, and any deadline we should know about.</p>
                  </li>
                </ol>
              </div>
            </div>
          </section>
          {hasFind && (<section className="sec band" id="find-us">
            <div className="wrap">
              <div className="sec-h">
                <p className="eyebrow">Find us</p>
                <h2>Follow our work, or collaborate with us directly.</h2>
                <p>Connect with Spectra CC through our official channels.</p>
              </div>
              {find}
            </div>
          </section>)}
  </>);
}
