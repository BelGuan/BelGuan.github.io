import { cutouts } from './content.js'

// Stand-ins, cut from flat paper shapes. Each one disappears as soon as its
// photo is listed under `cutouts` in content.js.
const PAPER = {
  computer: (
    <svg viewBox="0 0 360 360">
      <path fill="#cdb9a5" d="M70 268h220l22 46H48z" />
      <path fillRule="evenodd" fill="#f1e5d3" d="M62 36v176h236V36zM34 0h292a16 16 0 0 1 16 16v250a16 16 0 0 1-16 16H34a16 16 0 0 1-16-16V16A16 16 0 0 1 34 0z" />
      <path fill="#dccbb8" d="M326 0a16 16 0 0 1 16 16v250a16 16 0 0 1-16 16H34a16 16 0 0 1-16-14h296a12 12 0 0 0 12-12z" />
      <path fillRule="evenodd" fill="#2a2440" d="M66 26h228a16 16 0 0 1 16 16v164a16 16 0 0 1-16 16H66a16 16 0 0 1-16-16V42a16 16 0 0 1 16-16zM62 36v176h236V36z" />
      <path fill="#2a2440" d="M212 246h74v7h-74z" />
      <path fill="#d4493f" d="M52 244h16v10H52z" />
      <path fill="#f1e5d3" d="M22 314h316l22 38H0z" />
      <path fill="#cdb9a5" d="M0 352h360v8H0zM37 321h286l3 6H34zM31 332h298l3 6H28zM86 343h188l2 5H84z" />
    </svg>
  ),
  about_me: (
    <svg viewBox="0 0 120 146">
      <path fill="#fffaf1" d="M4 12l110-6 6 130-110 6z" />
      <path fill="#fbdc9f" d="M13 21l92-5 4 90-92 5z" />
      <path fill="#2a2440" d="M36 109c-2-24 9-35 27-36s31 9 32 33zM42 56c-1-18 7-27 19-28s21 8 22 26c0 13-9 23-20 23S42 69 42 56z" />
      <path fill="#d4493f" opacity=".85" d="M40 2l38-2 1 15-38 2z" />
    </svg>
  ),
  experience: (
    <svg viewBox="0 0 180 96">
      <path fill="#2a2440" d="M38 6h136l-22 86H0z" />
      <path fill="#fffaf1" d="M40 2h136l-22 84H4z" />
      <path fill="#47487c" d="M40 0h136l-22 84H4z" />
      <path fill="#fffaf1" d="M78 22h62l-6 24H72z" />
      <path fill="none" stroke="#fffaf1" strokeWidth="4" strokeLinecap="round" d="M32 10l13 3M28 22l13 3M24 34l13 3M20 46l13 3M16 58l13 3M12 70l13 3" />
    </svg>
  ),
  projects: (
    <svg viewBox="0 0 150 120">
      <path fill="#2a2440" d="M52 6l84 10-10 84-84-10z" />
      <path fill="#fbdc9f" d="M18 22l84-8 8 84-84 8z" />
      <path fill="#fffaf1" d="M34 21l52-5 3 30-52 5z" />
      <path fill="#d4493f" d="M34 40h86v78H34z" />
      <path fill="#fffaf1" d="M48 76h58v42H48zM56 40h44v24H56z" />
      <path fill="#2a2440" d="M84 44h9v16h-9zM56 88h42v4H56zM56 99h30v4H56z" />
    </svg>
  ),
  sketchbook: (
    <svg viewBox="0 0 150 200">
      <path fill="#fffaf1" d="M14 6h126v188H14z" />
      <path fill="#2a2440" d="M6 2h126a6 6 0 0 1 6 6v182a6 6 0 0 1-6 6H6z" />
      <path fill="#47487c" d="M6 2h14v194H6z" />
      <path fill="#fbdc9f" d="M46 40h64v44H46z" />
      <path fill="#d4493f" d="M118 2h8v194h-8z" />
      <path fill="#e59a9c" d="M134 30h12v120h-12z" />
      <path fill="#fffaf1" d="M134 30l6-18 6 18z" />
    </svg>
  ),
  resume: (
    <svg viewBox="0 0 170 84">
      <path fill="#fffaf1" d="M28 0h124l18 84H0z" />
      <path fill="#2a2440" d="M46 12h50l1 7H44zM42 28h88l1 4H41zM39 39h94l1 4H38zM36 50h100l1 4H35zM33 61h70l1 4H32z" />
    </svg>
  ),
}

export default function Cutout({ name }) {
  return (
    <span className={`cutout cutout-${name}`}>
      {cutouts[name] ? <img src={cutouts[name]} alt="" draggable="false" /> : PAPER[name]}
    </span>
  )
}
