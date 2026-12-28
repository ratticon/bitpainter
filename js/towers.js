// The data towers: three title screens of text towers on a circuit board, on desktops and on phones. A small ray tracer in WebGL2 draws them live
// at art resolution (640 x 400, or 384 wide on a phone) and brings them down to the title screens' greens. js/startup.js and js/phonetitles.js show them.
'use strict';

const BP_TOWERS = (() => {
const KINDS = ['avenue', 'city', 'paint'], NAMES = KINDS.map(k => 'towers-' + k), RAMP = ['000000', '031a05', '05300a', '074a0e', '096a12', '0a8c14', '07b80c', '04ec04', '6cff58', 'beffaa', 'ffffff'];
const B = ['###....', '.##....', '.##....', '.####..', '.##.##.', '.##..##', '.##..##', '.##..##', '.##..##', '.#####.'];     // the b of the icon
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = t => 1 - (1 - clamp(t)) ** 3;
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function rng(s) { return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const decode = b64 => Uint8Array.from(atob(b64), c => c.charCodeAt(0));
const CODES = Object.fromEntries(uniMap('IBM CGA 8x8')), F8 = decode(BP_FONTS['IBM CGA 8x8'].data), F16 = decode(BP_FONTS['IBM VGA 8x16'].data);
const glyph = (ctx, code, x, y) => { for (let r = 0; r < 8; r++) for (let b = 0; b < 8; b++) if (F8[code * 8 + r] & (128 >> b)) ctx.fillRect(x + b, y + r, 1, 1); };
const text = (ctx, s, x, y, color) => { ctx.fillStyle = color; [...s].forEach((c, i) => { if (c !== ' ' && CODES[c] != null) glyph(ctx, CODES[c], x + i * 8, y); }); };

const VERT = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;
const SCENE = mode => `#version 300 es
#define uMode ${mode}
precision highp float; precision highp int; precision highp sampler2D;
uniform vec2 uS, uHW; uniform float uT, uF, uQ, uFog, uDot, uDotY; uniform vec3 uRo, uMono; uniform float uMonoZ; uniform mat3 uCam; uniform vec2 uC, uFade; uniform vec4 uClear;
uniform sampler2D uText, uFloor, uPaint; out vec4 o;
const int B[10] = int[10](112, 48, 48, 60, 54, 51, 51, 51, 51, 62);
bool inB(ivec2 d){ return d.x >= 0 && d.x < 7 && d.y >= 0 && d.y < 10 && ((B[d.y] >> (6 - d.x)) & 1) == 1; }
float R(ivec2 p, int s){ uint n = uint(p.x * 73856093) ^ uint(p.y * 19349663) ^ uint(s * 83492791); n = (n ^ 61u) ^ (n >> 16); n *= 9u; n ^= n >> 4; n *= 0x27d4eb2du; n ^= n >> 15; return float(n & 0xffffu) / 65535.; }
float ez(float t){ t = 1. - clamp(t, 0., 1.); return 1. - t * t * t; }
bool isB(ivec2 c){ return uMode == 1 && inB(ivec2(c.x + 3, 9 - c.y)); }
float height(ivec2 c){
  if (uMode != 1) { int a = abs(c.x); if (a == 0) return 0.; return a == 1 ? 3.4 + 2.6 * R(c, 1) : 4.5 + 4. * R(c, 1); }
  if (isB(c)) { float at = .5 + float(c.y) * .11 + float(c.x + 3) * .07; return max(0., .95 * ez((uT - at) * 1.3) + .07 * sin(uT * 1.7 + float(c.x) * .8 + float(c.y) * .6) * step(at + 1., uT)); }
  if (c.x >= -4 && c.x <= 4 && c.y >= -1 && c.y <= 10) return 0.;
  vec2 w = vec2(c) * uS; if (w.x > uClear.x && w.x < uClear.z && w.y > uClear.y && w.y < uClear.w) return 0.;
  float r = R(c, 2); if (r < .42) return 0.;
  float tall = c.y > 10 || abs(c.x) > 7 ? 1.5 : .45; if (c.y < -1) tall = .3;
  return (.12 + tall * pow(R(c, 3), 2.)) * ez((uT - R(c, 4) * .9) * 1.5);
}
float glyphs(vec2 tx, float lod){ return textureLod(uText, vec2(tx.x / 1024., mod(tx.y, 896.) / 1024.), lod).r; }
float fat(vec2 tx, float lod){ return textureLod(uText, vec2(tx.x / 1024., (896. + mod(tx.y, 128.)) / 1024.), lod).r; }
float rim(vec2 uv, vec2 dim, float px){ vec2 e = min(uv, dim - uv); float d = min(e.x, e.y), w = max(uMode == 1 ? .004 : .012, px * .8); return 1. - smoothstep(w, w + px, d); }
// one side of a tower: text that scrolls, blinks and has light running up it. uv from the lower left corner
float face(vec2 uv, vec2 dim, ivec2 c, int side, float t, float cosA){
  float px = t / uF, lod = max(0., log2(px * uQ / max(cosA, .3)) - .35), a = R(c, 10 + side), b = R(c, 20 + side);
  float scroll = a > .45 ? floor(uT * (2. + 5. * b)) * 8. : 0.;
  vec2 tx = vec2(uv.x, dim.y - uv.y) * uQ + vec2(floor(a * 128.) * 8., floor(b * 100.) * 8. + scroll);
  float g = glyphs(tx, lod); ivec2 ch = ivec2(floor(tx / 8.));
  float hot = lod < 1.6 ? step(.985, R(ivec2(ch.x >> 2, ch.y), int(uT * 3.))) : 0.;
  float run = fract(uv.y / 5. - uT * .22 + a * 3.); run = smoothstep(.9, 1., run);
  float on = uMode == 1 ? 1. : mix(.12, 1., step(.15 + R(c, 5) * 1.1, uT) * (uT < 1.6 ? step(.25, R(c, 60 + int(uT * 20.))) : 1.));
  float base = .45 + .4 * b + .3 * run + .5 * hot;
  return on * (g * base + .035 + .05 * run + (uMode == 1 ? .3 : .55) * rim(uv, dim, px) + .22 * exp(-uv.y * 5.));
}
float mono(vec3 p, vec3 n, float t){                                 // the one that stands in the middle of the avenue
  float px = t / uF; vec2 dim = vec2(2. * uMono.x, uMono.y);
  bool end = abs(n.x) > .5;
#if uMode == 0
  if (end) return .1 * exp(-p.y) + .5 * rim(vec2(p.z - uMonoZ, p.y), vec2(2. * uMono.z, uMono.y), px);
#else
  float g = face(end ? vec2(p.z - uMonoZ, p.y) : vec2(p.x + uMono.x, p.y), vec2(2. * (end ? uMono.z : uMono.x), uMono.y), ivec2(3, 8), end ? 1 : 0, t, end ? .5 : 1.); if (end) return g; g *= .62;
#endif
  vec2 uv = vec2(p.x + uMono.x, p.y); float lod = max(0., log2(px * uQ) - .4);
  float r = rim(uv, dim, px), foot = .25 * exp(-uv.y * 6.);
  vec2 tx = vec2(p.x + 3.5 * uDot, uDotY - p.y) * uQ; ivec2 ch = ivec2(floor(tx / 8.)); float seed = R(ch, int(uT * 2.5 + R(ch, 3) * 9.));
#if uMode == 0
    vec2 d = vec2((p.x) / uDot + 3.5, (uDotY - p.y) / uDot); ivec2 q = ivec2(floor(d)); float inn = 0.;
    vec2 swap = seed > .9 ? vec2(floor(seed * 999.) * 8., 0.) : vec2(0.);
    if (inB(q)) inn = step(float(ch.y) * .045 + R(ivec2(ch.x, 1), 2) * .7 + 2.1, uT);
    float dim1 = glyphs(tx + vec2(0., floor(uT * 3.) * 8.), lod) * .3;
    float shine = smoothstep(.35, 0., abs(d.x + d.y * .5 - (mod(uT - 5., 6.) * 14. - 4.)));
    float lit = .42 + .62 * fat(tx + swap, lod) - .1 * step(.6, seed) + .35 * shine;
    return mix(dim1 + .02, lit, inn) + .6 * r + foot;
#else
  vec4 pt = texture(uPaint, vec2(uv.x / dim.x, uv.y / (2. * dim.x)));
  float near = textureLod(uPaint, vec2(uv.x / dim.x, uv.y / (2. * dim.x)), 4.).a;
  return mix(g * (1. - .4 * near), pt.r, step(.5, pt.a)) + (pt.a < .5 ? .16 * near : 0.);
#endif
}
float roofB(vec3 p, ivec2 c, float px){ vec2 d = abs(p.xz - vec2(c) * uS); float e = max(d.x, d.y); float s = float(c.x + 3 + c.y) - mod(uT - 3., 5.) * 14.; float v = .98 - .024 * float(9 - c.y); return (e > uHW.x - max(.02, px) ? v - .2 : v) - .25 * smoothstep(1.6, 0., abs(s)); }
bool box(vec3 ro, vec3 inv, vec3 lo, vec3 hi, out float tn, out float tf, out vec3 n){
  vec3 a = (lo - ro) * inv, b = (hi - ro) * inv, mn = min(a, b), mx = max(a, b); tn = max(max(mn.x, mn.y), mn.z); tf = min(min(mx.x, mx.y), mx.z);
  n = tn == mn.x ? vec3(1, 0, 0) : tn == mn.y ? vec3(0, 1, 0) : vec3(0, 0, 1); return tn < tf && tn > 0.; }
float roof(vec2 q, ivec2 c, vec3 p, float px){
  if (isB(c)) return roofB(p, c, px); vec2 e = min(q, 2. * uHW - q);
  return .06 + .26 * (1. - smoothstep(px, 2. * px, min(e.x, e.y))) + .4 * glyphs(vec2(q.x, -q.y) * uQ + floor(vec2(R(c, 31), R(c, 32)) * 100.) * 8., max(0., log2(px * uQ))); }
float scene(vec3 ro, vec3 rd, int steps, float gain, inout float tr, out float tFloor){
  vec3 inv = 1. / rd; tFloor = rd.y < -1e-4 ? -ro.y / rd.y : 1e5; float L = 0., tm = 1e6, tn, tf; vec3 n, nm; bool todo = false;
  if (uMode != 1) { todo = box(ro, inv, vec3(-uMono.x, 0., uMonoZ), vec3(uMono.x, uMono.y, uMonoZ + 2. * uMono.z), tn, tf, nm) && tn < tFloor + 1e-3; if (todo) tm = tn; }
  vec2 g = ro.xz / uS + .5, dl = abs(uS * inv.xz); ivec2 c = ivec2(floor(g)), st = ivec2(sign(rd.xz)); vec2 side = (mix(1. - fract(g), fract(g), lessThan(rd.xz, vec2(0.)))) * dl; float at = 0.;
  for (int i = 0; i < steps; i++) {
    if (at > tm || at > tFloor || tr < .04 || at > 60.) break;
    float H = height(c);
    if (H > .01 && box(ro, inv, vec3(float(c.x) * uS.x - uHW.x, 0., float(c.y) * uS.y - uHW.y), vec3(float(c.x) * uS.x + uHW.x, H, float(c.y) * uS.y + uHW.y), tn, tf, n) && tn < tm && tn < tFloor + 1e-3) {
      float f = exp(-tn * uFog), te = min(tf, tFloor);
      for (int k = 0; k < (uMode == 1 ? 1 : 2); k++) {               // the near wall, then through the glass the inside of the far one
        float tt = k == 0 ? tn : te; vec3 p = ro + rd * tt; vec2 q = p.xz - vec2(c) * uS + uHW, m = min(q, 2. * uHW - q);
        if (k == 0 && n.y > .5) { L += tr * f * roof(q, c, p, tt / uF); } else {                 // (no continue here: Direct3D would skip the outer loop)
        bool sx = k == 0 ? n.x > .5 : m.x < m.y; float w = k == 0 ? (uMode == 1 ? (isB(c) ? (sx ? .6 : .85) : .8) : sx ? 1. : .7) : .22;
        L += tr * f * w * face(vec2(sx ? (rd.x > 0. ? 2. * uHW.y - q.y : q.y) : q.x, p.y), vec2(2. * (sx ? uHW.y : uHW.x), H), c, k == 0 ? (sx ? 1 : 0) : 2, tt, k == 0 ? abs(dot(n, rd)) : .6); }
      }
#if uMode == 1
      tr = 0.; break;                                               // solid; written out, because Direct3D got "times 0" wrong
#else
      tr *= .16;
#endif
    }
    if (side.x < side.y) { at = side.x; side.x += dl.x; c.x += st.x; } else { at = side.y; side.y += dl.y; c.y += st.y; }
  }
  if (todo && tr >= .04) { L += tr * mono(ro + rd * tm, nm, tm) * gain; tr = 0.; }
  return L;
}
float board(vec3 p, float t, vec3 rd){                               // the circuit board
  vec2 tc = vec2(p.x / 16. + .5, (p.z + 3.) / 16.); float foot = t / uF * 128., lod = max(0., log2(foot / sqrt(max(abs(rd.y), .05))) - .3), cov = textureLod(uFloor, tc, lod).a;
  vec4 e = texelFetch(uFloor, ivec2(fract(tc) * 2048.), 0); int kind = int(e.b * 255. + .5); float id = e.g, L;
  float ph = fract(e.r * 1.02 - uT * (.25 + .35 * fract(id * 17.)) + id * 7.), pulse = e.a > .3 && lod < 3. ? smoothstep(.72, 1., ph) : .12;
  if (kind > 230 && e.a > .3) {                                      // the name
    float s = uMode == 2 ? (uT - 3.6 - fract(id * 13.) * .7) / 1.5 : (uT - 2.6) / 1.3, on = step(e.r, s);
    L = cov * mix(.16, .98, on) + .3 * cov * on * smoothstep(.1, 0., abs(s - e.r));
  } else if (kind > 140 && kind < 200 && e.a > .3) {                 // traces the paint runs into
    float s = (uT - 3.6 - fract(id * 13.) * .7) / 1.5; L = cov * mix(.2, .72 + .28 * smoothstep(.75, 1., fract(e.r * 1.3 - uT * .5)), step(e.r, s));
  } else L = cov * ((kind > 80 ? .62 : .42) + .7 * pulse);
  vec2 g = p.xz / uS + .5; ivec2 c = ivec2(floor(g)); float glow = 0.;
  for (int k = 0; k < 2; k++) { ivec2 q = c + ivec2(k == 0 ? 0 : (fract(g.x) > .5 ? 1 : -1), 0); if (height(q) > .02) { vec2 d = max(abs(p.xz - vec2(q) * uS) - uHW, 0.); glow += (isB(q) ? .4 : .2) * exp(-length(d) * 4. / uS.x); } }
  if (uMode != 1) { vec2 d = max(abs(p.xz - vec2(0., uMonoZ + uMono.z)) - uMono.xz, 0.); glow += .3 * exp(-length(d) * 4.); }
  return L + glow * .6;
}
void main(){
  vec2 q = gl_FragCoord.xy - uC; vec3 ro = uRo, rd = normalize(uCam * vec3(q / uF, 1.)); rd += vec3(equal(rd, vec3(0.))) * 1e-5; float L = 0., w = 1., tf;
  for (int k = 0; k < 2; k++) {                                      // the board is polished: a second, shorter look, up from where the first one landed
    float tr = 1.; L += w * scene(ro, rd, k == 0 ? 56 : 14, 1., tr, tf);
    if (k == 1 || tr <= .04 || tf >= 60.) break;
    vec3 p = ro + rd * tf; w = tr * exp(-tf * uFog); L += w * board(p, tf, rd); w *= uMode == 1 ? .12 : .26; ro = p + vec3(0., 1e-3, 0.); rd.y = -rd.y;
  }
  L *= smoothstep(uFade.x, uFade.y, gl_FragCoord.y);
  o = vec4(vec3(clamp(L, 0., 1.)), 1.);
}`;
const FINAL = `#version 300 es
precision highp float; uniform sampler2D uPic; uniform vec2 uRes; uniform vec3 uRamp[11]; uniform float uT; out vec4 o;
void main(){
  vec2 uv = gl_FragCoord.xy / uRes; float L = texelFetch(uPic, ivec2(gl_FragCoord.xy), 0).r, a = 0., b = 0.;
  for (int i = 0; i < 4; i++) { vec2 d = vec2(i & 1, i >> 1) * 2. - 1.; a += textureLod(uPic, uv + d * 3. / uRes, 2.).r; b += textureLod(uPic, uv + d * 10. / uRes, 4.).r; }
  L += (a + b) * .11 * (1. - L);                              // glow
  ivec2 p = ivec2(gl_FragCoord.xy) & 1; float by = p.x == p.y ? (p.x == 0 ? .125 : .375) : (p.x == 0 ? .875 : .625);
  o = vec4(uRamp[int(clamp(floor(L * 10. + (by - .5) * .7 + .35), 0., 10.))], 1.);
}`;

let gl, glc, SP, FP, tex = {}, fbo, size = '', able;
function program(fs) {
  const p = gl.createProgram();
  for (const [k, s] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(k); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
  gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const name = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[name] = gl.getUniformLocation(p, name); }
  return { p, u };
}
function texture(c, wrap, mag, old) {
  const t = old || gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, mag); return t;
}
const WISH = { alpha: false, antialias: false, depth: false, powerPreference: 'low-power', failIfMajorPerformanceCaveat: true };
/** Whether this machine can draw them, and quickly. Without that they never come up. */
function ok() { if (able === undefined) { try { const g = mk(1, 1).getContext('webgl2', WISH); able = !!g; if (g) g.getExtension('WEBGL_lose_context')?.loseContext(); } catch (e) { able = false; } } return able; }
/** Gives the graphics memory back, once the title screen is gone. */
function close() { if (gl) gl.getExtension('WEBGL_lose_context')?.loseContext(); gl = null; }
function boot() {
  glc = mk(16, 16); gl = glc.getContext('webgl2', WISH); if (!gl) throw new Error('no WebGL2');
  tex = {}; fbo = null; size = ''; SP = {}; FP = program(FINAL);
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  tex.text = texture(textSheet(), gl.REPEAT, gl.NEAREST);
}

// ---- what the towers say: 128 x 112 characters in columns, and 16 lines of fat ones for the b
function textSheet() {
  const c = mk(1024, 1024), x = c.getContext('2d'), r = rng(16), pick = a => a[r() * a.length | 0], hex = n => [...Array(n)].map(() => '0123456789ABCDEF'[r() * 16 | 0]).join('');
  x.fillStyle = '#000'; x.fillRect(0, 0, 1024, 1024);
  const WORDS = 'BRUSH SPRAY FILL PICK LINE GLYPH CELL WET DRY BLOCK SHADE INK PIXEL PALETTE CANVAS UNDO REDO SELECT STATUS REPORT PAINT COLOR TEXT MODE CARRIER SYSOP NODE BAUD DOOR UPLOAD ANSI ASCII CP437 PETSCII DITHER GRID FONT SAVE LOAD WALL TAG CREW LAYER'.split(' ');
  const FAT = [...'@#%&$8BRWMNQDOGASEX¥£Σ'].filter(q => CODES[q] != null), tone = () => pick(['#fff', '#ddd', '#bbb', '#999', '#777']);
  let col = 0;
  while (col < 128) {
    const w = Math.min(128 - col, pick([9, 11, 13, 17])), in_ = w - 1; let row = 0;
    while (row < 112) {
      const n = Math.min(112 - row, 3 + (r() * 9 | 0)), t = tone(), kind = r(); let last = '';
      for (let j = 0; j < n; j++) {
        let s;
        if (kind < .3) s = hex(4) + ' ' + hex(2) + ' ' + hex(2) + ' ' + hex(2) + ' ' + hex(2);
        else if (kind < .62) s = r() < .25 ? pick(WORDS) + ' ' + pick(WORDS) : r() < .4 ? pick(WORDS) + ' ' + (r() * 256 | 0) : pick(WORDS);
        else if (kind < .74) s = [...Array(in_)].map(() => pick(['0', '0', '1'])).join('');
        else if (kind < .8) s = '■'.repeat(1 + r() * in_ | 0);
        else if (kind < .9) s = (r() * 1e9 | 0) + '.' + (r() * 100 | 0);
        else { s = j === 0 ? '┌' + '─'.repeat(in_ - 2) + '┐' : j === n - 1 ? '└' + '─'.repeat(in_ - 2) + '┘' : '│' + (pick(WORDS) + ' '.repeat(20)).slice(0, in_ - 2) + '│'; }
        text(x, s.slice(0, in_), col * 8, (row + j) * 8, t); last = s;
      }
      row += n + (r() < .6 ? 1 : 2);
    }
    col += w;
  }
  for (let j = 0; j < 16; j++) for (let i = 0; i < 128; i++) text(x, pick(FAT), i * 8, 896 + j * 8, '#fff');
  return c;
}

// ---- the circuit board: 16 x 16 units on 2048 dots. Red: how far along a trace, green: which trace, blue: what it is, alpha: copper
const U = 128, NAME = 'bitpainter';
function board(kind, V, phone) {
  const c = mk(2048, 2048), x = c.getContext('2d'), r = rng(kind === 'city' ? 7 : 11), P = 16, N = 128, used = new Uint8Array(N * N), wrap = v => (v % N + N) % N;
  const X = wx => (wx / 16 + .5) * 2048, Z = wz => (wz + 3) * U, ink = (p, id, k, a) => { x.fillStyle = `rgb(${Math.round(p * 255)},${id},${k})`; }, take = (a, b) => used[wrap(b) * N + wrap(a)], mark = (a, b) => { used[wrap(b) * N + wrap(a)] = 1; };
  const n = V.name, nw = 79 * n.dot, nx = Math.round(1024 - nw / 2), nz = Math.round(Z(n.z)), nh = 13 * n.row;             // n.z: the foot of the letters
  const block = (x0, z0, x1, z1) => { for (let b = Math.floor(z0 / P); b <= Math.ceil(z1 / P); b++) for (let a = Math.floor(x0 / P); a <= Math.ceil(x1 / P); a++) mark(a, b); };
  block(nx - 12, nz - 3 * n.row, nx + nw + 12, nz + 12 * n.row);
  if (kind === 'city') for (let j = 0; j < 10; j++) for (let i = 0; i < 7; i++) if (B[9 - j][i] === '#') block(X((i - 3) * .5 - .22), Z(j * .5 - .22), X((i - 3) * .5 + .22), Z(j * .5 + .22));
  const seg = (pts, id, k, w, span) => {                       // a line, in short pieces, so every piece knows how far along it is
    let len = 0, all = 0; for (let i = 1; i < pts.length; i++) all += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    x.lineCap = 'round'; x.lineWidth = w;
    for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], [u, v] = pts[i], d = Math.hypot(u - a, v - b), m = Math.max(1, Math.ceil(d / 8)); for (let q = 0; q < m; q++) { const p = (len + d * q / m) / (span || all); x.strokeStyle = `rgb(${Math.round((span ? p % 1 : p * .78) * 255)},${id},${k})`; x.beginPath(); x.moveTo(a + (u - a) * q / m, b + (v - b) * q / m); x.lineTo(a + (u - a) * (q + 1) / m, b + (v - b) * (q + 1) / m); x.stroke(); } len += d; }
  };
  const via = (px, pz, id) => { x.fillStyle = `rgb(0,${id},100)`; x.beginPath(); x.arc(px, pz, 7, 0, 7); x.arc(px, pz, 3, 0, 7, true); x.fill(); };
  // the paint's own traces, from the foot of the tower to the letters
  if (kind === 'paint') {
    const front = Z(V.monoZ), top = nz + 9 * n.row + 10;
    V.drips.forEach((wx, i) => { const lx = nx + (4 + 8 * n.to[i]) * n.dot, a = X(wx), id = 20 + i * 24, h = Math.abs(lx - a), y1 = front - 8 - (Math.abs(i - 2.5) * 10), y2 = y1 - h; const pts = y2 > top ? [[a, front + 20], [a, y1], [lx, y2], [lx, top - 10]] : [[a, front + 20], [a, y1], [a + Math.sign(lx - a) * (y1 - top - 6) , top + 6], [lx, top + 6], [lx, top - 10]]; seg(pts, id, 160, phone ? 6 : 9); pts.forEach((p, k) => { if (k) block(Math.min(p[0], pts[k - 1][0]) - 8, Math.min(p[1], pts[k - 1][1]) - 8, Math.max(p[0], pts[k - 1][0]) + 8, Math.max(p[1], pts[k - 1][1]) + 8); }); });
  }
  // buses of a few traces side by side that run, jog at 45 degrees, and end in a via
  for (let tries = 0; tries < 2600; tries++) {
    const many = tries < 260 ? 3 + (r() * 4 | 0) : 1 + (r() * 2 | 0), alongZ = r() < (kind === 'city' ? .5 : .72), dir = r() < .5 ? 1 : -1; let a = r() * N | 0, b = r() * N | 0; const path = [[a, b]], free = (p, q) => { for (let i = 0; i < many; i++) for (const e of [0]) if (take(p + (alongZ ? i : e), q + (alongZ ? e : i))) return false; return true; };
    if (!free(a, b)) continue;
    let jog = 0, left = 0; const max = 8 + r() * 50 | 0;
    for (let s = 0; s < max; s++) {
      if (left <= 0) { jog = jog ? 0 : r() < .55 ? (r() < .5 ? 1 : -1) : 0; left = jog ? 1 + r() * 6 | 0 : 3 + r() * 10 | 0; }
      const p = alongZ ? a + jog : a + dir, q = alongZ ? b + dir : b + jog; if (p < 1 || p > N - many - 1 || q < 1 || q > N - many - 1 || !free(p, q)) break; a = p; b = q; left--; path.push([a, b]);
    }
    if (path.length < 5) continue;
    for (let i = 0; i < many; i++) { const id = 10 + r() * 240 | 0, cut = r() * 3 | 0, pts = path.slice(0, path.length - cut).map(([p, q]) => [(p + (alongZ ? i : 0)) * P + 8, (q + (alongZ ? 0 : i)) * P + 8]); seg(pts, id, 0, many > 2 ? 5 : 6, 512); via(...pts[0], id); via(...pts[pts.length - 1], id); }
    for (const [p, q] of path) for (let i = 0; i < many; i++) mark(p + (alongZ ? i : 0), q + (alongZ ? 0 : i));
  }
  // the name, in the PC's own letters, as copper
  x.globalCompositeOperation = 'source-over'; let left = 0;
  [...NAME].forEach((ch, i) => { const code = CODES[ch]; for (let j = 0; j < 16; j++) for (let k = 0; k < 8; k++) if (F16[code * 16 + j] & (128 >> k)) {
    const col = i * 8 + k, row = 11 - j, near = kind === 'paint' ? n.to.reduce((m, l, q) => Math.abs(l - i) < Math.abs(n.to[m] - i) ? q : m, 0) : 0, p = kind === 'paint' ? .8 + j / 16 * .15 + Math.abs(n.to[near] - i) * .02 : col / 80;
    x.fillStyle = `rgb(${Math.round(p * 255)},${kind === 'paint' ? 20 + near * 24 : 0},255)`; x.fillRect(nx + col * n.dot, nz + row * n.row, n.dot, n.row); } });
  return c;
}

