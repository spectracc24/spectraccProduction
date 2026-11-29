import Link from 'next/link';
import type { ReactNode } from 'react';
import { JumpNav } from './JumpNav';
// Static about content, converted from the original index.html. The team section is passed in (dynamic, from D1).
export function AboutContent({ team }: { team: ReactNode }) {
  return (<>
      <section className="page-head">
            <svg className="art" viewBox="0 0 520 300" fill="none" stroke="#168C91" strokeWidth="1.3" aria-hidden="true">
              <ellipse cx="330" cy="150" rx="200" ry="135" />
              <ellipse cx="330" cy="150" rx="170" ry="113" />
              <ellipse cx="330" cy="150" rx="140" ry="92" />
              <ellipse cx="330" cy="150" rx="110" ry="70" />
              <ellipse cx="330" cy="150" rx="80" ry="48" />
              <ellipse cx="330" cy="150" rx="50" ry="28" />
              <ellipse cx="330" cy="150" rx="20" ry="10" />
            </svg>
            <div className="wrap">
              <p className="eyebrow">About Us</p>
              <h1>Geospatial expertise for environmental progress.</h1>
              <p>Spectra Citra Cendekia brings together multidisciplinary expertise to help environmental initiatives understand places, make informed decisions, and strengthen their technical capabilities.</p>
              <JumpNav />
            </div>
          </section>
      
          <section className="sec" id="about-main">
            <div className="wrap">
              <div className="two">
                <div>
                  <p className="eyebrow">Who we are</p>
                  <h2>Foundations first, independence next</h2>
                  <p>Spectra CC focuses on early and mid-stage environmental projects and growing organizations. We establish
                    strong geospatial capabilities and practical systems that help these initiatives grow independently and contribute to lasting environmental outcomes.</p>
                  <p>Our work focuses on geospatial applications for environmental sustainability, particularly across Agriculture, Forestry, and Other Land Use (AFOLU).</p>
                </div>
                <div className="vision">
                  <p className="eyebrow">Our vision</p>
                  <p>Become a trusted partner for geospatial insight, practical innovation, and environmental sustainability.
                  </p>
                </div>
              </div>
      
              <div className="sec-h" style={{ marginTop: 'clamp(40px,6vw,72px)' }}>
                <p className="eyebrow">Mission</p>
                <h2>What we commit to</h2>
              </div>
              <div className="grid3">
                <div className="pillar" style={{ ['--c' as string]: '#17324D' }}><span className="ico"><svg className="ic">
                      <use href="#i-flask" />
                    </svg></span>
                  <h3>Delivering dependable geospatial work</h3>
                  <p>Providing reliable geospatial analysis and practical technical solutions that support environmental initiatives.</p>
                </div>
                <div className="pillar" style={{ ['--c' as string]: '#168C91' }}><span className="ico"><svg className="ic">
                      <use href="#i-db" />
                    </svg></span>
                  <h3>Sharing knowledge and building capabilities</h3>
                  <p>Practical studies, accessible training, and knowledge sharing—alongside useful workflows and spatial data systems that partner teams can manage.</p>
                </div>
                <div className="pillar" style={{ ['--c' as string]: '#367A55' }}><span className="ico"><svg className="ic">
                      <use href="#i-leaf" />
                    </svg></span>
                  <h3>Empowering independent environmental leadership</h3>
                  <p>Stronger technical foundations and organizational capability, so institutions and emerging practitioners
                    can run credible, independent and sustainable initiatives.</p>
                </div>
              </div>
      
              <div className="sec-h" style={{ marginTop: 'clamp(40px,6vw,72px)' }}>
                <p className="eyebrow">Who we serve</p>
                <h2>Where we choose to work</h2>
              </div>
              <div className="cmpcols">
                <div className="card dim">
                  <h3>Established institutions</h3>
                  <ul>
                    <li><svg className="ic">
                        <use href="#i-check" />
                      </svg>Mature geospatial infrastructure</li>
                    <li><svg className="ic">
                        <use href="#i-check" />
                      </svg>Standardized analytical frameworks</li>
                    <li><svg className="ic">
                        <use href="#i-check" />
                      </svg>Dedicated in-house GIS personnel</li>
                  </ul>
                </div>
                <div className="card">
                  <h3>Early and mid-stage projects (our priority)</h3>
                  <ul>
                    <li><svg className="ic">
                        <use href="#i-check" />
                      </svg>High sustainability potential</li>
                    <li><svg className="ic">
                        <use href="#i-check" />
                      </svg>Limited geospatial tools and technical support</li>
                    <li><svg className="ic">
                        <use href="#i-check" />
                      </svg>Few technical staff to scale credibly</li>
                  </ul>
                </div>
              </div>
      
              <div className="sec-h" style={{ marginTop: 'clamp(40px,6vw,72px)' }}>
                <p className="eyebrow">Core expertise</p>
                <h2>Practice areas</h2>
              </div>
              <ul className="expertise">
                <li><span className="ico"><svg className="ic">
                      <use href="#i-tree" />
                    </svg></span>Forest and land cover, and carbon dynamics</li>
                <li><span className="ico"><svg className="ic">
                      <use href="#i-layers" />
                    </svg></span>Land-use and land-cover change (LULCC)</li>
                <li><span className="ico"><svg className="ic">
                      <use href="#i-leaf" />
                    </svg></span>Ecosystem and biodiversity assessment</li>
                <li><span className="ico"><svg className="ic">
                      <use href="#i-chart" />
                    </svg></span>Environmental monitoring and evaluation</li>
                <li><span className="ico"><svg className="ic">
                      <use href="#i-carbon" />
                    </svg></span>Climate change mitigation</li>
                <li><span className="ico"><svg className="ic">
                      <use href="#i-water" />
                    </svg></span>Nature-based Solutions (NbS)</li>
              </ul>
      
              <div className="sec-h" style={{ marginTop: 'clamp(40px,6vw,72px)' }}>
                <p className="eyebrow">Institutional details</p>
                <h2>Legal and institutional standing</h2>
              </div>
              <div className="tblwrap">
                <table className="tbl">
                  <caption className="sr" style={{ position: 'absolute', left: '-9999px' }}>Institutional and legal details</caption>
                  <tbody>
                    <tr>
                      <th scope="row">Registered legal name</th>
                      <td>Spectra Citra Cendekia</td>
                    </tr>
                    <tr>
                      <th scope="row">Official brand abbreviation</th>
                      <td>Spectra CC</td>
                    </tr>
                    <tr>
                      <th scope="row">Legal status</th>
                      <td>Private Limited Liability Company</td>
                    </tr>
                    <tr>
                      <th scope="row">Legal registration</th>
                      <td>AHU-015113.AH.01.30 Year 2025, Kubu Raya, West Kalimantan, Indonesia</td>
                    </tr>
                    <tr>
                      <th scope="row">Registration authority</th>
                      <td>Ministry of Law, Indonesia</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </section>
      
          <section className="sec band" id="team-section">
            <div className="wrap">
              <div className="sec-h">
                <p className="eyebrow">Our Team</p>
                <h2>People and expertise behind Spectra CC</h2>
                <p>A management team that runs the organization, and a network of experts mobilized for each project. Select a
                  person to read their profile.</p>
              </div>
              {team}
            </div>
          </section>
  </>);
}
