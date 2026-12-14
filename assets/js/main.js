/* Le Camion Doré — script principal. Aucune requête réseau, aucun cookie, aucun stockage local. */
(() => {
'use strict';
/* ====================================================================
   Le Camion Doré — tout ce qui bouge est une fonction du temps (NOW, s)
   et du défilement (boucle requestAnimationFrame, arrêtée onglet masqué ou en pause).
   ==================================================================== */
const DPR = Math.min(3, window.devicePixelRatio || 1);
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = {
  out: t => 1 - (1 - t) ** 3,
  io: t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2,
  back: t => { const c = 1.7, c3 = c + 1; return 1 + c3 * (t - 1) ** 3 + c * (t - 1) ** 2; },
  bounce: t => { const n = 7.5625, d = 2.75;
    if (t < 1 / d) return n * t * t;
    if (t < 2 / d) return n * (t -= 1.5 / d) * t + .75;
    if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + .9375;
    return n * (t -= 2.625 / d) * t + .984375; },
};
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const strHash = s => { let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
const euro = n => n.toLocaleString('fr-FR', {style: 'currency', currency: 'EUR'});
const esc = v => String(v).replace(/[&<>"']/g, ch => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[ch]));
const toMin = s => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
const fmtH = s => s.replace(':', ' h ').replace(' h 00', ' h');
const dur = m => m >= 60 ? (`${Math.floor(m / 60)} h ` + (m % 60 ? String(m % 60).padStart(2, '0') : '')).trim() : `${m} min`;
const pad3 = n => String(n).padStart(3, '0');
const setText = (el, s) => { if (el.textContent !== s) el.textContent = s; };

let NOW = 0, LIGHT = false;

/* ---------------- Données ---------------- */
const DATA = {
  spots: [
    {day: 'Lundi', short: 'Lun', name: 'Parvis de La Défense', city: 'Puteaux (92)', tip: 'Sortie 4 du métro, au pied des escaliers de la Grande Arche.', x: 205, y: 222, hours: [['11:30', '14:30']]},
    {day: 'Mardi', short: 'Mar', name: "Marché d'Aligre", city: 'Paris 12e', tip: 'Côté rue de Cotte, à l’angle du marché couvert.', x: 350, y: 266, hours: [['11:30', '14:30']]},
    {day: 'Mercredi', short: 'Mer', name: 'Campus de Saclay', city: 'Gif-sur-Yvette (91)', tip: 'Parvis central, entre la bibliothèque et l’arrêt de bus.', x: 232, y: 392, hours: [['11:30', '14:30']]},
    {day: 'Jeudi', short: 'Jeu', name: 'Place de la Mairie', city: 'Vincennes (94)', tip: 'Devant l’hôtel de ville, à 3 min du RER A.', x: 424, y: 262, hours: [['11:30', '14:30']]},
    {day: 'Vendredi', short: 'Ven', name: 'Docks de Saint-Ouen', city: 'Saint-Ouen (93)', tip: 'Le long de la halle des Docks ; le vendredi soir, côté parc.', x: 322, y: 160, hours: [['11:30', '14:30'], ['18:30', '22:30']]},
    {day: 'Samedi', short: 'Sam', name: 'Bords de Marne', city: 'Nogent-sur-Marne (94)', tip: 'Quai du port de plaisance, face aux guinguettes.', x: 482, y: 304, hours: [['11:30', '15:00']]},
    {day: 'Dimanche', short: 'Dim', name: 'Repos', city: 'Le camion recharge ses batteries', tip: '', x: null, y: null, hours: []},
  ],
  depot: {x: 452, y: 214},
  menu: [
    {id: 'dore', name: 'Le Doré', desc: 'Double smash, cheddar affiné, sauce dorée', price: 11.5},
    {id: 'fume', name: 'Le Doré Fumé', desc: 'Bacon fumé, oignons confits, cheddar', price: 12.9, tag: 'du jour'},
    {id: 'vert', name: 'Le Vert', desc: 'Galette pois chiches & herbes, pickles', price: 11},
    {id: 'frites', name: 'Frites fraîches', desc: 'Coupées le matin, sel fumé', price: 4},
    {id: 'citron', name: 'Citronnade maison', desc: 'Citron, gingembre · 33 cl', price: 3.5},
  ],
  ingredients: [
    {id: 'steak', name: 'Steak smashé', price: 2.5, h: 28, cm: 1.4},
    {id: 'cheddar', name: 'Cheddar affiné', price: 1.2, h: 10, cm: .3},
    {id: 'bacon', name: 'Bacon fumé', price: 1.5, h: 12, cm: .4},
    {id: 'salade', name: 'Salade croquante', price: .5, h: 16, cm: .8},
    {id: 'tomate', name: 'Tomate', price: .6, h: 16, cm: .8},
    {id: 'oignons', name: 'Oignons confits', price: .8, h: 12, cm: .6},
    {id: 'pickles', name: 'Pickles maison', price: .5, h: 11, cm: .4},
    {id: 'sauce', name: 'Sauce dorée', price: .4, h: 7, cm: .2},
    {id: 'veggie', name: 'Galette veggie', price: 2.3, h: 28, cm: 1.5},
  ],
  bun: {price: 4, bottom: {h: 34, cm: 2}, top: {h: 78, cm: 3.5}},
  events: [
    {id: 'mariage', name: 'Mariage', icon: '<path d="M12 21s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 6-8 11-8 11Z"/>'},
    {id: 'entreprise', name: "Séminaire d'entreprise", icon: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/>'},
    {id: 'anniv', name: 'Anniversaire', icon: '<path d="M4 21h16v-8H4ZM4 16c2.5 1.5 5.5 1.5 8 0s5.5-1.5 8 0M12 13V8M12 8c-1.5-1-1.5-3 0-5 1.5 2 1.5 4 0 5Z"/>'},
    {id: 'festival', name: 'Festival, association', icon: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>'},
  ],
  formulas: [
    {id: 'classique', name: 'Classique', desc: '1 burger + frites', price: 14},
    {id: 'signature', name: 'Signature', desc: 'Burger au choix + frites + citronnade', price: 19},
    {id: 'festin', name: 'Festin', desc: '2 burgers + frites + dessert + citronnade', price: 26},
  ],
  options: [
    {id: 'desserts', name: 'Desserts maison', per: 3},
    {id: 'bar', name: 'Bar à citronnade', per: 2},
    {id: 'show', name: 'Plancha en live', flat: 250},
  ],
  travel: 180,
  orders: ['2 Doré + frites', 'Le Doré Fumé', 'Le Vert + citronnade', '3 Doré Fumé', 'Le Doré + frites', '2 Vert', 'Doré Fumé + frites', 'Le Doré', '2 Doré Fumé + 2 frites', 'Le Vert'],
};

/* ---------------- Horloge (Paris) ---------------- */
const DAYS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
let clkCache = {k: -1, v: null};
function clock() {
  const k = Math.floor(Date.now() / 1000);
  if (clkCache.k === k) return clkCache.v;
  const p = Object.fromEntries(new Intl.DateTimeFormat('fr-FR', {timeZone: 'Europe/Paris', weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'})
    .formatToParts(new Date()).map(x => [x.type, x.value]));
  const v = {dow: DAYS.indexOf(p.weekday), min: +p.hour * 60 + +p.minute + +p.second / 60, date: `${p.weekday} ${p.day} ${p.month}`};
  clkCache = {k, v};
  return v;
}
function status(c) {
  const sp = DATA.spots[c.dow];
  for (const [a, b] of sp.hours) {
    const A = toMin(a), B = toMin(b);
    if (c.min >= A && c.min < B) return {open: true, idx: c.dow, text: `Ouvert · ferme dans ${dur(Math.ceil(B - c.min))}`};
    if (c.min < A) return {open: false, idx: c.dow, text: `Ouvre à ${fmtH(a)} · ${sp.name}`};
  }
  for (let k = 1; k <= 7; k++) {
    const d = (c.dow + k) % 7, s = DATA.spots[d];
    if (s.hours.length) return {open: false, idx: d, text: `Fermé · ${k === 1 ? 'demain' : s.day.toLowerCase()} : ${s.name}, dès ${fmtH(s.hours[0][0])}`};
  }
}
const today = () => { const c = clock(); return DATA.spots[c.dow].hours.length ? c.dow : (c.dow + 1) % 7; };

/* ---------------- Micro-rebond au clic ---------------- */
const pressed = new Set();
function press(el) { if (!el) return; el._press = NOW; pressed.add(el); }
function updatePress() {
  for (const el of pressed) {
    const d = NOW - el._press;
    if (d > .5 || d < 0) { el.style.scale = ''; pressed.delete(el); continue; }
    const s = d < .09 ? 1 - .1 * (d / .09) : 1 - .1 * Math.exp(-(d - .09) * 9) * Math.cos((d - .09) * 22);
    el.style.scale = s.toFixed(4);
  }
}
document.addEventListener('pointerdown', e => { const b = e.target.closest('button,.btn,.chip'); if (b) press(b); });

/* ---------------- Texte découpé (lettres / mots) ---------------- */
function splitNode(root, mode) {
  const out = [];
  const label = root.textContent.replace(/\s+/g, ' ').trim();
  const walk = node => {
    for (const n of [...node.childNodes]) {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        for (const part of n.textContent.split(/([ \t\n]+)/)) {
          if (!part) continue;
          if (/^[ \t\n]+$/.test(part)) { frag.append(' '); continue; }
          const w = document.createElement('span');
          w.className = mode === 'w' ? 'wd' : 'w';
          if (mode === 'w') { w.textContent = part; out.push(w); }
          else for (const ch of part) { const c = document.createElement('span'); c.className = 'ch'; c.textContent = ch; w.append(c); out.push(c); }
          frag.append(w);
        }
        n.replaceWith(frag);
      } else if (n.nodeType === 1) walk(n);
    }
  };
  walk(root);
  if (mode !== 'w') { root.setAttribute('aria-label', label); for (const c of root.children) c.setAttribute('aria-hidden', 'true'); }
  return out;
}
const REV = [];
function initReveal() {
  $$('[data-split="c"]').forEach(el => REV.push({el, kind: 'c', items: splitNode(el, 'c'), last: -1}));
  $$('[data-split="w"]').forEach(el => REV.push({el, kind: 'w', items: splitNode(el, 'w'), last: -1}));
  $$('.rv').forEach(el => REV.push({el, kind: 'rv', last: -1}));
}
function updateReveal(vh) {
  const rs = REV.map(o => o.el.getBoundingClientRect());
  REV.forEach((o, i) => {
    const r = rs[i];
    let p;
    if (RM) p = 1;
    else if (o.kind === 'c') p = clamp((vh * .96 - r.top) / (vh * .42));
    else if (o.kind === 'w') p = clamp((vh * .9 - r.top) / (r.height + vh * .2));
    else p = clamp((vh * .98 - r.top) / (vh * .26));
    p = Math.round(p * 400) / 400;
    if (p === o.last) return;
    o.last = p;
    if (o.kind === 'c') {
      const N = o.items.length, S = 7;
      o.items.forEach((c, j) => {
        const k = clamp((p * (N + S) - j) / S), e = ease.back(k);
        c.style.opacity = clamp(k * 2.2).toFixed(3);
        c.style.transform = k >= 1 ? '' : `translateY(${((1 - e) * .55).toFixed(3)}em) rotate(${((1 - e) * 14).toFixed(2)}deg)`;
      });
    } else if (o.kind === 'w') {
      const N = o.items.length, S = 3;
      o.items.forEach((w, j) => {
        const k = clamp((p * (N + S) - j) / S);
        w.style.opacity = (.13 + .87 * k).toFixed(3);
        w.style.transform = k >= 1 ? '' : `translateY(${((1 - ease.out(k)) * 10).toFixed(2)}px)`;
      });
    } else {
      o.el.style.opacity = p.toFixed(3);
      o.el.style.transform = p >= 1 ? '' : `translateY(${((1 - ease.out(p)) * 40).toFixed(1)}px) rotate(${((1 - p) * -2).toFixed(2)}deg)`;
    }
  });
}

/* ---------------- HERO : burger en canvas ---------------- */
const hero = {
  cv: $('#burger'), slam: null,
  init() {
    this.ctx = this.cv.getContext('2d');
    this.slam = splitNode($('#slam'), 'c');
    this.resize();
  },
  resize() {
    const w = this.cv.clientWidth || 500;
    this.cv.width = Math.round(w * DPR); this.cv.height = Math.round(w * DPR);
  },
  update(vh) {
    const t = RM ? 20 : NOW;
    // titre qui claque, lettre par lettre
    const N = this.slam.length;
    this.slam.forEach((c, j) => {
      const st = .2 + j * .045, d = t - st, k = clamp(d / .42);
      const e = ease.out(k);
      c.style.opacity = clamp(d / .08).toFixed(3);
      c.style.transform = k >= 1 ? '' : `scale(${(1 + 1.9 * (1 - e)).toFixed(3)}) translateY(${((1 - e) * -.12).toFixed(3)}em) rotate(${((1 - e) * (j % 2 ? 9 : -9)).toFixed(2)}deg)`;
    });
    const tl = .2 + (N - 1) * .045 + .42, ds = t - tl;
    const shake = ds > 0 && ds < .6 ? Math.sin(ds * 70) * 7 * Math.exp(-ds * 7) : 0;
    $('#slam').style.transform = shake ? `translate(${shake.toFixed(2)}px, ${(shake * .4).toFixed(2)}px)` : '';
    if (!LIGHT) this.draw(t);
  },
  draw(t) {
    const ctx = this.ctx, S = this.cv.width / 600;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.cv.width, this.cv.height);
    ctx.setTransform(S, 0, 0, S, 0, 0);
    // halo + rayons
    const g = ctx.createRadialGradient(300, 320, 30, 300, 320, 300);
    g.addColorStop(0, 'rgba(243,182,31,.42)'); g.addColorStop(1, 'rgba(243,182,31,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(300, 320, 300, 0, 7); ctx.fill();
    ctx.save(); ctx.translate(300, 330); ctx.rotate(t * .12);
    ctx.fillStyle = 'rgba(243,182,31,.07)';
    for (let i = 0; i < 14; i++) { ctx.rotate(Math.PI * 2 / 14); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-30, -310); ctx.lineTo(30, -310); ctx.fill(); }
    ctx.restore();

    const L = [
      {k: 'bunb', h: 44, t: .25}, {k: 'steak', h: 46, t: .62}, {k: 'cheddar', h: 12, t: 1.0}, {k: 'salade', h: 22, t: 1.3},
      {k: 'tomate', h: 20, t: 1.58}, {k: 'oignon', h: 14, t: 1.84}, {k: 'bunt', h: 120, t: 2.2},
    ];
    const bob = t > 3.4 ? Math.sin((t - 3.4) * 1.9) * 5 : 0;
    // ingrédients en orbite (arrière)
    this.orbit(ctx, t, false);
    // ombre
    const built = clamp((t - .25) / 2.5);
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(300, 512, 200 * (.6 + .4 * built) - bob, 20, 0, 0, 7); ctx.fill();
    let y = 500 + bob, steakY = 0, topY = 500;
    for (const l of L) {
      const top = y - l.h;
      if (t >= l.t) {
        const D = l.k === 'bunt' ? .85 : .5, p = clamp((t - l.t) / D);
        const fall = (1 - ease.bounce(p)) * (top + 140);
        const land = t - l.t - D * .36;
        const sq = land > 0 && land < .3 ? Math.sin(land / .3 * Math.PI) * .08 : 0;
        ctx.save(); ctx.translate(300, top + l.h - fall); ctx.scale(1 + sq, 1 - sq); ctx.translate(-300, -(top + l.h));
        this.layer(ctx, l.k, top, l.h, t, t - l.t - D * .36);
        ctx.restore();
        topY = top;
      }
      if (l.k === 'steak') steakY = top + l.h / 2;
      y = top + (l.k === 'cheddar' ? 4 : 2);
    }
    // étincelles de la plancha
    if (t > 1) {
      const on = clamp((t - 1) / .4);
      for (let k = 0; k < 30; k++) {
        const P = .8 + hash(k) * .7, ph = ((t + hash(k + 9) * P) % P) / P, side = k % 2 ? 1 : -1;
        const x = 300 + side * (150 + ph * 110 * (.4 + hash(k + 3)));
        const yy = steakY + 6 - ph * 150 * (.5 + hash(k + 5)) + ph * ph * 90;
        const a = (1 - ph) * on;
        ctx.strokeStyle = `rgba(255,${170 + Math.round(hash(k + 2) * 70)},60,${a.toFixed(3)})`; ctx.lineWidth = 2.4 + hash(k + 4) * 2; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x - side * 7, yy + 8); ctx.stroke();
      }
    }
    // fumée
    if (t > .9) {
      const on = clamp((t - .9) / 1.2);
      for (let k = 0; k < 16; k++) {
        const life = 3.4, ph = ((t + k * life / 16) % life) / life;
        const x = 300 + (hash(k) - .5) * 220 + Math.sin(t * .9 + k) * 26 * ph;
        const yy = topY + 30 - ph * 300;
        const r = 16 + ph * 70;
        ctx.fillStyle = `rgba(247,240,225,${(.13 * Math.sin(Math.PI * ph) * on).toFixed(3)})`;
        ctx.beginPath(); ctx.arc(x, yy, r, 0, 7); ctx.fill();
      }
    }
    this.orbit(ctx, t, true);
  },
  orbit(ctx, t, front) {
    const items = ['tomate', 'pickle', 'sesame', 'oignon', 'salade', 'cheddar', 'pickle', 'sesame'];
    items.forEach((k, i) => {
      const a = i * Math.PI * 2 / items.length + t * .22;
      const isFront = Math.sin(a) > 0;
      if (isFront !== front) return;
      const pop = ease.back(clamp((t - 2.9 - i * .07) / .45));
      if (pop <= 0) return;
      const x = 300 + Math.cos(a) * 262, y = 300 + Math.sin(a) * 218 + Math.sin(t * 1.4 + i) * 9;
      const s = (isFront ? 1.08 : .82) * pop;
      ctx.save(); ctx.translate(x, y); ctx.rotate(t * .7 * (i % 2 ? 1 : -1) + i); ctx.scale(s, s);
      ctx.globalAlpha = isFront ? 1 : .75;
      this.mini(ctx, k);
      ctx.restore();
    });
  },
  mini(ctx, k) {
    ctx.lineWidth = 3; ctx.strokeStyle = '#15120E';
    if (k === 'tomate') { ctx.fillStyle = '#E5502E'; ctx.beginPath(); ctx.arc(0, 0, 24, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#F7A08A'; for (let j = 0; j < 5; j++) { const a = j * 1.256; ctx.beginPath(); ctx.ellipse(Math.cos(a) * 11, Math.sin(a) * 11, 6, 3.4, a, 0, 7); ctx.fill(); } }
    else if (k === 'pickle') { ctx.fillStyle = '#7FA640'; ctx.beginPath(); ctx.arc(0, 0, 18, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#C9DC8E'; ctx.beginPath(); ctx.arc(0, 0, 11, 0, 7); ctx.fill(); ctx.fillStyle = '#7FA640'; for (let j = 0; j < 4; j++) { ctx.beginPath(); ctx.arc(Math.cos(j * 1.57) * 5, Math.sin(j * 1.57) * 5, 2, 0, 7); ctx.fill(); } }
    else if (k === 'sesame') { ctx.fillStyle = '#FFF3D6'; for (let j = 0; j < 3; j++) { ctx.beginPath(); ctx.ellipse(j * 12 - 12, (j % 2) * 8 - 4, 4, 7, j, 0, 7); ctx.fill(); ctx.lineWidth = 1.5; ctx.stroke(); } }
    else if (k === 'oignon') { ctx.strokeStyle = '#C99BC0'; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(0, 0, 22, 18, 0, 0, 7); ctx.stroke(); ctx.lineWidth = 3; ctx.strokeStyle = '#15120E'; ctx.beginPath(); ctx.ellipse(0, 0, 25.5, 21.5, 0, 0, 7); ctx.stroke(); }
    else if (k === 'salade') { ctx.fillStyle = '#7DB848'; ctx.beginPath(); ctx.moveTo(-26, 6); ctx.quadraticCurveTo(-20, -24, 6, -20); ctx.quadraticCurveTo(30, -14, 26, 8); ctx.quadraticCurveTo(0, 22, -26, 6); ctx.fill(); ctx.stroke(); ctx.strokeStyle = '#4E8A28'; ctx.beginPath(); ctx.moveTo(-20, 4); ctx.quadraticCurveTo(0, -6, 20, 2); ctx.stroke(); }
    else if (k === 'cheddar') { ctx.fillStyle = '#F7A823'; ctx.beginPath(); ctx.moveTo(-22, -18); ctx.lineTo(24, -12); ctx.lineTo(-10, 24); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#E58F0D'; ctx.beginPath(); ctx.arc(-6, -4, 4, 0, 7); ctx.fill(); }
  },
  layer(ctx, k, top, h, t, since) {
    const cx = 300, W = 340;
    ctx.lineWidth = 4; ctx.strokeStyle = '#15120E'; ctx.lineJoin = 'round';
    if (k === 'bunb') {
      const g = ctx.createLinearGradient(0, top, 0, top + h); g.addColorStop(0, '#EDA846'); g.addColorStop(1, '#B96E1C');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(cx - W / 2, top + 6); ctx.quadraticCurveTo(cx - W / 2, top, cx - W / 2 + 10, top); ctx.lineTo(cx + W / 2 - 10, top); ctx.quadraticCurveTo(cx + W / 2, top, cx + W / 2, top + 6);
      ctx.quadraticCurveTo(cx + W / 2 - 6, top + h, cx + W / 2 - 50, top + h); ctx.lineTo(cx - W / 2 + 50, top + h); ctx.quadraticCurveTo(cx - W / 2 + 6, top + h, cx - W / 2, top + 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,240,200,.35)'; ctx.fillRect(cx - W / 2 + 16, top + 6, W - 32, 5);
    } else if (k === 'steak') {
      const w = W * 1.06, g = ctx.createLinearGradient(0, top, 0, top + h); g.addColorStop(0, '#7E4024'); g.addColorStop(1, '#3E1D10');
      ctx.fillStyle = g; ctx.beginPath();
      for (let i = 0; i <= 24; i++) { const x = cx - w / 2 + w * i / 24, yy = top + 4 + Math.sin(i * 1.7) * 3; i ? ctx.lineTo(x, yy) : ctx.moveTo(x, yy); }
      ctx.quadraticCurveTo(cx + w / 2 + 10, top + h / 2, cx + w / 2 - 6, top + h);
      for (let i = 24; i >= 0; i--) { const x = cx - w / 2 + w * i / 24, yy = top + h - 2 + Math.sin(i * 2.3) * 3; ctx.lineTo(x, yy); }
      ctx.quadraticCurveTo(cx - w / 2 - 10, top + h / 2, cx - w / 2, top + 4); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(20,8,2,.55)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      for (let i = 0; i < 7; i++) { const x = cx - 130 + i * 44; ctx.beginPath(); ctx.moveTo(x, top + 14); ctx.lineTo(x + 18, top + h - 12); ctx.stroke(); }
      ctx.fillStyle = 'rgba(255,200,150,.25)'; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(cx - 140 + hash(i) * 280, top + 10 + hash(i + 3) * (h - 20), 2.5, 0, 7); ctx.fill(); }
      // grésillement : vibration
      const v = Math.sin(t * 50) * .6; ctx.translate(v, 0);
    } else if (k === 'cheddar') {
      const w = W * 1.1, melt = ease.out(clamp(since / 1.8));
      ctx.fillStyle = '#F7A823';
      ctx.beginPath(); ctx.moveTo(cx - w / 2 + 8, top); ctx.lineTo(cx + w / 2 - 8, top); ctx.lineTo(cx + w / 2, top + h); ctx.lineTo(cx - w / 2, top + h); ctx.closePath(); ctx.fill(); ctx.stroke();
      const drips = [[-140, 34], [-82, 52], [-20, 26], [44, 60], [108, 38], [150, 22]];
      for (const [dx, L] of drips) {
        const len = L * melt + Math.sin(t * 2 + dx) * 2 * melt, x = cx + dx;
        ctx.beginPath(); ctx.moveTo(x - 10, top + h - 2); ctx.lineTo(x - 7, top + h + len - 6); ctx.quadraticCurveTo(x, top + h + len + 6, x + 7, top + h + len - 6); ctx.lineTo(x + 10, top + h - 2); ctx.closePath(); ctx.fill();
        ctx.lineWidth = 3; ctx.stroke(); ctx.lineWidth = 4;
        ctx.fillStyle = '#F7A823'; ctx.fillRect(x - 11, top + h - 6, 22, 6);
      }
      ctx.fillStyle = 'rgba(255,230,140,.7)'; ctx.fillRect(cx - w / 2 + 20, top + 3, w - 40, 3);
    } else if (k === 'salade') {
      const w = W * 1.12; ctx.fillStyle = '#7DB848'; ctx.beginPath(); ctx.moveTo(cx - w / 2, top + h / 2);
      for (let i = 0; i <= 16; i++) { const x = cx - w / 2 + w * i / 16; ctx.quadraticCurveTo(x - w / 32, top - 8 + (i % 2) * 6, x, top + 4); }
      for (let i = 16; i >= 0; i--) { const x = cx - w / 2 + w * i / 16; ctx.quadraticCurveTo(x + w / 32, top + h + 12 - (i % 2) * 8, x, top + h); }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#4E8A28'; ctx.lineWidth = 2.5; for (let i = 0; i < 8; i++) { const x = cx - 150 + i * 42; ctx.beginPath(); ctx.moveTo(x, top + h - 2); ctx.lineTo(x + 12, top + 4); ctx.stroke(); }
    } else if (k === 'tomate') {
      for (const dx of [-86, 86]) {
        ctx.fillStyle = '#E04A2E'; ctx.beginPath(); ctx.ellipse(cx + dx, top + h / 2, 92, h / 2 + 2, 0, 0, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#F68A6C'; ctx.beginPath(); ctx.ellipse(cx + dx, top + h / 2 - 2, 70, 4, 0, 0, 7); ctx.fill();
      }
    } else if (k === 'oignon') {
      ctx.fillStyle = '#C99BC0'; ctx.beginPath(); ctx.roundRect(cx - 160, top, 320, h, 8); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#9C6890'; ctx.lineWidth = 3; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.ellipse(cx - 125 + i * 50, top + h / 2, 18, 4, 0, 0, 7); ctx.stroke(); }
    } else if (k === 'bunt') {
      const g = ctx.createRadialGradient(cx - 60, top + 30, 10, cx, top + 60, 220); g.addColorStop(0, '#FFD27A'); g.addColorStop(.5, '#EDA846'); g.addColorStop(1, '#B96E1C');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(cx - W / 2 - 6, top + h - 8);
      ctx.bezierCurveTo(cx - W / 2 - 10, top + 10, cx + W / 2 + 10, top + 10, cx + W / 2 + 6, top + h - 8);
      ctx.quadraticCurveTo(cx + W / 2 + 6, top + h, cx + W / 2 - 10, top + h); ctx.lineTo(cx - W / 2 + 10, top + h); ctx.quadraticCurveTo(cx - W / 2 - 6, top + h, cx - W / 2 - 6, top + h - 8);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,245,215,.45)'; ctx.beginPath(); ctx.ellipse(cx - 70, top + 38, 60, 16, -.25, 0, 7); ctx.fill();
      ctx.fillStyle = '#FFF3D6'; ctx.lineWidth = 1.6;
      for (let i = 0; i < 22; i++) {
        const a = hash(i * 3) * 2 - 1, r = hash(i * 5 + 1);
        const x = cx + a * 135, yy = top + 30 + r * 52 + Math.abs(a) * 26;
        ctx.save(); ctx.translate(x, yy); ctx.rotate(hash(i + 11) * 3); ctx.beginPath(); ctx.ellipse(0, 0, 3.2, 6.5, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore();
      }
    }
  },
};

/* ---------------- Bandes inclinées + stickers ---------------- */
const bands = {
  init() { this.tr = $$('.band .tr'); this.tr.forEach(tr => { const s = tr.firstElementChild; for (let i = 0; i < 3; i++) tr.append(s.cloneNode(true)); }); this.measure(); },
  measure() { this.seg = this.tr.map(tr => tr.firstElementChild.getBoundingClientRect().width || 800); },
  update() {
    this.tr.forEach((tr, i) => {
      const sp = +tr.dataset.speed, seg = this.seg[i];
      const off = RM ? 0 : NOW * sp + scrollY * .35 * Math.sign(sp);
      const x = -(((off % seg) + seg) % seg);
      tr.style.transform = `translateX(${x.toFixed(1)}px)`;
    });
    $$('[data-wobble]').forEach((el, i) => {
      const b = +el.dataset.wobble, w = RM ? 0 : Math.sin(NOW * 2.2 + i * 1.7) * 3.5;
      const pop = RM ? 1 : ease.back(clamp((NOW - 2.6 - i * .2) / .5));
      el.style.transform = `rotate(${(b + w).toFixed(2)}deg) scale(${(pop * (1 + Math.sin(NOW * 3 + i) * .02)).toFixed(3)})`;
    });
    $$('.live-pill i').forEach(i => {
      if (i.parentElement.classList.contains('closed')) { i.style.boxShadow = ''; return; }
      const k = RM ? 0 : (NOW % 1.4) / 1.4;
      i.style.boxShadow = `0 0 0 ${(k * 9).toFixed(1)}px rgba(88,210,106,${(.55 * (1 - k)).toFixed(3)})`;
    });
  },
};

/* ---------------- 1. Où est le camion ? ---------------- */
const map = {
  init() {
    this.truck = $('#truck'); this.trail = $('#trail'); this.pos = {...DATA.depot}; this.route = null; this.dir = -1;
    $('#depot').setAttribute('transform', `translate(${DATA.depot.x} ${DATA.depot.y})`);
    const T = today();
    const pins = $('#pins');
    pins.innerHTML = DATA.spots.map((s, i) => s.x == null ? '' : `<g transform="translate(${s.x} ${s.y})" data-i="${i}"><circle class="ring" r="16" fill="none" stroke="#E5502E" stroke-width="3"/><circle r="9" fill="${i === T ? '#E5502E' : '#15120E'}" stroke="#F7F0E1" stroke-width="3"/><g transform="translate(0 26)"><rect x="-20" y="-11" width="40" height="20" rx="10" fill="#15120E"/><text y="4" text-anchor="middle" style="font:800 11px Manrope,sans-serif;fill:#F3B61F;letter-spacing:.06em">${s.short.toUpperCase()}</text></g></g>`).join('');
    this.rings = $$('.ring', pins);
    $('#week').innerHTML = DATA.spots.map((s, i) => `<li><button type="button" data-i="${i}" aria-pressed="false" ${s.x == null ? 'disabled' : ''} aria-label="${s.day} : ${s.name}${s.x == null ? '' : ', ' + s.city}">${i === T ? '<em class="today">Auj.</em>' : ''}<b>${s.short}</b><span>${s.x == null ? 'Repos' : s.city.replace(/ \(\d+\)/, '')}</span></button></li>`).join('');
    $('#week').addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.disabled) this.drive(+b.dataset.i); });
    this.sel = T; this.render();
    if (RM) { const s = DATA.spots[T]; this.pos = {x: s.x, y: s.y}; }
  },
  bez(r, e) { const u = 1 - e; return {x: u * u * r.from.x + 2 * u * e * r.c.x + e * e * r.to.x, y: u * u * r.from.y + 2 * u * e * r.c.y + e * e * r.to.y}; },
  current() { if (!this.route) return {...this.pos}; return this.bez(this.route, ease.io(clamp((NOW - this.route.start) / this.route.dur))); },
  drive(i) {
    const s = DATA.spots[i]; if (s.x == null) return;
    const from = this.current(), to = {x: s.x, y: s.y}, dx = to.x - from.x, dy = to.y - from.y, len = Math.hypot(dx, dy);
    this.sel = i; this.render();
    if (len < 2) return;
    const c = {x: (from.x + to.x) / 2 - dy * .3, y: (from.y + to.y) / 2 + dx * .3};
    this.route = {from, to, c, start: NOW, dur: RM ? .001 : clamp(len / 110, 1.1, 2.1)};
    this.trail.setAttribute('d', `M${from.x.toFixed(1)} ${from.y.toFixed(1)}Q${c.x.toFixed(1)} ${c.y.toFixed(1)} ${to.x} ${to.y}`);
    this.len = this.trail.getTotalLength();
    this.trail.style.strokeDasharray = `${this.len} ${this.len}`;
    this.dir = to.x >= from.x ? 1 : -1;
  },
  render() {
    const s = DATA.spots[this.sel], T = today();
    setText($('#spTag'), this.sel === T ? "Aujourd'hui" : s.day);
    setText($('#spName'), s.name); setText($('#spCity'), s.city);
    $('#spHours').innerHTML = s.hours.map(([a, b]) => `<span>${fmtH(a)} – ${fmtH(b)}</span>`).join('');
    setText($('#spTip'), s.tip);
    const km = Math.round(Math.hypot(s.x - DATA.depot.x, s.y - DATA.depot.y) / 9.5 + 3);
    setText($('#spTrip'), `${km} km depuis le dépôt de Montreuil · installé dès 11 h`);
    $$('#week button').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.i === this.sel)));
  },
  update() {
    let pt = this.pos, moving = false;
    if (this.route) {
      const p = clamp((NOW - this.route.start) / this.route.dur), e = ease.io(p);
      pt = this.bez(this.route, e); moving = p < 1;
      this.trail.style.strokeDashoffset = (this.len * (1 - e)).toFixed(1);
      if (!moving) this.pos = {...this.route.to};
    }
    const bob = RM ? 0 : moving ? Math.abs(Math.sin(NOW * 26)) * -2.4 : Math.sin(NOW * 3) * .8;
    const tilt = moving ? Math.sin(NOW * 13) * 2 : 0;
    this.truck.setAttribute('transform', `translate(${pt.x.toFixed(1)} ${(pt.y + bob).toFixed(1)}) rotate(${tilt.toFixed(2)}) scale(${this.dir} 1)`);
    this.rings.forEach(r => {
      const on = +r.parentNode.dataset.i === this.sel && !moving;
      const k = (NOW % 1.3) / 1.3;
      r.setAttribute('r', on ? (12 + k * 18).toFixed(1) : '0');
      r.setAttribute('stroke-opacity', on ? (1 - k).toFixed(2) : '0');
    });
    const st = status(clock()), pill = $('#spLive');
    const showLive = this.sel === st.idx;
    pill.style.visibility = showLive ? 'visible' : 'hidden';
    if (showLive) { pill.classList.toggle('closed', !st.open); setText(pill.lastElementChild, st.text); }
  },
};

/* ---------------- 2. En direct ---------------- */
const live = {
  init() {
    const c = clock();
    this.base = clamp(Math.round((c.min - 690) * 1.45), 0, 290);
    this.stock0 = clamp(40 - Math.round((c.min - 690) / 7), 6, 40);
    $('#queue').innerHTML = Array.from({length: 10}, () => '<svg viewBox="0 0 20 34"><use href="#i-person"/></svg>').join('');
    this.ppl = $$('#queue svg');
    $('#plancha').innerHTML = Array.from({length: 6}, (_, i) => `<div class="steak">${'<i class="sp"></i>'.repeat(3)}<span class="doneb"><i></i></span></div>`).join('');
    this.steaks = $$('#plancha .steak');
    this.feedK = -1;
  },
  update() {
    const t = NOW;
    // burgers servis
    const P = 2.4, k = Math.floor(t / P), d = t - k * P;
    setText($('#served'), String(this.base + k));
    const bump = k > 0 && !RM ? Math.exp(-d * 7) : 0;
    $('#served').style.transform = `scale(${(1 + .1 * bump).toFixed(3)}) rotate(${(-2 * bump).toFixed(2)}deg)`;
    const p1 = $('#plus1'), pk = clamp(d / 1);
    p1.style.opacity = k > 0 && !RM ? (1 - pk).toFixed(3) : '0';
    p1.style.transform = `translate(${$('#served').offsetWidth + 10}px, ${(10 - pk * 40).toFixed(1)}px)`;
    // file d'attente
    const n = clamp(Math.round(6 + 2.2 * Math.sin(t * .42) + .9 * Math.sin(t * 1.3 + 1)), 3, 10);
    this.ppl.forEach((p, i) => { p.style.color = i < n ? 'var(--cream)' : '#3A342A'; p.style.transform = i < n && !RM ? `translateY(${(Math.abs(Math.sin(t * 3 + i)) * -2).toFixed(1)}px)` : ''; });
    $('#qN').firstChild.nodeValue = n;
    setText($('#qWait'), `≈ ${Math.round(n * 1.15)} min d'attente`);
    // plancha
    this.steaks.forEach((s, i) => {
      const ph = ((t + i * 2.3) / 11) % 1;
      const cook = ph < .5 ? ph * 2 : (ph - .5) * 2;
      const raw = ph < .5 ? [181, 72, 74] : [120, 52, 30], done = [78, 38, 20];
      const c = raw.map((v, j) => Math.round(lerp(v, done[j], cook)));
      s.style.background = `rgb(${c})`;
      const fl = Math.abs(ph - .5) < .03 ? Math.cos((ph - .5) / .03 * Math.PI / 2) : 0;
      s.style.transform = `scaleY(${(1 - fl * .9).toFixed(3)}) translateY(${(-fl * 18).toFixed(1)}px) rotate(${(Math.sin(t * 40 + i) * .8).toFixed(2)}deg)`;
      s.querySelector('.doneb i').style.width = `${Math.round(ph * 100)}%`;
      [...s.querySelectorAll('.sp')].forEach((sp, j) => {
        const q = ((t * 1.6 + hash(i * 3 + j) * 4) % 1);
        sp.style.left = `${(10 + hash(i * 7 + j) * 40).toFixed(0)}px`;
        sp.style.top = `${(-q * 34).toFixed(1)}px`;
        sp.style.opacity = RM ? '0' : (1 - q).toFixed(2);
      });
    });
    // stock du burger du jour
    const SP = 2.9, sk = Math.floor(t / SP), stock = Math.max(4, this.stock0 - sk), sd = t - sk * SP;
    $('#stockBar').style.width = `${(stock / 40 * 100).toFixed(1)}%`;
    setText($('#hurry'), `Plus que ${stock} !`);
    const pop = sk > 0 && stock > 4 && !RM ? Math.exp(-sd * 6) * Math.cos(sd * 20) : 0;
    $('#hurry').style.transform = `rotate(-3deg) scale(${(1 + .14 * pop).toFixed(3)})`;
    // fil des commandes
    const FP = 3.1, fk = Math.floor(t / FP), fd = t - fk * FP;
    if (fk !== this.feedK) {
      this.feedK = fk;
      $('#feed').innerHTML = [0, 1, 2, 3].map(j => { const id = fk - j; return `<li><b>#${2041 + id}</b><span>${DATA.orders[((id % 10) + 10) % 10]}</span><em class="${j === 0 ? 'cook' : ''}">${j === 0 ? 'en cuisson' : 'prête'}</em></li>`; }).join('');
    }
    const first = $('#feed li');
    if (first) { const e = RM ? 1 : ease.back(clamp(fd / .45)); first.style.transform = `translateX(${((1 - e) * -30).toFixed(1)}px)`; first.style.opacity = clamp(fd / .25 + (RM ? 1 : 0)).toFixed(2); }
  },
};

/* ---------------- 3. Burger builder ---------------- */
const ING = Object.fromEntries(DATA.ingredients.map(i => [i.id, i]));
const builder = {
  layers: [], closed: null, monsterT: null, shown: DATA.bun.price, from: DATA.bun.price, target: DATA.bun.price, chg: -9,
  init() {
    this.stack = $('#bStack');
    $('#ings').innerHTML = DATA.ingredients.map(i => `<li><button class="ing" type="button" data-id="${i.id}"><span class="mini" aria-hidden="true"><span class="ly k-${i.id}"></span></span><span>${i.name}<small>+${euro(i.price)}</small></span></button></li>`).join('');
    $('#ings').addEventListener('click', e => { const b = e.target.closest('.ing'); if (b) this.add(b.dataset.id); });
    $('#bClose').addEventListener('click', () => this.close());
    $('#bReset').addEventListener('click', () => this.reset());
    this.base = this.mk('bunb', -9);
    this.changed(true);
  },
  mk(k, born) { const el = document.createElement('div'); el.className = `ly k-${k}`; this.stack.append(el); return {k, el, born}; },
  say(s) { setText($('#bMsg'), s); },
  add(id) {
    if (this.closed) { this.say('Burger fermé ! « Recommencer » pour en monter un autre.'); return; }
    if (this.layers.length >= 10) { this.say('Dix couches : le pain ne tiendra pas plus haut.'); return; }
    this.layers.push(this.mk(id, NOW)); this.changed();
  },
  close() {
    if (this.closed) return;
    if (!this.layers.length) { this.say('Ajoutez au moins un ingrédient avant de fermer.'); return; }
    this.closed = this.mk('bunt', NOW); this.changed();
  },
  reset() { this.layers.forEach(l => l.el.remove()); this.closed && this.closed.el.remove(); this.layers = []; this.closed = null; this.say(''); this.changed(); },
  changed(silent) {
    const n = this.layers.length;
    this.from = this.shown; this.target = DATA.bun.price + this.layers.reduce((s, l) => s + ING[l.k].price, 0); this.chg = NOW;
    this.cm = DATA.bun.bottom.cm + this.layers.reduce((s, l) => s + ING[l.k].cm, 0) + (this.closed ? DATA.bun.top.cm : 0);
    if (n > 6 && this.monsterT === null) this.monsterT = NOW;
    if (n <= 6) this.monsterT = null;
    if (!silent) {
      const names = this.layers.map(l => ING[l.k].name.toLowerCase());
      this.say(this.closed ? `Burger fermé : ${n} couche${n > 1 ? 's' : ''}, ${euro(this.target)}${n > 6 ? ' — un vrai monstre !' : '.'}` : n ? `${n} couche${n > 1 ? 's' : ''} : ${names.slice(-3).join(', ')}${n > 3 ? '…' : ''}` : '');
    }
  },
  update() {
    let y = DATA.bun.bottom.h - 3;
    const all = [this.base, ...this.layers, ...(this.closed ? [this.closed] : [])];
    all.forEach((l, i) => {
      const h = l.k === 'bunb' ? DATA.bun.bottom.h : l.k === 'bunt' ? DATA.bun.top.h : ING[l.k].h;
      const by = i === 0 ? 0 : y;
      const d = NOW - l.born, D = l.k === 'bunt' ? .7 : .55, p = RM ? 1 : clamp(d / D);
      const off = (1 - ease.bounce(p)) * 380;
      const land = d - D * .36, sq = !RM && land > 0 && land < .25 ? Math.sin(land / .25 * Math.PI) * .12 : 0;
      l.el.style.transform = `translate(-50%, ${(-(by + off)).toFixed(1)}px) scale(${(1 + sq * .5).toFixed(3)}, ${(1 - sq).toFixed(3)})`;
      l.el.style.zIndex = i + 1;
      if (i > 0) y += h - 3;
    });
    const k = ease.out(clamp((NOW - this.chg) / .45));
    this.shown = lerp(this.from, this.target, RM ? 1 : k);
    setText($('#bPrice'), euro(this.shown));
    const cm = this.cm;
    setText($('#bCm'), `${cm.toFixed(1).replace('.', ',')} cm`);
    $('#bRule').style.height = `${clamp(cm / 16 * 100, 0, 100).toFixed(1)}%`;
    const m = $('#monster');
    if (this.monsterT !== null) {
      const d = NOW - this.monsterT, e = RM ? 1 : ease.back(clamp(d / .45));
      m.style.visibility = 'visible';
      m.style.transform = `rotate(${(-8 + (RM ? 0 : Math.sin(NOW * 4) * 4)).toFixed(2)}deg) scale(${e.toFixed(3)})`;
    } else m.style.visibility = 'hidden';
  },
};

/* ---------------- 4. Précommande coupe-file ---------------- */
const coupe = {
  qty: {}, slot: null, ticket: null,
  init() {
    const T = today();
    let nx = T; for (let k = 1; k <= 7; k++) { const d = (T + k) % 7; if (DATA.spots[d].hours.length) { nx = d; break; } }
    this.places = [T, nx]; this.place = T;
    this.calledBase = 40 + Math.floor(Date.now() / 60000) % 30;
    $('#cPlace').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { this.place = +b.dataset.i; this.slot = null; this.renderPlace(); this.renderSlots(); } });
    $('#cSlots').addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.disabled) { this.slot = b.dataset.s; this.renderSlots(); setText($('#cSlotErr'), ''); } });
    $('#cItems').innerHTML = DATA.menu.map(m => `<li class="item"><div><b>${m.name}${m.tag ? `<span class="tagj">${m.tag}</span>` : ''}</b><small>${m.desc} · ${euro(m.price)}</small></div><div class="stepper" role="group" aria-label="Quantité de ${m.name}"><button type="button" data-id="${m.id}" data-d="-1" aria-label="Retirer un ${m.name}">−</button><output id="q-${m.id}" aria-live="polite">0</output><button type="button" data-id="${m.id}" data-d="1" aria-label="Ajouter un ${m.name}">+</button></div></li>`).join('');
    $('#cItems').addEventListener('click', e => { const b = e.target.closest('button'); if (b) this.add(b.dataset.id, +b.dataset.d); });
    $('#cName').addEventListener('input', () => { $('#cName').removeAttribute('aria-invalid'); setText($('#cNameErr'), ''); });
    $('#cForm').addEventListener('submit', e => { e.preventDefault(); this.submit(); });
    this.renderPlace(); this.renderSlots(); this.total();
  },
  renderPlace() {
    const T = today();
    $('#cPlace').innerHTML = this.places.map(i => { const s = DATA.spots[i]; return `<button type="button" data-i="${i}" aria-pressed="${i === this.place}"><b>${i === T ? "Aujourd'hui" : s.day}</b>${s.name}<br>${s.city}</button>`; }).join('');
  },
  slots(i) {
    const s = DATA.spots[i], c = clock(), out = [];
    for (const [a, b] of s.hours) for (let m = toMin(a) + 15; m <= toMin(b) - 15; m += 15) {
      const label = `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
      const past = i === c.dow && m < c.min + 15;
      const full = strHash(s.short + label) % 5 === 0;
      out.push({label, past, full});
    }
    return out.filter(x => !x.past).slice(0, 10);
  },
  renderSlots() {
    const list = this.slots(this.place);
    $('#cSlots').innerHTML = list.length ? list.map(s => `<button type="button" class="chip" data-s="${s.label}" aria-pressed="${s.label === this.slot}" ${s.full ? 'disabled aria-label="' + fmtH(s.label) + ', complet"' : ''}>${fmtH(s.label)}</button>`).join('') : '<p style="margin:0;font-weight:700">Plus de créneau aujourd\'hui : choisissez l\'autre emplacement.</p>';
  },
  firstSlot() { return $('#cSlots .chip:not(:disabled)'); },
  add(id, d) { this.qty[id] = clamp((this.qty[id] || 0) + d, 0, 9); setText($('#q-' + id), String(this.qty[id])); setText($('#cItemErr'), ''); this.total(); },
  total() { this.sum = DATA.menu.reduce((s, m) => s + (this.qty[m.id] || 0) * m.price, 0); this.tFrom = this.tShown ?? 0; this.tChg = NOW; },
  called() { return this.calledBase + Math.floor(NOW / 2.6); },
  submit() {
    let ok = true;
    if (!this.slot) { setText($('#cSlotErr'), 'Choisissez un créneau de retrait.'); ok = false; }
    if (!this.sum) { setText($('#cItemErr'), 'Ajoutez au moins un article.'); ok = false; }
    const name = $('#cName').value.trim();
    if (name.length < 2) { setText($('#cNameErr'), 'Indiquez votre prénom pour l\'appel au camion.'); $('#cName').setAttribute('aria-invalid', 'true'); ok = false; }
    if (!ok) { (this.slot ? (this.sum ? $('#cName') : $('#cItems button')) : $('#cSlots button:not(:disabled)'))?.focus(); return; }
    const num = this.called() + 9, s = DATA.spots[this.place];
    const items = DATA.menu.filter(m => this.qty[m.id]).map(m => `${this.qty[m.id]} × ${m.name}`).join(', ');
    this.ticket = {num, born: NOW};
    const tk = $('#ticket');
    tk.innerHTML = `<div class="t-top"><div><small>Ticket coupe-file</small><div class="num">N° ${pad3(num)}</div><strong>${esc(name)}</strong></div><div class="qr" role="img" aria-label="QR code du ticket ${pad3(num)}">${qr(num + name)}</div></div>
      <dl><dt>Où</dt><dd>${s.name}, ${s.city}</dd><dt>Retrait</dt><dd>${fmtH(this.slot)}</dd><dt>Commande</dt><dd>${items}</dd><dt>Total</dt><dd>${euro(this.sum)} · paiement au camion</dd></dl>
      <div class="ahead" id="tAhead"></div><div class="prog"><i id="tProg"></i></div><p class="fine">Aucune commande réelle n'est passée.</p>`;
    tk.hidden = false; $('#tEmpty').hidden = true;
  },
  update() {
    const c = this.called(), d = NOW - Math.floor(NOW / 2.6) * 2.6;
    setText($('#called'), pad3(c));
    const b = !RM && NOW > 2.6 ? Math.exp(-d * 8) : 0;
    $('#called').style.transform = `scale(${(1 + .14 * b).toFixed(3)})`;
    const k = ease.out(clamp((NOW - this.tChg) / .4));
    this.tShown = lerp(this.tFrom, this.sum, RM ? 1 : k);
    setText($('#cTotal'), euro(this.tShown));
    if (this.ticket) {
      const p = RM ? 1 : clamp((NOW - this.ticket.born) / 1.15), e = ease.out(p);
      const jit = p < 1 ? Math.sin(NOW * 60) * 1.2 : 0;
      $('#ticket').style.transform = `translate(${jit.toFixed(1)}px, ${(-(1 - e) * 100).toFixed(2)}%)`;
      const ahead = this.ticket.num - c;
      setText($('#tAhead'), ahead > 0 ? `Plus que ${ahead} numéro${ahead > 1 ? 's' : ''} avant vous` : 'C\'est à vous ! Présentez ce ticket au camion.');
      $('#tProg').style.width = `${clamp(1 - ahead / 9) * 100}%`;
    }
  },
};
function qr(seed) {
  const N = 25, cells = [];
  let s = strHash(String(seed));
  const rnd = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
  const finder = (x, y) => (x < 7 && y < 7) || (x >= N - 7 && y < 7) || (x < 7 && y >= N - 7);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let on;
    if (finder(x, y)) { const fx = x >= N - 7 ? x - (N - 7) : x, fy = y >= N - 7 ? y - (N - 7) : y; on = fx === 0 || fy === 0 || fx === 6 || fy === 6 || (fx > 1 && fx < 5 && fy > 1 && fy < 5); }
    else if ((x === 7 || y === 7) && (x < 8 && y < 8)) on = false;
    else on = rnd() > .52;
    if (on) cells.push(`M${x} ${y}h1v1h-1z`);
  }
  return `<svg viewBox="0 0 ${N} ${N}" shape-rendering="crispEdges"><path d="${cells.join('')}" fill="#15120E"/></svg>`;
}