// ---- paint on the tower: the b goes on along a brush path, then runs
const PATH = (() => { const pts = []; for (const [n, line] of [[0, [[-.2, .5], [2, .5], [2, 9.6]]], [1, [[2.6, 3.5], [4.2, 3.6], [5.9, 5], [6, 8.2], [5, 9.5], [1.6, 9.5]]]]) for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1], line[i]], m = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 6); for (let j = 0; j < m; j++) pts.push([a[0] + (b[0] - a[0]) * j / m, a[1] + (b[1] - a[1]) * j / m]); } return pts; })();
const SUB = 4, WET = []; B.forEach((row, y) => [...row].forEach((c, x) => { if (c === '#') for (let j = 0; j < SUB; j++) for (let i = 0; i < SUB; i++) { const u = x + (i + .5) / SUB, v = y + (j + .5) / SUB; let near = 99, when = 0; PATH.forEach((q, n) => { const d = Math.hypot(q[0] - u, q[1] - v); if (d < 1.2 && near > 1.2) { near = 1.1; when = n; } else if (near > 1.2 && d < near) { near = d; when = n; } }); WET.push([when / PATH.length, x * SUB + i, y * SUB + j]); } }));
const pc = mk(256, 512), PX = pc.getContext('2d');
function paint(V, t) {
  const k = 256 / (2 * V.mono[0]), d = V.dot * k, s = d / SUB, x0 = 128 - 3.5 * d, y0 = 512 - V.dotY * k, n = (t - 1.1) / 1.9, grey = v => { const g = Math.round(v * 255); return `rgb(${g},${g},${g})`; };
  PX.clearRect(0, 0, 256, 512); const sheen = (t - 6) % 6 * 90 - 20, has = (a, b) => (B[Math.floor(b / SUB)] || '')[Math.floor(a / SUB)] === '#';
  const bottom = y0 + 10 * d;
  V.drips.forEach((wx, i) => { const at = 2.7 + (i * 37 % 60) / 60 * .7, e = clamp((t - at) / 1.1), l = e * e * (3 - 2 * e) * (512 - bottom + 8), w = [10, 7, 9, 6, 10, 7][i], x = Math.round(128 + wx * k - w / 2); if (t < at) return; PX.fillStyle = grey(.66); PX.fillRect(x, bottom - 6, w, l + 6); PX.fillStyle = grey(.95); PX.fillRect(x, bottom - 2, 2, l); if (e < 1) { PX.fillStyle = grey(.86); PX.fillRect(x - 1, bottom + l - 9, w + 2, 9); } else { const u = (t * .45 + i * .37) % 1; PX.fillStyle = grey(1); PX.fillRect(x, bottom + u * l, w, 9); } });
  for (const [when, a, b] of WET) if (when <= n) {
    const rim = !has(a - 1, b) || !has(a, b - 1), low = !has(a, b + 1) || !has(a + 1, b), v = Math.abs((a + b) * 6 - sheen) < 14 ? 1 : rim ? 1 : low ? .62 : .93 - b / 40 * .2 - (n - when < .06 ? -.1 : 0);
    const X = Math.round(x0 + a * s), Y = Math.round(y0 + b * s); PX.fillStyle = grey(Math.min(1, v)); PX.fillRect(X, Y, Math.round(x0 + (a + 1) * s) - X, Math.round(y0 + (b + 1) * s) - Y);
  }
  return pc;
}

