// Turns the 3D room into a picture in one art style.
import * as THREE from 'three'

const frag = /* glsl */ `
precision highp float;
uniform sampler2D tColor, tNormal, tId, tDepth;
uniform vec2 res;        // size of the input pictures, in pixels
uniform vec3 pal[40];
uniform int palN;
uniform vec3 ink, sheet;
uniform float unit;      // one "drawing pixel", so lines keep their weight at any size
varying vec2 vUv;

float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);
}
float fbm(vec2 p){ return noise(p)*.5 + noise(p*2.1)*.27 + noise(p*4.3)*.15 + noise(p*8.7)*.08; }
vec3 srgb(vec3 c){ c = clamp(c, 0., 1.); return mix(c*12.92, 1.055*pow(c, vec3(1./2.4)) - .055, step(.0031308, c)); }
vec3 film(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14), 0., 1.); }
float lum(vec3 c){ return dot(c, vec3(.3, .59, .11)); }
float far(vec2 uv){ float d = texture2D(tDepth, uv).r; return 2.*200.*1. / (201. - (2.*d-1.)*199.); }

vec3 color(vec2 uv){
#if FILM
  return srgb(film(texture2D(tColor, uv).rgb));
#else
  return srgb(texture2D(tColor, uv).rgb);
#endif
}

// x: outline between two objects, y: fold inside one object
vec2 edges(vec2 uv, float w){
  vec2 e = vec2(0.), px = w / res;
  vec3 id = texture2D(tId, uv).rgb, n = texture2D(tNormal, uv).rgb;
  for (int i = 0; i < 8; i++) {
    float a = float(i) * .7854;
    vec2 q = uv + vec2(cos(a), sin(a)) * px;
    e.x = max(e.x, step(.012, distance(id, texture2D(tId, q).rgb)));
    e.y = max(e.y, smoothstep(.25, .5, distance(n, texture2D(tNormal, q).rgb)));
  }
  return e;
}

// Averages the calmest patch around each point, which leaves brush-like shapes
vec3 paint(vec2 uv, float r){
  vec3 best = vec3(0.); float low = 1e9;
  float turn = fbm(uv * res / unit / 26.) * 3.;
  mat2 m = mat2(cos(turn), sin(turn), -sin(turn), cos(turn));
  for (int k = 0; k < 4; k++) {
    vec2 s = vec2(k == 0 || k == 3 ? -1. : 1., k < 2 ? -1. : 1.);
    vec3 a = vec3(0.), b = vec3(0.);
    for (int i = 0; i < 4; i++) for (int j = 0; j < 4; j++) {
      vec3 c = color(uv + m * (s * vec2(i, j)) * r / 3. / res);
      a += c; b += c*c;
    }
    a /= 16.; b = abs(b/16. - a*a);
    float v = b.r + b.g + b.b;
    if (v < low) { low = v; best = a; }
  }
  return best;
}

float bayer(vec2 p){
  vec2 q = mod(floor(p), 4.); int i = int(q.x + q.y*4.);
  int m[16] = int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);
  return (float(m[i]) + .5) / 16.;
}
vec3 toLab(vec3 c){ // OKLab, so "closest colour" matches what an eye would pick
  c = pow(c, vec3(2.2));
  vec3 l = pow(mat3(.4122,.2119,.0883,.5363,.6807,.2817,.0514,.1074,.6300) * c, vec3(1./3.));
  return mat3(.2105,1.978,.0259,.7936,-2.4286,.7828,-.0041,.4506,-.8087) * l;
}

void main(){
  vec2 uv = vUv, p = uv * res / unit;
  vec3 c;

#if MODE == 0 // low poly
  c = color(uv);
  c += (hash(p) - .5) * .012;

#elif MODE == 1 // pixel art: the input is already tiny, one texel per pixel
  c = texture2D(tColor, uv).rgb;
  c = srgb(film(c));
  vec2 px = 1. / res;
  vec3 id = texture2D(tId, uv).rgb;
  float d = far(uv), rim = 0., lit = 0.;
  for (int i = 0; i < 4; i++) {
    vec2 o = i==0 ? vec2(1,0) : i==1 ? vec2(-1,0) : i==2 ? vec2(0,1) : vec2(0,-1);
    if (distance(id, texture2D(tId, uv + o*px).rgb) > .012) {
      float dd = far(uv + o*px) - d;
      if (dd < -.12) rim = 1.;                 // something in front: dark line behind it
      else if (dd > .12 && i == 2) lit = 1.;   // top edge catches the light
    }
  }
  c = mix(c, c * vec3(.42, .36, .5), rim);
  c = mix(c, min(c * 1.28 + .03, 1.), lit * (1. - rim));
  c += (bayer(p) - .5) * .055;
  vec3 lab = toLab(clamp(c, 0., 1.)); float low = 1e9;
  for (int i = 0; i < 40; i++) {
    if (i >= palN) break;
    vec3 t = toLab(pal[i]) - lab; t.yz *= 1.5;
    float e = dot(t, t);
    if (e < low) { low = e; c = pal[i]; }
  }

#elif MODE == 2 // lofi: painted, dusky, glowing
  vec2 w = (vec2(noise(p/9.), noise(p/9. + 40.)) - .5) * 2.2 * unit / res;
  c = paint(uv + w, 5.5 * unit);
  vec2 e = edges(uv + w, .8 * unit);
  float line = max(e.x, e.y * .5) * (.45 + .45 * noise(p / 22.));
  c = mix(c, c * vec3(.36, .28, .42), line);
  vec3 g = vec3(0.);
  for (int i = 0; i < 40; i++) {
    float a = float(i) * 2.4, r = sqrt(float(i) / 40.) * 46. * unit;
    g += max(texture2D(tColor, uv + vec2(cos(a), sin(a)) * r / res).rgb - .85, 0.);
  }
  c += min(g / 40., .6) * vec3(1., .62, .34) * .55;
  c = mix(c, vec3(.30, .20, .38), .10);
  c *= .93 + .14 * fbm(p / vec2(3., 5.));
  c += (hash(p + 7.) - .5) * .05;

#elif MODE == 3 // cartoon: flat colour, thick wobbly ink
  vec2 w = (vec2(noise(p/14.), noise(p/14. + 40.)) - .5) * 3.4 * unit / res;
  c = color(uv + w * .4);
  float thick = (1.15 + 1.1 * noise(p / 30. + 9.)) * unit;
  vec2 e = edges(uv + w, thick);
  float inner = edges(uv + w, thick * .4).y * .75;
  c = mix(c, ink, max(e.x, inner));

#elif MODE == 4 // 1-bit, like the real Macintosh
  c = color(uv);
  float l = pow(lum(c), .92) * 1.12 - .04;
  vec2 e = edges(uv, .75 * unit);
  float on = step(bayer(p), l);
  on = max(e.x, e.y) > .5 ? (l < .2 ? 1. : 0.) : on;
  c = mix(ink, sheet, on);

#elif MODE == 5 // coloured pencil on paper
  vec2 w = (vec2(fbm(p/16.), fbm(p/16. + 40.)) - .5) * 5. * unit / res;
  vec2 w2 = (vec2(fbm(p/12. + 80.), fbm(p/12. + 120.)) - .5) * 6. * unit / res;
  c = paint(uv + w, 2.5 * unit);
  float l = lum(c);
  float tooth = fbm(p / 1.6);
  // strokes follow one hand direction, and press harder in the shade
  vec2 q = mat2(.78, .62, -.62, .78) * p;
  q.y += (noise(q / 40.) - .5) * 14.;
  float hatch = noise(vec2(q.x / 34., q.y / 1.9)) * .6 + noise(vec2(q.x / 18. + 50., q.y / 3.1)) * .4;
  float press = smoothstep(.2, .72, mix(1.12, .62, l) - hatch * .42 - tooth * .26 + .1);
  vec3 lead = mix(vec3(l), c, 1.32) * .97;
  c = mix(sheet, lead, .38 + .62 * press);
  float line = max(edges(uv + w, .7 * unit).x, edges(uv + w, .6 * unit).y * .55);
  float again = edges(uv + w2, .5 * unit).x * .4;
  c = mix(c, ink, max(line * (.55 + .5 * tooth), again) * .85);
  vec2 b = min(uv, 1. - uv) * res / unit + (fbm(p / 9.) - .5) * 16.;
  c = mix(sheet, c, smoothstep(12., 18., min(b.x, b.y)));
  c *= .965 + .07 * tooth;
#endif
  gl_FragColor = vec4(clamp(c, 0., 1.), 1.);
}`