/* ---------------- 5. Privatisation ---------------- */
const priv = {
  step: 1, event: null, guests: 80, formula: null, opts: new Set(), rows: {},
  shown: 0, from: 0, chg: -9,
  init() {
    $('#pEv').innerHTML = DATA.events.map(e => `<button type="button" data-id="${e.id}" aria-pressed="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${e.icon}</svg>${e.name}</button>`).join('');
    $('#pFr').innerHTML = DATA.formulas.map(f => `<button type="button" data-id="${f.id}" aria-pressed="false"><b>${f.name}</b><span>${f.desc}</span><strong>${f.price} €</strong></button>`).join('');
    $('#pOpt').innerHTML = DATA.options.map(o => `<button type="button" class="chip" data-id="${o.id}" aria-pressed="false">${o.name} · ${o.per ? '+' + o.per + ' €/pers.' : '+' + o.flat + ' €'}</button>`).join('');
    $('#pEv').addEventListener('click', e => { const b = e.target.closest('button'); if (b) this.setEvent(b.dataset.id); });
    $('#pFr').addEventListener('click', e => { const b = e.target.closest('button'); if (b) this.setFormula(b.dataset.id); });
    $('#pOpt').addEventListener('click', e => { const b = e.target.closest('button'); if (b) this.toggleOpt(b.dataset.id); });
    $('#pGuests').addEventListener('input', e => this.setGuests(+e.target.value));
    $('#pDate').addEventListener('change', () => this.changed());
    $('#pNext').addEventListener('click', () => this.next());
    $('#pBack').addEventListener('click', () => this.go(this.step - 1));
    const ticks = $('#gTicks'); let h = '';
    for (let i = 0; i <= 10; i++) { const a = Math.PI * (1 - i / 10), x1 = 150 + Math.cos(a) * 104, y1 = 150 - Math.sin(a) * 104, x2 = 150 + Math.cos(a) * 136, y2 = 150 - Math.sin(a) * 136; h += `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}"/>`; }
    ticks.innerHTML = h;
    this.arcLen = $('#gArc').getTotalLength(); $('#gArc').style.strokeDasharray = `${this.arcLen} ${this.arcLen}`;
    this.go(1); this.changed();
  },
  setEvent(id) { this.event = id; $$('#pEv button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.id === id))); setText($('#pErr'), ''); this.changed(); },
  setGuests(n) { this.guests = n; $('#pGuests').value = n; setText($('#pGuestsOut'), String(n)); this.changed(); },
  setFormula(id) { this.formula = id; $$('#pFr button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.id === id))); setText($('#pErr'), ''); this.changed(); },
  toggleOpt(id) { this.opts.has(id) ? this.opts.delete(id) : this.opts.add(id); $$('#pOpt button').forEach(b => b.setAttribute('aria-pressed', String(this.opts.has(b.dataset.id)))); this.changed(); },
  go(s) {
    this.step = clamp(s, 1, 5);
    $$('#pForm .pane').forEach(p => p.hidden = +p.dataset.step !== this.step);
    $$('#pSteps li').forEach((li, i) => { li.classList.toggle('on', i + 1 === this.step); li.classList.toggle('done', i + 1 < this.step); });
    $('#pBack').style.visibility = this.step > 1 && this.step < 5 ? 'visible' : 'hidden';
    $('#pNext').hidden = this.step === 5;
    setText($('#pNext'), this.step === 4 ? 'Envoyer la demande' : 'Suivant');
    setText($('#pErr'), '');
  },
  next() {
    if (this.step === 1 && !this.event) return setText($('#pErr'), 'Choisissez un type d\'événement.');
    if (this.step === 3 && !this.formula) return setText($('#pErr'), 'Choisissez une formule.');
    if (this.step === 4) {
      const n = $('#pName').value.trim(), m = $('#pMail').value.trim();
      let ok = true;
      setText($('#pNameErr'), n.length < 2 ? 'Indiquez votre nom.' : ''); if (n.length < 2) ok = false;
      const okM = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(m); setText($('#pMailErr'), okM ? '' : 'Adresse e-mail invalide.'); if (!okM) ok = false;
      if (!ok) return;
    }
    this.go(this.step + 1);
  },
  budget() {
    const f = DATA.formulas.find(x => x.id === this.formula), per = f ? f.price : 14;
    let b = DATA.travel + this.guests * per;
    for (const o of DATA.options) if (this.opts.has(o.id)) b += o.per ? o.per * this.guests : o.flat;
    return b;
  },
  changed() {
    this.from = this.shown; this.target = this.budget(); this.chg = NOW;
    const f = DATA.formulas.find(x => x.id === this.formula), ev = DATA.events.find(x => x.id === this.event);
    const date = $('#pDate').value ? new Date($('#pDate').value + 'T12:00').toLocaleDateString('fr-FR', {day: 'numeric', month: 'long', year: 'numeric'}) : null;
    const rows = [
      ['ev', 'Événement', ev && ev.name],
      ['guests', 'Invités', (this.step > 1 || this.event) && `${this.guests} personnes`],
      ['date', 'Date', date],
      ['fr', 'Formule', f && `${f.name} · ${f.price} €/pers.`],
      ['opt', 'Options', this.opts.size ? DATA.options.filter(o => this.opts.has(o.id)).map(o => o.name).join(', ') : null],
      ['travel', 'Déplacement Île-de-France', `${DATA.travel} €`],
    ];
    const dl = $('#recap');
    for (const [k, label, val] of rows) {
      let r = this.rows[k];
      if (val && !r) { r = this.rows[k] = {el: document.createElement('div'), born: NOW}; r.el.innerHTML = `<dt>${label}</dt><dd></dd>`; }
      if (!val && r) { r.el.remove(); delete this.rows[k]; continue; }
      if (r) { setText(r.el.lastElementChild, val); }
    }
    dl.replaceChildren(...rows.map(([k]) => this.rows[k]?.el).filter(Boolean));
    setText($('#gPer'), f ? `soit ${Math.round(this.target / this.guests)} € par invité` : 'estimation, base formule Classique');
  },
  update() {
    const k = ease.out(clamp((NOW - this.chg) / .6));
    this.shown = lerp(this.from, this.target, RM ? 1 : k);
    const frac = clamp(this.shown / 10000);
    $('#gArc').style.strokeDashoffset = (this.arcLen * (1 - frac)).toFixed(1);
    const wob = RM ? 0 : Math.sin(NOW * 9) * .6 * (1 - k);
    $('#gNeedle').setAttribute('transform', `rotate(${(-90 + 180 * frac + wob).toFixed(2)} 150 150)`);
    setText($('#gVal'), `${Math.round(this.shown).toLocaleString('fr-FR')} €`);
    for (const r of Object.values(this.rows)) {
      const e = RM ? 1 : ease.back(clamp((NOW - r.born) / .45));
      r.el.style.opacity = clamp(e).toFixed(3); r.el.style.transform = e >= 1 ? '' : `translateX(${((1 - e) * 40).toFixed(1)}px)`;
    }
  },
};

/* ---------------- 6. Alertes ---------------- */
const alerts = {
  radius: 3, n: null,
  init() {
    $('#aRad').innerHTML = [1, 3, 5].map(r => `<button type="button" class="chip" data-r="${r}" aria-pressed="${r === this.radius}">${r} km</button>`).join('');
    $('#aRad').addEventListener('click', e => { const b = e.target.closest('button'); if (b) this.setRadius(+b.dataset.r); });
    $('#aForm').addEventListener('submit', e => { e.preventDefault(); this.activate(); });
    $('#aCity').addEventListener('input', () => { $('#aCity').removeAttribute('aria-invalid'); setText($('#aErr'), ''); });
  },
  setRadius(r) { this.radius = r; $$('#aRad button').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.r === r))); },
  activate() {
    const city = $('#aCity').value.trim();
    if (city.length < 2) { setText($('#aErr'), 'Indiquez une commune (ex. : Vincennes).'); $('#aCity').setAttribute('aria-invalid', 'true'); $('#aCity').focus(); return; }
    const T = today(), s = DATA.spots[T], h = s.hours[0];
    const early = $('#aEarly').checked;
    this.n = {born: NOW, t1: `Le camion arrive à 600 m de ${city} ! ${s.name}, ${s.city.replace(/ \(\d+\)/, '')} · ${fmtH(h[0])} – ${fmtH(h[1])}. Burger du jour : le Doré Fumé.`,
      t2: `${early ? 'Rappel : ouverture dans 30 min. ' : ''}Plus que 14 Doré Fumé — réservez-en un en coupe-file.`};
    setText($('#aLive'), `Alertes activées pour ${city}, rayon ${this.radius} km. Exemple de notification : ${this.n.t1}`);
    setText($('#aGo'), 'Alertes activées ✓');
  },
  update() {
    const c = clock();
    const hh = Math.floor(c.min / 60), mm = Math.floor(c.min % 60);
    setText($('#phTime'), `${hh}:${String(mm).padStart(2, '0')}`); setText($('#phDate'), c.date);
    const n1 = $('#n1'), n2 = $('#n2');
    if (!this.n) { n1.style.visibility = n2.style.visibility = 'hidden'; $('#phEmpty').style.opacity = .6; return; }
    $('#phEmpty').style.opacity = 0;
    const d = NOW - this.n.born;
    const place = (el, dd, top, txt, pEl) => {
      if (dd < 0) { el.style.visibility = 'hidden'; return; }
      const p = RM ? 1 : clamp(dd / .7), e = ease.bounce(p);
      el.style.visibility = 'visible';
      el.style.top = `${top}px`;
      el.style.transform = `translateY(${((1 - e) * -(top + 140)).toFixed(1)}px)`;
      const chars = RM ? txt.length : Math.floor(clamp((dd - .4) * 80, 0, txt.length));
      setText(pEl, txt.slice(0, chars) + (chars < txt.length ? '▍' : ''));
    };
    const small = innerWidth < 560;
    place(n1, d, small ? 180 : 214, this.n.t1, $('#n1t'));
    place(n2, d - 2.4, small ? 300 : 344, this.n.t2, $('#n2t'));
  },
};

/* ---------------- Menu mobile ---------------- */
function initMenu() {
  const btn = $('#menuBtn'), nav = $('#nav');
  const set = o => { nav.classList.toggle('open', o); btn.setAttribute('aria-expanded', String(o)); btn.setAttribute('aria-label', o ? 'Fermer le menu' : 'Ouvrir le menu'); };
  btn.addEventListener('click', () => set(!nav.classList.contains('open')));
  nav.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { set(false); btn.focus(); } });
}