// ---- where the camera stands, for each picture on a desktop and on a phone
function view(kind, phone, w, h) {
  const V = { S: phone ? [2, 1.3] : [2.35, 1.3], HW: [.7, .44], q: 128, fog: .055, clear: [0, 0, 0, 0], mono: [1, 1, 1], monoZ: 12, dot: .2, dotY: 2, fade: [36, 50] };
  if (kind === 'avenue') Object.assign(V, phone ? { F: 560, h: 1.6, D: 4.4, up: 150, down: 275, foot: 208, mono: [.95, 2.75, .8], dot: .215, dotY: 2.5, q: 16 / .215, name: { z: 10.88, dot: 3, row: 8 } } : { F: 420, h: 1.1, D: 4.4, hor: 185, mono: [.95, 2.72, .8], dot: .211, dotY: 2.5, q: 16 / .211, name: { z: 10.43, dot: 4, row: 10 } });
  if (kind === 'paint') { Object.assign(V, phone ? { F: 560, h: 1.6, D: 4.2, up: 184, down: 326, foot: 158, mono: [1.02, 9, .8], dot: .215, dotY: 2.95, name: { z: 10.55, dot: 2, row: 6, to: [0, 2, 4, 6, 8, 9] } } : { F: 420, h: 1.1, D: 4.2, hor: 178, mono: [1.05, 9, .8], dot: .2, dotY: 2.5, name: { z: 10.45, dot: 3, row: 8, to: [0, 2, 4, 6, 8, 9] } }); V.drips = [-2.05, -1.6, .1, .9, 1.55, 2.2].map(d => d * V.dot); }
  if (kind === 'city') Object.assign(V, phone ? { S: [.5, .5], HW: [.225, .225], q: 72, fog: .02, F: 640, dist: 9.6, pitch: .92, look: [0, 1.6], up: 190, down: 222, foot: 230, name: { z: -1.35, dot: 6, row: 9 } } : { S: [.5, .5], HW: [.225, .225], q: 60, fog: .02, F: 455, dist: 8.6, pitch: .9, look: [0, 1.75], hor: 163, name: { z: -1.4, dot: 7, row: 9 } });
  if (phone) {                                                       // everything between the top and the lines at the bottom: short screens get a smaller picture
    const low = 134 * 384 / Math.min(innerWidth, 600) + 20, room = h - low - 8, k = Math.min(1, room / (V.up + V.down)); V.F *= k; V.hor = Math.min(h - V.foot, h - low) - V.down * k; if (V.hor < V.up * k + 8) V.hor = V.up * k + 8; V.fade = [low - 24, low + 6];
  }
  const n = V.name, half = 40 * n.dot / U + .3; if (kind === 'city') V.clear = [-half, n.z - 4 * n.row / U - .35, half, n.z + 12 * n.row / U + .3];
  return V;
}
function camera(kind, V, t) {
  if (kind === 'city') { const yaw = .13 * Math.sin(t * .32) + .5 * (1 - ease(t / 3.5)), p = V.pitch, d = V.dist + 3 * (1 - ease(t / 3.5)), cp = Math.cos(p), sp = Math.sin(p), sy = Math.sin(yaw), cy = Math.cos(yaw), f = [-sy * cp, -sp, cy * cp], r = [cy, 0, sy], u = [-sy * sp, cp, cy * sp]; return { ro: [V.look[0] - f[0] * d, -f[1] * d, V.look[1] - f[2] * d], m: [...r, ...u, ...f] }; }
  const go = kind === 'avenue' ? 4.2 * (1 - ease(t / 4.2)) : 1.1 * (1 - ease(t / 3)), x = (kind === 'avenue' ? .16 : .26) * Math.sin(t * .4), yaw = -Math.atan2(x, V.D) * .85, c = Math.cos(yaw), s = Math.sin(yaw);
  return { ro: [x, V.h + .03 * Math.sin(t * .7), V.monoZ - V.D - go], m: [c, 0, -s, 0, 1, 0, s, 0, c] };
}

