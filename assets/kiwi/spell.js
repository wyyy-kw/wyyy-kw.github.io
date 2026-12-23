/* 맞춤법·띄어쓰기 살펴보기 일꾼
 * 한국어 분석기 Kiwi 0.26.0 (Apache-2.0, https://github.com/bab2min/Kiwi)을 이 기기 안에서만 돌린다.
 * 글은 밖으로 나가지 않는다. */
import { KiwiBuilder } from './kiwi-builder.js';
const FILES = ['combiningRule.txt', 'cong.mdl', 'contraction.dict', 'default.dict', 'dialect.dict', 'extract.mdl', 'nounchr.mdl', 'sj.morph', 'typo.dict'];
const TOTAL = 114500000, STORE = 'kiwi-0.26.0', MATCH = 8454207;
let kiwi = null, building = null;

async function get(name, onBytes) {
  const url = new URL(name, import.meta.url).href;
  let store = null;
  try { store = await caches.open(STORE); } catch (e) {}
  if (store) { const hit = await store.match(url); if (hit) { const b = new Uint8Array(await hit.arrayBuffer()); onBytes(b.length); return b; } }
  const res = await fetch(url);
  if (!res.ok) throw new Error(name + ' ' + res.status);
  const parts = []; let size = 0;
  if (res.body && res.body.getReader) {
    const rd = res.body.getReader();
    for (;;) { const s = await rd.read(); if (s.done) break; parts.push(s.value); size += s.value.length; onBytes(s.value.length); }
  } else { const b = new Uint8Array(await res.arrayBuffer()); parts.push(b); size = b.length; onBytes(size); }
  const out = new Uint8Array(size); let p = 0;
  parts.forEach(x => { out.set(x, p); p += x.length; });
  if (store) { try { await store.put(url, new Response(out)); } catch (e) {} }
  return out;
}
async function build() {
  let got = 0, last = -1;
  const tick = n => { got += n; const p = Math.min(99, Math.floor(got / TOTAL * 100)); if (p !== last) { last = p; postMessage({ progress: p }); } };
  const builder = await KiwiBuilder.create(new URL('kiwi-wasm.wasm', import.meta.url).href);
  const modelFiles = {};
  for (const n of FILES) modelFiles[n] = await get(n, tick);
  kiwi = await builder.build({ modelFiles, loadMultiDict: false, loadTypoDict: false });
}
const word = t => /^(N|V|M|IC|XR|XPN)/.test(t.tag) && t.tag !== 'VCP';
const nounish = t => /^(NN[GP]|XR|XPN|XSN|S[LHNW]|SSO|SSC|SP|SO|SF|W_)/.test(t.tag);

function check(text) {
  const out = [], toks = kiwi.tokenize(text, MATCH, [], [], 'basic', 2.5);
  const start = new Map(), end = new Map();
  toks.forEach((t, i) => { if (!start.has(t.position)) start.set(t.position, i); end.set(t.position + t.length, i); });
  /* 1. 틀린 글자: 낱말 단위로 바른 꼴을 다시 만든다 */
  let g = [];
  const flush = () => {
    if (g.some(t => t.typoCost > 0) && g.every(t => !/^(S|W_)/.test(t.tag))) {
      const a = g[0].position, z = g[g.length - 1], b = z.position + z.length, from = text.slice(a, b);
      const to = kiwi.joinSent(g.map((t, i) => ({ form: t.str, tag: t.tag, space: i ? 1 : 0 })), true).str;
      if (to && to !== from && !/\s/.test(from) && !/날으/.test(to)) out.push({ at: a, from, to, why: '맞춤법을 살펴볼 말입니다. 뜻에 맞는지 보고 고르세요.' });
    }
    g = [];
  };
  toks.forEach((t, i) => {
    const prev = toks[i - 1];
    if (g.length && (word(t) && !(nounish(prev) && nounish(t)) || /^(S|W_)/.test(t.tag) || prev.position + prev.length < t.position)) flush();
    if (!/^(S|W_)/.test(t.tag)) g.push(t);
  });
  flush();
  /* 2. 붙여 쓴 말 */
  const sp = kiwi.space(text, false);
  let i = 0;
  for (let j = 0; j < sp.length && i <= text.length; j++) {
    if (sp[j] === text[i]) { i++; continue; }
    if (sp[j] !== ' ') { i = -1; break; }
    const l = toks[end.get(i)], r = toks[start.get(i)];
    if (!l || !r) continue;
    if (/[0-9]/.test(text.slice(Math.max(0, i - 3), i + 3))) continue;               /* 제17조제1항, 3학년 */
    if (/^(그|이|저|요)$/.test(l.str) && /^(때|외|곳|것|분|날|중|쪽|번|만큼)$/.test(r.str)) continue;   /* 그때, 이외 */
    if (l.str === '누가' && /^[기하]/.test(r.str)) continue;                         /* 누가기록 */
    if (/^(오래전|한번|몇천|몇백|몇십|쏟아붓)/.test(text.slice(l.position))) continue;
    if (/^(총|각|타|전|매|본|현|신|구|제)$/.test(l.str)) continue;
    if (nounish(l) && /^(하|받|되|당하|시키|드리)$/.test(r.str)) continue;            /* 제공받다, 청소하다 */
    if (nounish(l) && (nounish(r) || /^(NNB|NR)/.test(r.tag)) && !/^(뒤|때|날)$/.test(l.str)) continue;            /* 이름·긴 명사는 붙여 쓸 수 있다 */
    if (/^S/.test(l.tag) && l.tag !== 'SF' || /^S/.test(r.tag)) continue;
    if (/^VX/.test(r.tag) && l.tag === 'EC' && /[아어여]$/.test(l.str)) continue;    /* 보조 용언은 붙여 쓸 수 있다 */
    let a = i, b = i;
    while (a > 0 && /\S/.test(text[a - 1])) a--;
    while (b < text.length && /\S/.test(text[b])) b++;
    const last = out[out.length - 1];                                               /* 한 덩어리는 한 번에 띄운다 */
    if (last && last.cut && last.at === a) { last.cut.push(i); } else out.push({ at: a, from: text.slice(a, b), cut: [i], why: '띄어 쓸 곳이 있습니다.' });
  }
  out.forEach(x => {
    if (!x.cut) return;
    let p = 0; x.to = '';
    x.cut.forEach(c => { x.to += x.from.slice(p, c - x.at) + ' '; p = c - x.at; });
    x.to += x.from.slice(p); delete x.cut;
  });
  /* 3. 떼어 쓴 조사·어미 */
  toks.forEach((t, n) => {
    const p = toks[n - 1];
    if (!p || !/^(J|E|XSN|XSV|XSA|VCP)/.test(t.tag) || !/^(N|XSN|XR|E|V|J)/.test(p.tag)) return;
    const a = p.position + p.length, gap = text.slice(a, t.position);
    if (!/^ +$/.test(gap)) return;
    out.push({ at: p.position, from: text.slice(p.position, t.position + t.length), to: text.slice(p.position, a) + text.slice(t.position, t.position + t.length), why: '앞말에 붙여 씁니다.' });
  });
  return out;
}
onmessage = async e => {
  const d = e.data;
  try {
    if (!kiwi) { building = building || build(); await building; }
    postMessage({ id: d.id, found: d.texts ? d.texts.map(check) : check(d.text) });
  } catch (x) { building = null; postMessage({ id: d.id, error: String(x && x.message || x) }); }
};