export const MODES = { lowpoly: 0, pixel: 1, lofi: 2, cartoon: 3, mac: 4, pencil: 5 }

export class Painter {
  constructor() {
    this.renderer = new THREE.WebGLRenderer({ preserveDrawingBuffer: true, antialias: false })
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap
    const rt = (o) => new THREE.WebGLRenderTarget(4, 4, o)
    this.color = rt({ type: THREE.HalfFloatType, samples: 4 })
    this.pixels = rt({ type: THREE.HalfFloatType, samples: 4, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })
    const near = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }
    this.normal = rt(near)
    this.id = rt({ ...near, depthTexture: new THREE.DepthTexture(4, 4) })
    this.normals = new THREE.MeshNormalMaterial({ side: THREE.DoubleSide })
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2))
    this.flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
    this.mats = {}
  }

  material(style) {
    return (this.mats[style.name] ??= new THREE.ShaderMaterial({
      defines: { MODE: MODES[style.name], FILM: style.film ? 1 : 0 },
      uniforms: {
        tColor: { value: null }, tNormal: { value: null }, tId: { value: null }, tDepth: { value: null },
        res: { value: new THREE.Vector2() }, unit: { value: 1 },
        pal: { value: Array.from({ length: 40 }, (_, i) => new THREE.Vector3(...hex(style.palette?.[i] ?? '#000000'))) },
        palN: { value: style.palette?.length ?? 0 },
        ink: { value: new THREE.Vector3(...hex(style.ink ?? '#2a2440')) },
        sheet: { value: new THREE.Vector3(...hex(style.sheet ?? '#fffaf1')) },
      },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: frag,
      depthTest: false,
    }))
  }

  // w and h are the size on the page; returns the canvas
  draw(style, room, camera, w, h, scale) {
    const r = this.renderer
    const small = style.name === 'pixel'
    // Lines and grain are designed at 1000 wide
    const [rw, rh] = small ? [384, Math.round((384 * h) / w)] : [Math.round(w * scale), Math.round(h * scale)]
    r.setPixelRatio(1)
    r.setSize(rw, rh, false)
    const color = small ? this.pixels : this.color
    for (const t of [color, this.normal, this.id]) t.setSize(rw, rh)

    r.setRenderTarget(color)
    r.render(room.scene, camera)
    const back = room.scene.background
    room.scene.background = null
    room.scene.overrideMaterial = this.normals
    r.setRenderTarget(this.normal)
    r.render(room.scene, camera)
    room.scene.overrideMaterial = null
    const keep = []
    for (const [mesh, m] of room.ids) keep.push(mesh.material), (mesh.material = m)
    r.setRenderTarget(this.id)
    r.render(room.scene, camera)
    let i = 0
    for (const [mesh] of room.ids) mesh.material = keep[i++]
    room.scene.background = back

    const m = this.material(style)
    m.uniforms.tColor.value = color.texture
    m.uniforms.tNormal.value = this.normal.texture
    m.uniforms.tId.value = this.id.texture
    m.uniforms.tDepth.value = this.id.depthTexture
    m.uniforms.res.value.set(rw, rh)
    m.uniforms.unit.value = small ? 1 : style.name === 'mac' ? Math.max(1, Math.round(rw / 640)) : rw / 1000
    this.quad.material = m
    r.setRenderTarget(null)
    r.render(this.quad, this.flat)
    return r.domElement
  }
}

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
