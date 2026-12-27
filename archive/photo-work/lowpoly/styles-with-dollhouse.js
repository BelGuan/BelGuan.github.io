const base = {
  wall: '#e9d3bd', wall2: '#dfc4ac', trim: '#f6ead9', floor: '#b98359', floor2: '#ad7950', rug: '#c96f5b', rug2: '#ecc79c',
  wood: '#a8683d', wood2: '#8a5230', wood3: '#c48b58', cork: '#c99763', metal: '#a29a96', dark: '#3a3140',
  mac: '#e6d8c0', mac2: '#cdbca2', cream: '#f0e3cb', amber: '#f2a64b', coral: '#d8604f', blue: '#5b7fa0', mustard: '#e3ae48',
  leaf: '#5d8f5a', leaf2: '#3f7358', leaf3: '#86ab62', stem: '#6d8f56', pot1: '#c9805c', pot2: '#cfd3c4', pot3: '#5c6f86',
  mug: '#f3e7d6', coffee: '#5a3826', lamp: '#f7efe2', bulb: '#ffd28a', curtain: '#d98c78', warm: '#ffb066',
}

export const styles = [
  {
    name: 'lowpoly', title: 'Low poly',
    text: 'A tiny 3D room you look into, like a dollhouse. Every shape is made of flat facets. Move your mouse over it and it turns.',
    diorama: true, window: true, film: true, lamp: 85, bulbs: 2.2, screen: 1.3,
    sky: ['#f7b38a', '#ffe2b0', '#c98b86'],
    colors: { ...base, back: '#f2c9ae', wall: '#eec9ae', wall2: '#e2b49c', leaf: '#5f9e62', leaf2: '#3e7f66', leaf3: '#93b85f' },
    lights: { sky: ['#ffe9dc', '#b98a92', 1.5], sun: ['#ffd9b0', 2.6, [16, 24, 22]], soft: 7 },
  },
  {
    name: 'pixel', title: 'Pixel art',
    text: 'Chunky square pixels and only 36 colours, like a cosy old computer game. It suits the Macintosh and the pixel lettering you already have.',
    smooth: true, film: true, lamp: 62, bulbs: 2.5, screen: 1.5,
    colors: { ...base, wall: '#b98a86', leaf: '#4f9360', leaf2: '#2f6e5c', leaf3: '#8fb35c' },
    lights: { sky: ['#a99ad8', '#5b3f66', 1.25], sun: ['#c9b8ff', 0.5, [10, 16, 20]] },
    palette: ['#1a1428', '#2a2040', '#3d2c55', '#573a68', '#774c76', '#9a6480', '#bd8088', '#d9a294', '#efc7aa', '#fbe8c8', '#fffaf0',
      '#35201f', '#54302a', '#7a4530', '#a0603a', '#c5824a', '#e0a45c', '#f3c878', '#ffe59e', '#7c2f3e', '#ab4247', '#d6604f', '#ec8c6a',
      '#17302f', '#214a42', '#2f6b4f', '#4c8c56', '#7dae5c', '#b3cd78', '#24375c', '#365a80', '#5686a3', '#8fb9c2', '#8c8494', '#625a72', '#c3b6b8'],
  },
  {
    name: 'lofi', title: 'Lofi',
    text: 'Like the picture on a lofi study playlist: painted brush marks, a dusky plum room, one warm lamp and the city outside the window. It matches your radio.',
    smooth: true, window: true, film: true, lamp: 70, bulbs: 4, screen: 1.7,
    sky: ['#2b2a5c', '#d9808a', '#2a2348', true],
    colors: { ...base, wall: '#8d7596', trim: '#a98f9c', wood: '#9a5c46', wood2: '#6f4040', wood3: '#ab7058', cork: '#b27f63', leaf: '#4d8270', leaf2: '#32625f', leaf3: '#78a070', curtain: '#a4586b' },
    lights: { sky: ['#7d7fd0', '#5a3a68', 1.75], sun: ['#9d98ff', 0.8, [-14, 14, 16]] },
  },
  {
    name: 'cartoon', title: 'Cartoon',
    text: 'Bright daytime colours, flat shading and thick wobbly ink lines, like a frame from an animated show. The happiest and easiest to read.',
    smooth: true, window: true, toon: [150, 205, 255], ink: '#2b2038',
    sky: ['#79c9e8', '#d6f1ee', '#f2b48c'],
    colors: { ...base, wall: '#ffdc9a', trim: '#fff6e4', wood: '#d98a4e', wood2: '#a85f3c', wood3: '#eeb06c', cork: '#e5b173', metal: '#b9b4c4', dark: '#4a3f5c', mac: '#fbefd6', mac2: '#e2cfb0', leaf: '#58b368', leaf2: '#2f9070', leaf3: '#a2cf5a', coral: '#f0695a', blue: '#5a9bd0', mustard: '#ffc44a', pot1: '#ee8b5e', pot2: '#8fd0c8', pot3: '#7b83c9', curtain: '#f28a7c', lamp: '#fffaf0', cream: '#fff1d4' },
    lights: { sky: ['#ffffff', '#ffe2cc', 1.5], sun: ['#fff4e0', 1.9, [-10, 17, 20]], soft: 1 },
  },
  {
    name: 'mac', title: 'One-bit Mac',
    text: 'My first extra idea. Only two colours and dot patterns, exactly how a real Macintosh Plus drew pictures. The room and the computer would become one world.',
    smooth: true, film: true, lamp: 48, bulbs: 3, screen: 1.5, ink: '#241d38', sheet: '#fbf1dd',
    colors: { ...base, wall: '#cdbdb0', dark: '#1d1826', wood: '#8a5a3a', wood2: '#54321f', cork: '#8d7050', mac: '#fff6e4', leaf: '#4b7a4c', leaf2: '#2a4c3a', leaf3: '#9dbb7c' },
    lights: { sky: ['#ffffff', '#8a8090', 1.35], sun: ['#ffffff', 1.1, [-8, 16, 20]], soft: 2 },
  },
  {
    name: 'pencil', title: 'Coloured pencil',
    text: 'My second extra idea. A picture-book page: paper grain, pencil strokes, lines drawn over twice. It would sit best next to your own drawings.',
    smooth: true, window: true, ink: '#4a3b48', sheet: '#fbf4e6',
    sky: ['#a9d3df', '#f7ead0', '#e2b29c'],
    colors: { ...base, wall: '#f6dfc4', trim: '#fdf5e6', wood: '#cf9562', wood2: '#a8704a', wood3: '#dfb07c', cork: '#dcb585', metal: '#b7b2b4', dark: '#5c4f62', leaf: '#7bab72', leaf2: '#578a72', leaf3: '#acc67c', coral: '#e27f6c', blue: '#7ba3c0', mustard: '#efc46a', pot1: '#dc9a76', pot2: '#b9d3c8', pot3: '#8b97bd', curtain: '#eaa595' },
    lights: { sky: ['#ffffff', '#f3d9c8', 1.9], sun: ['#fff1dc', 1.7, [-10, 16, 20]], soft: 5 },
  },
]