/* le camion part vers l'emplacement du jour quand la carte apparaît à l'écran */
function initAuto() {
  const sec = $('#ou');
  if (!('IntersectionObserver' in window)) { map.drive(today()); return; }
  const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); if (!map.route) map.drive(today()); } }, {threshold: .3});
  io.observe(sec);
}

/* ---------------- Boucle ---------------- */
function frame(t) {
  NOW = t;
  const vh = innerHeight;
  updateReveal(vh);
  hero.update(vh);
  bands.update();
  map.update();
  live.update();
  builder.update();
  coupe.update();
  priv.update();
  alerts.update();
  updatePress();
  const st = status(clock()), hp = $('#heroPill');
  hp.classList.toggle('closed', !st.open); setText(hp.lastElementChild, st.text);
}


initReveal(); hero.init(); bands.init(); map.init(); live.init(); builder.init(); coupe.init(); priv.init(); alerts.init(); initMenu(); initAuto();
addEventListener('resize', () => { hero.resize(); bands.measure(); });

{
  /* horloge d'animation : arrêtée quand l'onglet est masqué ou que le bouton pause est actif ;
   après un geste de l'utilisateur, elle tourne 6 s pour jouer la réponse, même en pause. */
  const ROOT = document.documentElement;
  let CLOCK = 0, LAST = performance.now(), AWAKE = 0;
  ['pointerdown', 'keydown', 'input'].forEach(k => addEventListener(k, () => { AWAKE = performance.now() + 6000; }, {capture: true, passive: true}));
  const loop = now => {
    if (!document.hidden && (!ROOT.classList.contains('is-paused') || now < AWAKE)) CLOCK += Math.min(.1, Math.max(0, now - LAST) / 1000);
    LAST = now; frame(CLOCK); requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
document.fonts.ready.then(() => { bands.measure(); hero.resize(); frame(NOW); });
})();

/* ---------- bouton pause des animations (WCAG 2.2.2) ---------- */
(() => {
  const b = document.getElementById('pauseBtn');
  if (!b) return;
  const lbl = b.querySelector('.sr-only');
  const set = v => {
    document.documentElement.classList.toggle('is-paused', v);
    b.setAttribute('aria-pressed', String(v));
    lbl.textContent = v ? 'Relancer les animations' : 'Mettre en pause les animations';
    b.title = lbl.textContent;
  };
  b.addEventListener('click', () => set(b.getAttribute('aria-pressed') !== 'true'));
  set(false);
})();
