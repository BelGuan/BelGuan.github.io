import Icon from './Icon.jsx'
import Prompt from './Prompt.jsx'
import { about, credits, education, me, projects, roles, sketches } from './content.js'

const Text = ({ children }) =>
  children.startsWith('TODO') ? <mark>{children}</mark> : children

function About() {
  return (
    <div className="note">
      {about.map((p) => (
        <p key={p}>
          <Text>{p}</Text>
        </p>
      ))}
      <p>
        Say hi: <a href={`mailto:${me.email}`}>{me.email}</a>
      </p>
    </div>
  )
}

/* experience.py: one <div> per line of code, indented by `in` levels */
const Line = ({ in: level = 0, children }) => (
  <div className="line" style={{ '--in': level }}>
    {children ?? '\u00a0'}
  </div>
)

const Call = ({ name, fields }) => (
  <>
    <Line in={1}>
      <b>{name}</b>(
    </Line>
    {Object.entries(fields).map(([key, value]) => (
      <Line in={2} key={key}>
        <i>{key}</i>=<q>{value}</q>,
      </Line>
    ))}
    <Line in={1}>),</Line>
  </>
)

function Experience() {
  return (
    <div className="code">
      <Line>
        <s># the résumé has the full version</s>
      </Line>
      <Line>
        <em>from</em> belinda <em>import</em> Role, Degree
      </Line>
      <Line />
      <Line>experience = [</Line>
      {roles.map((r) => (
        <Call key={r.company} name="Role" fields={r} />
      ))}
      <Line>]</Line>
      <Line />
      <Line>education = [</Line>
      <Call name="Degree" fields={education} />
      <Line>]</Line>
    </div>
  )
}

function Projects({ selected, onSelect }) {
  const p = projects.find((x) => x.file === selected) ?? projects[0]
  return (
    <div className="projects">
      <ul aria-label="Project files">
        {projects.map((x) => (
          <li key={x.file}>
            <button aria-pressed={x === p} onClick={() => onSelect(x.file)}>
              <Icon name="projects" size={16} /> {x.file}
            </button>
          </li>
        ))}
      </ul>
      <article aria-live="polite">
        {p.image ? (
          <img src={p.image} alt={p.title} />
        ) : (
          <p className="no-image">
            <mark>TODO: screenshot</mark>
          </p>
        )}
        <h3>{p.title}</h3>
        <p className="quiet">{p.when}</p>
        <p>{p.text}</p>
        <p className="quiet">{p.tools}</p>
        {p.links.map((l) => (
          <a key={l.url} href={l.url} target="_blank" rel="noreferrer">
            {l.label}
          </a>
        ))}
      </article>
    </div>
  )
}

function Sketchbook() {
  if (!sketches.length)
    return (
      <div className="empty">
        {[0, 1, 2, 3].map((n) => (
          <span key={n} />
        ))}
        <p>
          <mark>TODO: 4 to 8 drawings, each with a title and year</mark>
        </p>
      </div>
    )
  return (
    <div className="sketches">
      {sketches.map((s) => (
        <figure key={s.src}>
          <a href={s.src} target="_blank" rel="noreferrer">
            <img src={s.src} alt={s.title} loading="lazy" />
          </a>
          <figcaption>
            {s.title}, {s.year}
          </figcaption>
        </figure>
      ))}
    </div>
  )
}

// The PDF opens in here, so reading it never takes anyone off the site.
function Resume() {
  return (
    <div className="resume">
      <iframe src={`${me.resume}#navpanes=0&view=FitH`} title="Résumé" />
      <a href={me.resume} download>Download the PDF</a>
    </div>
  )
}

function Credits() {
  return (
    <div className="note credits">
      <p>The things in my room are made from real photos, shared by people who let others reuse them. Thank you! The songs on the radio were written for this site.</p>
      <ul>
        {credits.map((c) => (
          <li key={c.source}>
            <b>{c.what}</b>
            <span>
              <a href={c.source} target="_blank" rel="noreferrer">{c.title}</a> by {c.by}
            </span>
            <span className="quiet">
              <a href={c.licenceUrl} target="_blank" rel="noreferrer">{c.licence}</a>, {c.changes}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

// Opened by the credits command or the link on the desk; it has no icon.
export const hidden = {
  credits: { title: 'credits.txt', View: Credits },
}

export const folders = {
  about_me: { title: 'about_me.txt', View: About },
  experience: { title: 'experience.py', View: Experience },
  projects: { title: 'projects', View: Projects },
  sketchbook: { title: 'sketchbook', View: Sketchbook },
  resume: { title: 'resume.pdf', View: Resume },
  prompt: { title: 'command line', View: Prompt },
}

export const label = (name) => ({ resume: 'resume.pdf', prompt: 'command line' }[name] ?? name)
