(function(){'use strict';
/* Dot Matrix toggle, from zerowing.in/toggles. checked = light mode. */
class ToggleBase extends HTMLElement {
  static W = 360; static H = 220; static observedAttributes = ['checked'];
  constructor() { super(); this.root = this.attachShadow({ mode: 'open' }); this.scale = 1; this.dpr = Math.min(window.devicePixelRatio || 1, 2); this._raf = 0; this._last = 0; }
  template() { return ''; }
  render(_on, _instant) {}
  tick(_t, _dt) {}
  onResize() {}
  connectedCallback() {
    if (!this._built) {
      const { W, H } = this.constructor;
      this.root.innerHTML = `
        <style>
          :host { display: block; position: relative; overflow: hidden; contain: content; -webkit-tap-highlight-color: transparent; }
          .tg-stage { position: absolute; left: 50%; top: 50%; width: ${W}px; height: ${H}px;
            transform: translate(-50%, -50%) scale(var(--s, 1)); transform-origin: 50% 50%; }
          [data-hit] { cursor: pointer; }
        </style>
        <div class="tg-stage">${this.template()}</div>`;
      this.stage = this.root.querySelector('.tg-stage');
      this.root.addEventListener('click', (e) => {
        if (e.composedPath().some((n) => n instanceof Element && n.hasAttribute('data-hit'))) this.toggle();
      });
      this._built = true;
      this.setup?.();
      this.render(this.checked, true);
    }
    this._ro = new ResizeObserver(() => this._fit());
    this._ro.observe(this);
    this._fit();
    const loop = (t) => {
      const dt = this._last ? Math.min(t - this._last, 64) : 16;
      this._last = t;
      this.tick(t, dt);
      this._raf = requestAnimationFrame(loop);
    };
    this._raf = requestAnimationFrame(loop);
  }
  disconnectedCallback() { cancelAnimationFrame(this._raf); this._ro?.disconnect(); this._last = 0; }
  _fit() {
    const { W, H } = this.constructor;
    const r = this.getBoundingClientRect();
    if (!r.width || !r.height) return;
    this.scale = Math.min(r.width / W, r.height / H) * (parseFloat(this.getAttribute('fill')) || 0.82);
    this.style.setProperty('--s', this.scale);
    this.onResize();
  }
  get checked() { return this.hasAttribute('checked'); }
  set checked(v) { this.toggleAttribute('checked', !!v); }
  attributeChangedCallback(name, oldV, newV) {
    if (name === 'checked' && this._built && (oldV === null) !== (newV === null)) {
      this.render(this.checked, false);
      this.dispatchEvent(new CustomEvent('change', { detail: { checked: this.checked }, bubbles: true }));
    }
  }
  toggle() { this.checked = !this.checked; }
  $(sel) { return this.root.querySelector(sel); }
  sizeCanvas(cv, w, h) {
    const k = this.scale * this.dpr;
    cv.width = Math.max(1, Math.round(w * k)); cv.height = Math.max(1, Math.round(h * k));
    cv.style.width = w + 'px'; cv.style.height = h + 'px';
    const ctx = cv.getContext('2d');
    ctx.setTransform(k, 0, 0, k, 0, 0);
    return ctx;
  }
}
const ease = {
  inOutCubic: (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
};
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;

const TW = 300, TH = 130, TX = 30, TY = 45;
const K = 112, KPAD = 9, TRAVEL = TW - KPAD * 2 - K;
const PITCH = 4.9, GRID = 13, ORG = K / 2 - ((GRID - 1) / 2) * PITCH;
const DUR = 1700;
const P1 = 0.2, P2 = 0.72;

const H = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const rgb = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const smooth = (x) => x * x * (3 - 2 * x);
const dot = (gx, gy, s = 1) => ({ x: ORG + gx * PITCH, y: ORG + gy * PITCH, s });

function moonDots() {
  const out = [];
  for (let gy = 0; gy < GRID; gy++) for (let gx = 0; gx < GRID; gx++) {
    const inC = (gx - 5.4) ** 2 + (gy - 6.6) ** 2 <= 5.2 ** 2;
    const cut = (gx - 8.3) ** 2 + (gy - 4.5) ** 2 <= 4.5 ** 2;
    if (inC && !cut) out.push(dot(gx, gy));
  }
  out.push(dot(10, 2, 1), dot(10, 1, 0.8), dot(10, 3, 0.8), dot(9, 2, 0.8), dot(11, 2, 0.8),
    dot(10, 0, 0.55), dot(10, 4, 0.55), dot(8, 2, 0.55), dot(12, 2, 0.55), dot(12, 6, 0.6));
  return out;
}
function horizonDots() {
  const out = [];
  for (let gy = 0; gy < GRID; gy++) for (let gx = 0; gx < GRID; gx++) {
    if (gy <= 8 && (gx - 6) ** 2 + (gy - 8.7) ** 2 <= 4.5 ** 2) out.push(dot(gx, gy, 1.12));
  }
  for (const a of [-150, -120, -90, -60, -30]) {
    const r = (a * Math.PI) / 180;
    for (const d of [5.8, 6.9]) out.push(dot(6 + Math.cos(r) * d, 8.7 + Math.sin(r) * d, d > 6 ? 0.72 : 0.88));
  }
  for (let gx = 0; gx <= 12; gx++) out.push(dot(gx, 9.4, 0.75));
  for (let gx = 3; gx <= 9; gx++) out.push(dot(gx, 10.5, 0.62));
  for (let gx = 4; gx <= 8; gx += 1) out.push(dot(gx, 11.5, 0.5));
  for (let gx = 5; gx <= 7; gx++) out.push(dot(gx, 12.4, 0.42));
  return out;
}
function sunDots() {
  const out = [];
  for (let gy = 5; gy <= 7; gy++) for (let gx = 5; gx <= 7; gx++) out.push(dot(gx, gy, 1.2));
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const d of [3, 4, 5]) out.push(dot(6 + dx * d, 6 + dy * d, d === 5 ? 0.9 : 1.1));
  for (const [dx, dy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) for (const d of [3, 4]) out.push(dot(6 + dx * d, 6 + dy * d, d === 4 ? 0.9 : 1.1));
  return out;
}

class DotMatrix extends ToggleBase {
  template() {
    return `
<style>
  .sg { position: absolute; left: 15px; top: 30px; width: 330px; height: 160px; border-radius: 80px; }
  .bz, .bzn, .bzd { position: absolute; inset: 0; border-radius: 80px; }
  .bz { box-shadow: 0 26px 44px -20px rgba(0,0,0,var(--sh,.6)), 0 8px 16px -8px rgba(0,0,0,var(--sh,.4)); }
  .bzn { background: linear-gradient(180deg, #2c2c32, #1a1a1e 60%, #141417);
    box-shadow: inset 0 2px 1px rgba(255,255,255,.14), inset 0 -4px 8px rgba(0,0,0,.5), inset 0 0 0 1px rgba(255,255,255,.04); }
  .bzd { background: linear-gradient(180deg, #ffffff, #f1f2f5 55%, #e4e6ea);
    box-shadow: inset 0 2px 1px rgba(255,255,255,.95), inset 0 -4px 8px rgba(0,0,0,.08), 0 26px 44px -20px rgba(40,44,70,.32); }
  .trk { position: absolute; left: ${TX}px; top: ${TY}px; width: ${TW}px; height: ${TH}px; border-radius: 65px; }
  .tn, .td, .lip { position: absolute; inset: 0; border-radius: inherit; }
  .lip { pointer-events: none; box-shadow: inset 0 6px 9px rgba(0,0,0,.38), inset 0 -2px 3px rgba(255,255,255,.16), inset 0 0 0 1.5px rgba(0,0,0,.28); opacity: var(--lip, 1); }
  .tn { background: linear-gradient(180deg, #040405, #111113);
    box-shadow: inset 0 7px 14px rgba(0,0,0,.9), inset 0 -1px 0 rgba(255,255,255,.07), 0 1px 0 rgba(255,255,255,.05), 0 0 0 1px rgba(0,0,0,.55); }
  .td { background: linear-gradient(180deg, #dcdee3, #eceef1);
    box-shadow: inset 0 7px 14px rgba(20,24,40,.16), inset 0 -2px 1px rgba(255,255,255,.95), 0 1px 0 rgba(255,255,255,.95), 0 0 0 1px rgba(0,0,0,.03); }
  .bl { position: absolute; width: 170px; height: 64px; border-radius: 50%; filter: blur(16px); pointer-events: none; }
  .bn { background: radial-gradient(closest-side, rgba(130,150,255,.8), rgba(110,130,255,0)); mix-blend-mode: screen; }
  .bd { background: radial-gradient(closest-side, rgba(255,166,60,.62), rgba(255,150,40,0)); }
  .knob { position: absolute; left: 0; top: ${TY + KPAD}px; width: ${K}px; height: ${K}px; border-radius: 50%; will-change: transform; }
  .kn, .kd, .km, .rn, .rd, .rm { position: absolute; inset: 0; border-radius: inherit; }
  .kn { background: linear-gradient(155deg, #5c5c64 0%, #3a3a41 42%, #232328 100%);
    box-shadow: 0 12px 24px -6px rgba(0,0,0,.85), inset 0 1px 0 rgba(255,255,255,.24), inset 0 0 0 1px rgba(255,255,255,.07); }
  .kn::after { content: ''; position: absolute; inset: 1px; border-radius: 50%;
    background: radial-gradient(120% 80% at 30% 10%, rgba(255,255,255,.14), rgba(255,255,255,0) 60%); }
  .kd { background: linear-gradient(155deg, #ffffff 0%, #f7f8fa 50%, #e6e8ec 100%);
    box-shadow: 0 14px 24px -8px rgba(50,54,80,.34), 0 3px 6px -2px rgba(50,54,80,.2), inset 0 1px 0 #fff, inset 0 -3px 4px rgba(0,0,0,.05); }
  .rn { box-shadow: inset 1.5px -2px 0 0 rgba(228,234,255,.96), inset 2px -8px 10px -6px rgba(140,160,255,.95),
      -2px 7px 20px -4px rgba(120,145,255,.95), -1px 2px 5px -1px rgba(190,205,255,.9); }
  .rd { box-shadow: inset -1.5px 2px 0 0 rgba(255,246,222,.96), inset -2px 8px 10px -6px rgba(255,168,58,.92),
      2px -7px 20px -4px rgba(255,158,48,.75), 1px -2px 5px -1px rgba(255,200,120,.85); }
  .bzm { position: absolute; inset: 0; border-radius: 80px; opacity: 0;
    background: linear-gradient(180deg, #5e566f, #463f56 55%, #362f45);
    box-shadow: inset 0 2px 1px rgba(255,230,240,.35), inset 0 -4px 8px rgba(20,10,40,.4), inset 0 0 0 1px rgba(255,255,255,.05); }
  .tm { position: absolute; inset: 0; border-radius: inherit; opacity: 0;
    background: linear-gradient(180deg, #1d1828, #2f2740 70%, #3a2f4a);
    box-shadow: inset 0 7px 14px rgba(8,4,20,.75), inset 0 -1px 0 rgba(255,200,220,.12); }
  .km { opacity: 0; background: linear-gradient(155deg, #8c82a0 0%, #675e7c 45%, #463f58 100%);
    box-shadow: 0 13px 24px -7px rgba(20,10,40,.6), inset 0 1px 0 rgba(255,235,245,.4), inset 0 0 0 1px rgba(255,255,255,.08); }
  .km::after { content: ''; position: absolute; inset: 1px; border-radius: 50%;
    background: radial-gradient(120% 80% at 30% 10%, rgba(255,220,235,.22), rgba(255,255,255,0) 60%); }
  .rm { opacity: 0; box-shadow: inset 1.5px -2px 0 0 rgba(236,200,255,.9), inset 2px -8px 10px -6px rgba(176,120,255,.9),
      inset -1.5px 2px 0 0 rgba(255,214,190,.85), inset -2px 8px 10px -6px rgba(255,130,120,.75),
      -2px 7px 20px -4px rgba(170,110,255,.85), 2px -7px 20px -4px rgba(255,120,110,.6); }
  .bm { background: radial-gradient(closest-side, rgba(255,120,150,.55), rgba(170,100,255,0)); mix-blend-mode: screen; opacity: 0; }
  canvas { position: absolute; left: 0; top: 0; pointer-events: none; }
</style>
<div class="sg" data-hit><div class="bz"></div><div class="bzn"></div><div class="bzd"></div><div class="bzm"></div></div>
<div class="trk" data-hit><div class="tn"></div><div class="td"></div><div class="tm"></div><div class="lip"></div></div>
<div class="bl bn"></div><div class="bl bd"></div><div class="bl bm"></div>
<div class="knob" data-hit><div class="kn"></div><div class="kd"></div><div class="km"></div><div class="rn"></div><div class="rd"></div><div class="rm"></div><canvas></canvas></div>`;
  }
  setup() {
    const ang = (d) => Math.atan2(d.y - K / 2, d.x - K / 2);
    const sets = [moonDots(), horizonDots(), sunDots()].map((a) => a.sort((u, v) => ang(u) - ang(v)));
    const N = Math.max(...sets.map((a) => a.length));
    const seen = sets.map(() => new Set());
    this.parts = Array.from({ length: N }, (_, i) => {
      const pts = sets.map((set, k) => {
        const j = Math.floor((i * set.length) / N);
        const dup = seen[k].has(j); seen[k].add(j);
        return { ...set[j], dup };
      });
      const a = pts[0], dx = a.x - K / 2, dy = a.y - K / 2, len = Math.hypot(dx, dy) || 1;
      return { pts, bx: dx / len, by: dy / len, amp: 9 + ((i * 37) % 13), sw: 0.9 + ((i * 53) % 7) / 10,
        delay: ((i * 29) % 17) / 17 * 0.18 };
    });
    this.cv = this.$('canvas');
    this.knob = this.$('.knob');
    const q = (c) => this.$(c);
    this.L = { bzn: q('.bzn'), bzd: q('.bzd'), bzm: q('.bzm'), lip: q('.lip'), tn: q('.tn'), td: q('.td'), tm: q('.tm'),
      kn: q('.kn'), kd: q('.kd'), km: q('.km'), rn: q('.rn'), rd: q('.rd'), rm: q('.rm'), bn: q('.bn'), bd: q('.bd'), bm: q('.bm') };
    this.p = this.checked ? 1 : 0;
    this._k = '';
  }
  posOf(p) {
    if (p < P1) return 0.47 * ease.inOutCubic(p / P1);
    if (p < P2) return 0.47 + 0.06 * ((p - P1) / (P2 - P1));
    return 0.53 + 0.47 * ease.inOutCubic((p - P2) / (1 - P2));
  }
  onResize() { this.ctx = this.sizeCanvas(this.cv, K, K); this.ctx.lineJoin = 'round'; }
  render(on, instant) { if (instant) this.p = on ? 1 : 0; }
  tick(t, dt) {
    const target = this.checked ? 1 : 0;
    if (this.p !== target) this.p = target > this.p ? Math.min(target, this.p + dt / DUR) : Math.max(target, this.p - dt / DUR);
    const p = this.p;
    this.q1 = clamp((p - 0.03) / 0.3);
    this.q2 = clamp((p - 0.62) / 0.33);
    const x = this.posOf(p) * TRAVEL;
    const kx = TX + KPAD + x;
    this.knob.style.transform = `translateX(${kx}px)`;
    this.L.bn.style.transform = `translate(${kx + K / 2 - 85 - 10}px, ${TY + KPAD + K - 30}px)`;
    this.L.bd.style.transform = `translate(${kx + K / 2 - 85 + 10}px, ${TY + KPAD - 34}px)`;
    this.L.bm.style.transform = `translate(${kx + K / 2 - 85}px, ${TY + KPAD + K / 2 - 32}px) scale(1.35, 1.6)`;
    const m = smooth(clamp((p - 0.3) / 0.4));
    const dusk = Math.pow(Math.sin(Math.PI * clamp((p - 0.06) / 0.88)), 1.4);
    const key = m.toFixed(3) + dusk.toFixed(3);
    if (key !== this._k) {
      this._k = key;
      const L = this.L, nd = 1 - dusk;
      L.bzn.style.opacity = L.tn.style.opacity = L.kn.style.opacity = (1 - m).toFixed(3);
      L.bzd.style.opacity = L.td.style.opacity = L.kd.style.opacity = m.toFixed(3);
      L.rn.style.opacity = L.bn.style.opacity = ((1 - m) * nd).toFixed(3);
      L.rd.style.opacity = L.bd.style.opacity = (m * nd).toFixed(3);
      L.bzm.style.opacity = L.tm.style.opacity = L.km.style.opacity = L.rm.style.opacity = dusk.toFixed(3);
      L.bm.style.opacity = (dusk * 0.9).toFixed(3);
      L.lip.style.setProperty('--lip', lerp(lerp(1, 0.45, m), 0.85, dusk).toFixed(3));
      let c0 = mix(H('#2a2a2f'), H('#fdfdfe'), m), c1 = mix(H('#09090a'), H('#e3e5e9'), m);
      c0 = mix(c0, H('#6a5b78'), dusk * 0.92); c1 = mix(c1, H('#231c30'), dusk * 0.92);
      this.style.background = `radial-gradient(90% 90% at 50% 46%, ${rgb(c0)}, ${rgb(c1)})`;
    }
    if (this.ctx) this.draw(t);
  }
  draw(t) {
    const c = this.ctx;
    c.clearRect(0, 0, K, K);
    const C = K / 2;
    const night = [242, 245, 255], warm = [255, 214, 170], day = [30, 30, 36];
    const second = this.q2 > 0;
    const gq = second ? this.q2 : this.q1;
    for (const p of this.parts) {
      const A = second ? p.pts[1] : p.pts[0], B = second ? p.pts[2] : p.pts[1];
      const q = clamp((gq - p.delay) / (1 - 0.18));
      const e = ease.inOutCubic(q);
      const loose = Math.sin(Math.PI * q);
      let rx = lerp(A.x, B.x, e) - C, ry = lerp(A.y, B.y, e) - C;
      const th = p.sw * loose * (second ? -1.4 : 1.4);
      const cs = Math.cos(th), sn = Math.sin(th);
      [rx, ry] = [rx * cs - ry * sn, rx * sn + ry * cs];
      const burst = p.amp * Math.pow(loose, 0.6);
      const x = C + rx + p.bx * burst + Math.sin(t * 0.004 + p.amp) * loose * 1.5;
      const y = C + ry + p.by * burst + Math.cos(t * 0.0035 + p.sw * 9) * loose * 1.5;
      const ct = smooth(clamp((q - 0.35) / 0.3));
      const col = second ? mix(warm, day, ct) : mix(night, warm, ct);
      const s = lerp(A.s, B.s, e) * lerp(1, 0.6, loose);
      const va = A.dup ? 0 : 1, vb = B.dup ? 0 : 1;
      let alpha = lerp(va, vb, smooth(clamp((q - 0.25) / 0.6)));
      if (!second && q >= 1 && B.y > ORG + 10 * PITCH) alpha *= 0.55 + 0.45 * Math.sin(t * 0.006 + B.x * 0.35);
      if (!second && this.q1 < 0.02 && A.s < 0.7) alpha *= 0.75 + 0.25 * Math.sin(t * 0.003 + p.amp);
      if (alpha <= 0.01) continue;
      const size = 3.5 * s;
      const glowCol = second ? [255, 190, 140] : mix([200, 215, 255], [255, 170, 130], ct);
      const glow = second ? 1 - ct : 1;
      c.shadowColor = `rgba(${glowCol[0] | 0},${glowCol[1] | 0},${glowCol[2] | 0},${0.85 * glow})`;
      c.shadowBlur = 6 * glow * this.scale * this.dpr;
      if (second && ct > 0.5) {
        c.shadowBlur = 0;
        c.fillStyle = `rgba(255,255,255,${0.9 * alpha * (ct - 0.5) * 2})`;
        c.beginPath(); c.roundRect(x - size / 2, y - size / 2 + 0.7, size, size, size * 0.3); c.fill();
      }
      c.fillStyle = rgb(col, alpha);
      c.beginPath();
      c.roundRect(x - size / 2, y - size / 2, size, size, size * lerp(0.28, 0.5, loose));
      c.fill();
    }
    c.shadowBlur = 0;
  }
}
customElements.define('tg-dotmatrix', DotMatrix);
})();