/** Draws one picture at a moment. ctx: a canvas of the art's size, 640 x 400 or 384 wide. */
function draw(ctx, kind, phone, t) {
  if (!gl || gl.isContextLost()) boot();                           // phones take it away from a page in the background
  const w = ctx.canvas.width, h = ctx.canvas.height, V = view(kind, phone, w, h), key = kind + (phone ? 'P' : 'D'), C = camera(kind, V, t), { p, u } = SP[kind] ??= program(SCENE(KINDS.indexOf(kind)));
  if (size !== w + 'x' + h) {
    size = w + 'x' + h; glc.width = w; glc.height = h; tex.pic && gl.deleteTexture(tex.pic); tex.pic = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex.pic); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    fbo ??= gl.createFramebuffer();
  }
  tex[key] ??= texture(board(kind, V, phone), gl.REPEAT, gl.LINEAR);
  if (kind === 'paint' || !tex.paint) tex.paint = texture(flip(paint(kind === 'paint' ? V : { ...V, drips: [] }, t)), gl.CLAMP_TO_EDGE, gl.LINEAR, tex.paint);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex.pic, 0); gl.viewport(0, 0, w, h); gl.useProgram(p);
  [['uText', tex.text], ['uFloor', tex[key]], ['uPaint', tex.paint]].forEach(([n, q], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, q); gl.uniform1i(u[n], i); });
  for (const [n, v] of Object.entries({ uT: t, uF: V.F, uQ: V.q, uFog: V.fog, uDot: V.dot, uDotY: V.dotY, uMonoZ: V.monoZ })) gl.uniform1f(u[n], v);
  gl.uniform2f(u.uS, ...V.S); gl.uniform2f(u.uHW, ...V.HW); gl.uniform3f(u.uRo, ...C.ro); gl.uniform3f(u.uMono, ...V.mono); gl.uniformMatrix3fv(u.uCam, false, C.m); gl.uniform2f(u.uC, w / 2, h - V.hor); gl.uniform2f(u.uFade, ...V.fade); gl.uniform4f(u.uClear, ...V.clear);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex.pic); gl.generateMipmap(gl.TEXTURE_2D);
  gl.useProgram(FP.p); gl.uniform1i(FP.u.uPic, 0); gl.uniform2f(FP.u.uRes, w, h); gl.uniform3fv(FP.u.uRamp, RAMP.flatMap(c => [0, 2, 4].map(i => parseInt(c.slice(i, i + 2), 16) / 255))); gl.drawArrays(gl.TRIANGLES, 0, 3);
  ctx.drawImage(glc, 0, 0);
}
const fl = mk(256, 512); function flip(c) { const x = fl.getContext('2d'); x.setTransform(1, 0, 0, -1, 0, 512); x.clearRect(0, 0, 256, 512); x.drawImage(c, 0, 0); return fl; }

/** Gets one ready, by its name in NAMES: { canvas, draw(t) }. Throws if it can't be drawn. h: the art's height. */
function open(name, phone, h) {
  const kind = KINDS[NAMES.indexOf(name)], canvas = mk(phone ? 384 : 640, h), ctx = canvas.getContext('2d', { alpha: false }); let last = -1;
  try { draw(ctx, kind, phone, 0); } catch (e) { able = false; throw e; }
  return { canvas, gap: 30, draw(t) {
    if (last >= 0 && t >= last && t - last < .028) return;         // 30 pictures a second are enough
    last = t; try { draw(ctx, kind, phone, t); } catch (e) { BP_LOG('title', name, String(e)); }      // the last picture stays
  } };
}
return { NAMES, ok, open, close };
})();
