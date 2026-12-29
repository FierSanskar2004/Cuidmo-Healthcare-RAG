import sanskarImage from '../src/assets/Media/People/ss.jpg'
import premImage from '../src/assets/Media/People/premnk.png'
import './style/info.css'

function MissionIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 3H5a2 2 0 0 0-2 2v4a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2ZM19 3h-4a2 2 0 0 0-2 2v4a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2ZM9 13H5a2 2 0 0 0-2 2v4a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2v-4a2 2 0 0 0-2-2ZM19 13h-4a2 2 0 0 0-2 2v4a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2v-4a2 2 0 0 0-2-2Z" />
    </svg>
  )
}

function VisionIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.2 1 2V17h6v-.3c0-.8.4-1.5 1-2A7 7 0 0 0 12 2Z" />
    </svg>
  )
}

function EffortsIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <ellipse cx="12" cy="5" rx="8" ry="3" />
      <path d="M4 5v6c0 1.66 3.58 3 8 3s8-1.34 8-3V5" />
      <path d="M4 11v6c0 1.66 3.58 3 8 3s8-1.34 8-3v-6" />
    </svg>
  )
}

export default function Info() {
  return (
    <div className="info-page">
      <div className="info-inner">
        <header className="info-head">
          <span className="eyebrow">About the Project</span>
          <h1>Bridging Clinical Data and AI Intelligence</h1>
          <p>
            Learn about the mission, the technology behind Cuìdmo, and the team
            driving clinical document understanding.
          </p>
        </header>

        <section className="team" aria-labelledby="team-heading">
          <h2 id="team-heading" className="sr-only">
            Our team
          </h2>
          <div className="team-grid">
            <article className="team-card">
              <div className="member-photo-wrap">
                <div className="member-photo">
                  <img
                    src={sanskarImage}
                    alt="Sanskar Shrivas"
                  />
                </div>
              </div>
              <h3>Sanskar Shrivas</h3>
              <p className="member-role">Software &amp; AI Engineer</p>
              <span className="member-tag">
                Developer, Mentee &amp; Designer
              </span>
              <div className="member-links">
                <a
                  href="https://www.linkedin.com/in/sanskar-shrivas"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  LinkedIn <span aria-hidden="true">↗</span>
                </a>
                <a
                  href="https://github.com/FierSanskar2004"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  GitHub <span aria-hidden="true">↗</span>
                </a>
              </div>
            </article>

            <article className="team-card">
              <div className="member-photo-wrap">
                <div className="member-photo">
                  <img
                    src={premImage}
                    alt="K Prem Naik"
                  />
                </div>
              </div>
              <h3>K Prem Naik</h3>
              <p className="member-role">Senior Technical Mentor</p>
              <span className="member-tag">
                Advisor &amp; Prototype Supervisor
              </span>
              <div className="member-links">
                <a
                  href="https://www.linkedin.com/in/premkethavath/"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  LinkedIn <span aria-hidden="true">↗</span>
                </a>
              </div>
            </article>
          </div>
        </section>

        <section className="purpose-grid" aria-label="Mission, vision, and efforts">
          <article className="purpose-card">
            <span className="purpose-icon" aria-hidden="true">
              <MissionIcon />
            </span>
            <h2>Mission</h2>
            <p>
              To revolutionize healthcare delivery by simplifying the processing
              and retrieval of clinical reports, giving providers immediate
              access to data and more time with patients.
            </p>
          </article>

          <article className="purpose-card">
            <span className="purpose-icon" aria-hidden="true">
              <VisionIcon />
            </span>
            <h2>Vision</h2>
            <p>
              A clinical workspace where document intelligence is instant,
              secure, and intuitive&mdash;powered by source-grounded AI to
              eliminate administrative search friction.
            </p>
          </article>

          <article className="purpose-card">
            <span className="purpose-icon" aria-hidden="true">
              <EffortsIcon />
            </span>
            <h2>Efforts</h2>
            <p>
              This pipeline uses Retrieval-Augmented Generation (RAG) over
              indexed clinical reports to keep responses grounded and
              verifiable. SQL Explorer uses the LLM only to generate structured
              SQL queries from natural language, while Chat combines document
              retrieval with LLM synthesis to produce its final answer.
            </p>
          </article>
        </section>

        <div className="info-banner">
          <p>
            Built initially as an internship prototype to solve real-world
            document indexing for healthcare providers.
          </p>
          <div className="banner-tags">
            <span>Prototype Phase 2</span>
            <span>FastAPI &amp; React</span>
            <span>defog/sqlcoder</span>
            <span>PostgreSQL</span>
          </div>
        </div>
      </div>
    </div>
  )
}
