import Link from 'next/link';
import { HeroCanvas } from './HeroCanvas';
import { Pathway } from './Pathway';
// Static home content, converted from the original index.html (scripts/html2jsx.py). Text is the owner's; edit here until a Home editor exists.
export function HomeContent() {
  return (<>
      <section className="hero" id="hero">
            <HeroCanvas />
            
            <div className="wrap">
              <div>
                <p className="eyebrow">Geospatial insight for a sustainable future</p>
                <h1>Turning Spatial Insight into Practical Solutions.</h1>
                <p className="lead">Spectra Citra Cendekia helps growing environmental initiatives make better-informed decisions through geospatial services, practical research, and hands-on capacity building.</p>
                <div className="cta">
                  <Link className="btn btn-p" href="/contact">Collaborate with us<svg className="ic">
                      <use href="#i-arrow" />
                    </svg></Link>
                  <Link className="btn btn-o" href="/about">About Spectra CC<svg className="ic">
                      <use href="#i-arrow" />
                    </svg></Link>
                </div>
              </div>
              <ul className="facts">
                <li><svg className="ic">
                    <use href="#i-pin" />
                  </svg><span><b>Registered in Kubu Raya</b>West Kalimantan, Indonesia</span></li>
                <li><svg className="ic">
                    <use href="#i-file" />
                  </svg><span><b>Legal registration</b>AHU-015113.AH.01.30 Year 2025</span></li>
                <li><svg className="ic">
                    <use href="#i-tree" />
                  </svg><span><b>Sector focus</b>Agriculture, Forestry and Other Land Use (AFOLU)</span></li>
              </ul>
            </div>
          </section>
      
          <section className="sec">
            <div className="wrap">
              <div className="sec-h">
                <p className="eyebrow">How we work</p>
                <h2>Three commitments in every collaboration</h2>
                <p>We bring care, clarity, and consistency to every collaboration, adapting our approach to each project’s needs.</p>
              </div>
              <div className="grid3">
                <div className="pillar" style={{ ['--c' as string]: '#17324D' }}><span className="ico"><svg className="ic">
                      <use href="#i-flask" />
                    </svg></span>
                  <h3>Evidence-led</h3>
                  <p>We combine reliable information, sound methods, and clear documentation to deliver work partners can understand and use.</p>
                </div>
                <div className="pillar" style={{ ['--c' as string]: '#168C91' }}><span className="ico"><svg className="ic">
                      <use href="#i-layers" />
                    </svg></span>
                  <h3>Geospatial-focused</h3>
                  <p>We use GIS, remote sensing, and spatial data to make changing landscapes easier to understand.</p>
                </div>
                <div className="pillar" style={{ ['--c' as string]: '#367A55' }}><span className="ico"><svg className="ic">
                      <use href="#i-leaf" />
                    </svg></span>
                  <h3>Sustainability-oriented</h3>
                  <p>Our services and learning programmes help partners make informed choices and support lasting environmental outcomes.
                  </p>
                </div>
              </div>
            </div>
          </section>
      
          <section className="sec band">
            <div className="wrap">
              <div className="sec-h">
                <p className="eyebrow">Services</p>
                <h2>Practical support, applied studies and training</h2>
                <p>Three practice areas work together so that every partner can grow toward independent technical capacity.</p>
              </div>
              <div className="svc">
                <div className="card">
                  <h3><span className="ico"><svg className="ic">
                        <use href="#i-layers" />
                      </svg></span>Geospatial Analysis and Technical Support</h3>
                  <p>Geospatial tools and guidance shaped around your project.</p>
                  <ul>
                    <li><svg className="ic">
                        <use href="#i-db" />
                      </svg><span><b>Geospatial data engineering.</b> QA/QC protocols and spatial database
                        architecture.</span></li>
                    <li><svg className="ic">
                        <use href="#i-target" />
                      </svg><span><b>Spatial decision support.</b> Multi-criteria analysis and decision-support
                        systems.</span></li>
                    <li><svg className="ic">
                        <use href="#i-satellite" />
                      </svg><span><b>Remote sensing.</b> Optical, SAR and high-resolution imagery processing.</span></li>
                    <li><svg className="ic">
                        <use href="#i-model" />
                      </svg><span><b>Spatial modeling and machine learning.</b> Prediction, classification and data
                        fusion.</span></li>
                    <li><svg className="ic">
                        <use href="#i-carbon" />
                      </svg><span><b>Carbon and climate analytics.</b> Carbon stock, emissions baselines and climate
                        risk.</span></li>
                    <li><svg className="ic">
                        <use href="#i-map" />
                      </svg><span><b>Cartography and visualization.</b> Publication-grade maps and atlases.</span></li>
                  </ul>
                </div>
                <div className="card">
                  <h3><span className="ico"><svg className="ic">
                        <use href="#i-flask" />
                      </svg></span>Applied Studies and Assessments</h3>
                  <p>Practical assessments that help clarify project conditions, options, and progress.</p>
                  <ul>
                    <li><svg className="ic">
                        <use href="#i-contour" />
                      </svg><span><b>Environmental baseline assessments.</b> Reference conditions and landscape
                        diagnostics.</span></li>
                    <li><svg className="ic">
                        <use href="#i-file" />
                      </svg><span><b>Technical frameworks and protocols.</b> Methods, assessment frameworks and
                        guidelines.</span></li>
                    <li><svg className="ic">
                        <use href="#i-search" />
                      </svg><span><b>Feasibility and readiness assessment.</b> Project viability and implementation readiness.</span>
                    </li>
                    <li><svg className="ic">
                        <use href="#i-chart" />
                      </svg><span><b>Monitoring, evaluation and performance.</b> Indicators, tracking and impact
                        evaluation.</span></li>
                    <li><svg className="ic">
                        <use href="#i-leaf" />
                      </svg><span><b>Applied environmental research.</b> Building a clearer understanding of environmental conditions and change.</span></li>
                  </ul>
                </div>
                <div className="card">
                  <h3><span className="ico"><svg className="ic">
                        <use href="#i-train" />
                      </svg></span>Training and Institutional Capacity Development</h3>
                  <p>Competency-based programs tailored to each team and its workflows.</p>
                  <ul>
                    <li><svg className="ic">
                        <use href="#i-map" />
                      </svg><span><b>Applied GIS and cartography.</b> Spatial analysis and map production.</span></li>
                    <li><svg className="ic">
                        <use href="#i-satellite" />
                      </svg><span><b>Remote sensing and Earth observation.</b> Forest cover mapping and land-cover
                        change.</span></li>
                    <li><svg className="ic">
                        <use href="#i-db" />
                      </svg><span><b>Geospatial databases and field data.</b> Data organization, collection protocols and
                        QC/QA.</span></li>
                  </ul>
                </div>
              </div>
            </div>
          </section>
      
          <section className="sec">
            <div className="wrap">
              <div className="sec-h">
                <p className="eyebrow">How we work together</p>
                <h2>From a first foundation to collective impact</h2>
                <p>Select a stage to see how Spectra CC works with a partner at that point.</p>
              </div>
              <Pathway />
            </div>
          </section>
      
          <section className="sec band">
            <div className="wrap">
              <div className="sec-h">
                <p className="eyebrow">Why Spectra CC</p>
                <h2>Built for projects that are still growing</h2>
                <p>Many growing environmental initiatives have strong potential but limited access to geospatial tools, practical guidance, and technical support. We help close that gap so teams can plan, deliver, and grow with confidence.</p>
              </div>
              <div className="diff">
                <div><span className="ico"><svg className="ic">
                      <use href="#i-target" />
                    </svg></span>
                  <div>
                    <h3>Foundational focus on growth-stage initiatives</h3>
                    <p>Tools, workflows, and guidance shaped around each initiative rather than one-size-fits-all solutions.</p>
                  </div>
                </div>
                <div><span className="ico"><svg className="ic">
                      <use href="#i-layers" />
                    </svg></span>
                  <div>
                    <h3>Cumulative and aggregated impact</h3>
                    <p>We help growing initiatives strengthen their work and build momentum over time.</p>
                  </div>
                </div>
                <div><span className="ico"><svg className="ic">
                      <use href="#i-check" />
                    </svg></span>
                  <div>
                    <h3>Clear methods and dependable results</h3>
                    <p>Documented processes and traceable results that partners can explain to funders, investors, and other stakeholders.</p>
                  </div>
                </div>
                <div><span className="ico"><svg className="ic">
                      <use href="#i-train" />
                    </svg></span>
                  <div>
                    <h3>Connected services and capacity building</h3>
                    <p>Geospatial support, applied studies, and practical training that help partner teams work more independently.</p>
                  </div>
                </div>
                <div><span className="ico"><svg className="ic">
                      <use href="#i-network" />
                    </svg></span>
                  <div>
                    <h3>Multidisciplinary expert network</h3>
                    <p>Specialists across remote sensing, forest ecology, hydrology, carbon accounting and environmental
                      governance.</p>
                  </div>
                </div>
              </div>
              <div className="callout" style={{ marginTop: '44px' }}>
                <svg className="art" viewBox="0 0 420 300" fill="none" stroke="#2DB1B7" strokeWidth="1.3" aria-hidden="true">
                  <ellipse cx="240" cy="150" rx="190" ry="130" />
                  <ellipse cx="240" cy="150" rx="160" ry="108" />
                  <ellipse cx="240" cy="150" rx="130" ry="88" />
                  <ellipse cx="240" cy="150" rx="100" ry="66" />
                  <ellipse cx="240" cy="150" rx="70" ry="44" />
                  <ellipse cx="240" cy="150" rx="40" ry="24" />
                  <ellipse cx="240" cy="150" rx="14" ry="8" stroke="#fff" />
                </svg>
                <p className="eyebrow">Guiding philosophy</p>
                <h2>Strong Foundations. Lasting Environmental Impact.</h2>
                <p>Lasting environmental progress grows from strong local capabilities. Spectra CC works alongside emerging projects and organizations, strengthening their geospatial practice, practical knowledge, and technical capacity so they can create lasting impact.</p>
              </div>
            </div>
          </section>
      
          <section className="cta-band">
            <div className="wrap">
              <h2>Let’s build the right foundation for your project.</h2><Link className="btn btn-p" href="/contact">Get in touch<svg
                  className="ic">
                  <use href="#i-arrow" />
                </svg></Link>
            </div>
          </section>
  </>);
}
