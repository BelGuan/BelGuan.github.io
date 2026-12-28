// The 32x32 pictures in public/desktop, drawn by archive/desktop-art/icons.py
export default function Icon({ name, size = 32 }) {
  return <img className="icon" src={`/desktop/${name}.png`} width={size} height={size} alt="" draggable="false" />
}
