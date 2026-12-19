// Run with: node tests/formats.test.js
const vm = require('vm'), fs = require('fs'), assert = require('assert');
const ctx = { console, TextEncoder, TextDecoder, module: { exports: {} } };
vm.createContext(ctx);
for (const f of ['cp437.js', 'formats.js']) vm.runInContext(fs.readFileSync(__dirname + '/../js/' + f, 'utf8'), ctx, { filename: f });
vm.runInContext('globalThis.F = module.exports; globalThis.CP = CP437;', ctx);
const F = ctx.F, CP = ctx.CP;
const d = new F.Doc(80, 4);
d.meta.title = 'test'; d.meta.author = 'ben';
// full row
for (let x = 0; x < 80; x++) d.set(x, 0, 176 + (x % 4), x % 16, (x * 3) % 16);
d.set(0, 1, 'H'.charCodeAt(0), 14, 1); d.set(1, 1, 0xdb, 12, 0);
d.set(5, 3, 0xc9, 9, 8);
// JSON round trip
const j = F.docFromJSON(F.docToJSON(d));
assert(j.sameAs(d.snapshot()), 'json roundtrip'); assert.equal(j.meta.title, 'test');
// ANS round trip
const ans = F.docToANS(d);
const s = F.readSauce(ans); assert.equal(s.width, 80); assert.equal(s.height, 4); assert.equal(s.title, 'test'); assert.equal(s.flags & 1, 1);
const a = F.docFromANS(ans);
assert.equal(a.w, 80); assert.equal(a.h, 4);
for (let i = 0; i < d.ch.length; i++) {
  if (d.ch[i] !== a.ch[i] || d.fg[i] !== a.fg[i] || d.bg[i] !== a.bg[i]) {
    // blank default cells may differ in nothing; report
    if (!(d.ch[i] === 32 && d.bg[i] === 0 && a.ch[i] === 32 && a.bg[i] === 0)) throw new Error('ans mismatch at ' + i + ` ${d.ch[i]},${d.fg[i]},${d.bg[i]} vs ${a.ch[i]},${a.fg[i]},${a.bg[i]}`);
  }
}
// TXT round trip
const t = F.docToTXT(d); const tb = F.docFromTXT(t);
for (let y = 0; y < 4; y++) for (let x = 0; x < 80; x++) assert.equal(tb.ch[y*tb.w+x], d.ch[y*80+x], `txt ${x},${y}`);
// legacy v0.7 json
const legacy = JSON.parse(fs.readFileSync(__dirname + '/legacy-v07.json', 'utf8'));
const L = F.docFromJSON(JSON.stringify(legacy)); assert.equal(L.w, legacy[0].length);
// html
const h = F.docToHTML(d, 'x.woff2'); assert(h.includes('<pre class="bitpainter">')); assert(h.includes('class="fe b1"'));
console.log('formats OK; ans bytes', ans.length, 'legacy', L.w + 'x' + L.h);

// .txt: UTF-8 text goes through docFromTXT; raw DOS bytes or a SAUCE record go through the ANSI reader
{
  const utf = F.docFromTextBytes(new TextEncoder().encode('█▓ hi\n'));
  assert.equal(utf.ch[0], 0xdb); assert.equal(utf.ch[1], 0xb2);
  const dos = F.docFromTextBytes(new Uint8Array([0xdb, 0xb2, 0x20, 0x68, 0x0d, 0x0a, 0x68]));
  assert.equal(dos.ch[0], 0xdb); assert.equal(dos.ch[1], 0xb2); assert.equal(dos.ch[80], 0x68);
  const withSauce = F.docToANS(d);
  assert.equal(F.docFromTextBytes(withSauce).h, 4);
  console.log('text bytes OK');
}
