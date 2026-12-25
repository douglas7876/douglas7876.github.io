const startBtn = document.getElementById('startBtn');
const hero = document.querySelector('.hero');

// The page order, same as the dock
const pages = ['about', 'projects', 'edits', 'education', 'contact'];
let current = null;   // the page showing right now
let busy = false;     // true while a slide is happening

const indicator = document.getElementById('dockIndicator');

// Gerakkan pill berwarna ke butang page yang aktif
function updateDock(id) {
  document.querySelectorAll('.dock a').forEach(link => {
    link.classList.toggle('current', link.getAttribute('href') === '#' + id);
  });

  const active = document.querySelector('.dock a.current');
  indicator.style.left = active.offsetLeft + 'px';
  indicator.style.top = active.offsetTop + 'px';
  indicator.style.width = active.offsetWidth + 'px';
  indicator.style.height = active.offsetHeight + 'px';
  indicator.dataset.theme = id;                // pill changes to this page's look
  indicator.innerHTML = pillScenes[id] || '';  // little moving scene inside the pill
  burst(active, id);                           // bits fly out of the button
}

function goTo(id) {
  if (id === current || busy) return;   // same page, or a transition is still playing: do nothing
  busy = true;
  updateDock(id);
  const next = document.getElementById(id);

  // play this page's own transition; swap the pages while the screen is covered
  const total = playTransition(id, () => {
    if (current === null) {
      // first time (after Start): hide the Start page, show the dock
      hero.classList.remove('slide-in-left');
      document.body.classList.add('started');
    } else {
      document.getElementById(current).classList.remove('active', 'slide-out-left', 'slide-out-right', 'slide-in-left', 'slide-in-right');
    }
    next.classList.add('active');
    next.scrollTop = 0;   // page baru sentiasa mula dari atas
    current = id;
  });
  setTimeout(() => { busy = false; }, total);
}

// ===== PAGE TRANSITIONS: one for each page =====
// swapAt = when the screen is fully covered (ms), total = how long it lasts
const t = (en, ms) => document.body.classList.contains('lang-ms') ? ms : en;   // English or Malay
const bird = '<svg viewBox="0 0 34 12"><path d="M1 10 Q8 1 17 9 Q26 1 33 10"/></svg>';
const cityBars = () => {
  let html = '';
  const n = 12, cols = ['#4f64a6', '#5e74b8', '#6d82c4'];
  for (let i = 0; i < n; i++) {
    html += `<div class="bar" style="left:${i * 100 / n}vw; width:calc(${100 / n}vw + 2px); background-color:${cols[i % 3]}; animation-delay:${i * 30}ms"></div>`;
  }
  return html;
};
const pageTransitions = {
  about: { swapAt: 750, total: 1500, html: () =>
    '<div class="sunfill"></div>' +
    `<div class="bird" style="top:22%; animation-delay:0s">${bird}</div>` +
    `<div class="bird" style="top:27%; left:4vw; animation-delay:.08s">${bird}</div>` +
    `<div class="bird" style="top:18%; left:8vw; animation-delay:.15s">${bird}</div>` +
    `<div class="trans-label">${t('Who am I', 'Siapa Saya')}<small>${t('sunset island', 'pulau senja')}</small></div>` },
  projects: { swapAt: 820, total: 1750, html: () =>
    cityBars() + `<div class="trans-label">${t('Projects', 'Projek')}<small>${t('six little worlds', 'enam dunia kecil')}</small></div>` },
  edits: { swapAt: 800, total: 1600, html: () =>
    '<div class="lb top"></div><div class="lb bottom"></div><div class="leader"><span>3</span><span>2</span><span>1</span></div>' },
  education: { swapAt: 900, total: 1700, html: () =>
    `<div class="tow"><div class="banner"><div class="banner-text">${t('Education', 'Pendidikan')}<small>${t('Sabah to KL', 'Sabah ke KL')}</small></div></div><div class="rope"></div><div class="tplane"></div></div>` },
  contact: { swapAt: 900, total: 1800, html: () =>
    '<div class="env"><div class="env-back"></div><div class="env-side"></div><div class="env-side r"></div><div class="env-bottom"></div>' +
    `<div class="env-flap"></div><div class="seal">✉</div><div class="env-to">${t("Let's work together", 'Jom bekerja bersama')}</div></div>` },
  home: { swapAt: 800, total: 1600, html: () => {
    let bubbles = '';
    for (let i = 0; i < 12; i++) bubbles += `<i class="bubble" style="left:${5 + i * 8}vw; animation-delay:${0.1 + (i % 4) * 0.12}s; transform:scale(${0.6 + (i % 3) * 0.3})"></i>`;
    return `<div class="sea"></div>${bubbles}<div class="shark"></div>` +
      `<div class="trans-label">${t('Welcome back', 'Selamat kembali')}<small>${t('to the beach', 'ke pantai')}</small></div>`;
  } },
};
const pageTrans = document.createElement('div');   // the layer that plays the transition
pageTrans.className = 'page-trans';
document.body.appendChild(pageTrans);

function playTransition(id, swap) {
  const t = pageTransitions[id];
  pageTrans.className = 'page-trans run t-' + id;
  pageTrans.innerHTML = t.html();
  setTimeout(swap, t.swapAt);
  setTimeout(() => { pageTrans.className = 'page-trans'; pageTrans.innerHTML = ''; }, t.total);
  return t.total;
}

// Start emoji: go to Who am I
startBtn.addEventListener('click', () => goTo('about'));

// Dock buttons and "View my projects"
document.querySelectorAll('a[href^="#"]').forEach(link => {
  link.addEventListener('click', event => {
    event.preventDefault();
    goTo(link.getAttribute('href').slice(1));
  });
});

// Kalau saiz skrin berubah (contoh: phone dipusing), betulkan kedudukan pill
window.addEventListener('resize', () => {
  if (current) updateDock(current);
});

// ===== PROJECT PAPERS =====
const papers = document.querySelectorAll('.paper');
const paperCount = document.getElementById('paperCount');
let paperIndex = 0;      // kertas yang sedang di atas
let flipping = false;    // true masa kertas sedang diselak

function turnPaper(step) {
  if (flipping) return;
  flipping = true;

  const oldPaper = papers[paperIndex];
  paperIndex = (paperIndex + step + papers.length) % papers.length;
  const newPaper = papers[paperIndex];
  paperCount.textContent = (paperIndex + 1) + ' / ' + papers.length;
  document.getElementById('projects').dataset.p = paperIndex;                    // background colour
  document.dispatchEvent(new CustomEvent('project-change', { detail: paperIndex })); // 3D slides

  // old card fades back, new card comes in its own way (see CARD TRANSITIONS in style.css)
  oldPaper.classList.remove('active');
  oldPaper.classList.add('card-out');
  newPaper.classList.add('active', 'card-in');

  // when the animations are done, tidy up the classes
  setTimeout(() => {
    oldPaper.classList.remove('card-out');
    newPaper.classList.remove('card-in');
    flipping = false;
  }, 1100);
}

document.getElementById('nextBtn').addEventListener('click', () => turnPaper(1));
document.getElementById('prevBtn').addEventListener('click', () => turnPaper(-1));



// ===== EDUCATION TABS =====
document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', () => {
    // Buang 'active' dari semua tab dan semua isi
    document.querySelectorAll('.tab, .tab-panel').forEach(el => {
      el.classList.remove('active');
    });

    // Aktifkan tab yang ditekan, dan isi yang sepadan
    tab.classList.add('active');
    document.getElementById(tab.dataset.tab).classList.add('active');
  });
});

// ===== LANGUAGE SWITCH (EN / BM) =====
const langBtn = document.getElementById('langBtn');

function setLanguage(lang) {
  document.body.classList.toggle('lang-ms', lang === 'ms');
  document.documentElement.lang = lang;               // beritahu browser bahasa page
  try { localStorage.setItem('lang', lang); } catch (e) {}
  if (current) updateDock(current);                   // butang dock tukar lebar, jadi betulkan pill
}

langBtn.addEventListener('click', () => {
  setLanguage(document.body.classList.contains('lang-ms') ? 'en' : 'ms');
});

// Guna bahasa yang dipilih masa lawatan lepas
let savedLang = 'en';
try { savedLang = localStorage.getItem('lang') || 'en'; } catch (e) {}
setLanguage(savedLang);

// ===== HOME BUTTON: balik ke page Start =====
function goHome() {
  if (current === null || busy) return;
  busy = true;

  // the Home button jumps and bubbles fly out
  const homeBtn = document.getElementById('homeBtn');
  homeBtn.classList.remove('pop'); void homeBtn.offsetWidth; homeBtn.classList.add('pop');
  burst(homeBtn, 'home');

  // sea wave covers the screen, then the beach page shows
  const total = playTransition('home', () => {
    document.getElementById(current).classList.remove('active', 'slide-out-left', 'slide-out-right', 'slide-in-left', 'slide-in-right');
    document.body.classList.remove('started');   // page Start muncul, dock turun

    // Kosongkan dock: tiada butang aktif, pill hilang
    document.querySelectorAll('.dock a').forEach(link => link.classList.remove('current'));
    indicator.style.width = '0px';
    current = null;
  });
  setTimeout(() => { busy = false; }, total);
}

document.getElementById('homeBtn').addEventListener('click', goHome);

// NEW: a tiny scene inside the pill for each page
const pillScenes = {
  about:     '<i class="cloud"></i><i class="cloud c2"></i><i class="sun"></i>',
  projects:  '<i class="bld b1"></i><i class="bld b2"></i><i class="bld b3"></i><i class="bld b4"></i><i class="bld b5"></i>',
  edits:     '<i class="star s1"></i><i class="star s2"></i><i class="star s3"></i><i class="star s4"></i><i class="film"></i>',
  education: '<i class="cloud"></i><i class="plane"></i>',
  contact:   '<i class="wave"></i><i class="env"></i>',
};
// NEW: what flies out when you click
const pillBurst = {
  about:     { bits: ['●', '●', '✦'], colors: ['#ffd27a', '#ff9a6b', '#fff1b8'] },
  projects:  { bits: ['■', '▪'],      colors: ['#9fb0e0', '#ffe7a3', '#5e74b8'] },
  edits:     { bits: ['★', '✦'],      colors: ['#fff6c8', '#ffcf8a', '#b9a4ff'] },
  education: { bits: ['✎', '▪', '✈'], colors: ['#ffffff', '#5fb4ef', '#ffcc33'] },
  contact:   { bits: ['✉', '♥'],      colors: ['#fffaf0', '#e2584d', '#ffd27a'] },
  home:      { bits: ['○', '◦', '✦'], colors: ['#2f8fc4', '#7fd3ff', '#f0a020'] },   // bubbles + sparkle
};

function burst(link, theme) {
  const r = link.getBoundingClientRect(), cfg = pillBurst[theme];
  for (let i = 0; i < 10; i++) {
    const s = document.createElement('span');
    s.className = 'burst';
    s.textContent = cfg.bits[i % cfg.bits.length];
    s.style.color = cfg.colors[i % cfg.colors.length];
    s.style.left = (r.left + r.width / 2) + 'px';
    s.style.top = (r.top + r.height / 2) + 'px';
    document.body.appendChild(s);
    const a = -Math.PI * (0.1 + 0.8 * Math.random());            // mostly upwards
    const d = 30 + Math.random() * 40;
    s.animate([
      { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 },
      { transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d}px)) scale(0.4) rotate(${Math.random() * 180}deg)`, opacity: 0 },
    ], { duration: 700 + Math.random() * 300, easing: 'cubic-bezier(.2,.8,.3,1)' }).onfinish = () => s.remove();
  }
}

// ===== MUSIC: soft background music made by the browser, a different mood for each page =====
// (no song file needed, so no copyright problems; it only starts when the visitor presses the music button)
const MOODS = {
  //          root note, scale (semitones), seconds between notes, note sound, pad/pluck volume, background noise, extra sounds
  home:      { root: 62, scale: [0, 2, 4, 7, 9],  step: 0.8,  wave: 'triangle', pad: 0.05, pluck: 0.07, noise: 'waves',  extra: 'gulls' },
  about:     { root: 57, scale: [0, 3, 5, 7, 10], step: 1.05, wave: 'sine',     pad: 0.07, pluck: 0.08, noise: 'wind',   extra: null },
  projects:  { root: 60, scale: [0, 2, 4, 7, 11], step: 0.5,  wave: 'square',   pad: 0.04, pluck: 0.035, noise: 'hum',   extra: 'beeps' },
  edits:     { root: 55, scale: [0, 3, 5, 7, 10], step: 1.3,  wave: 'sine',     pad: 0.06, pluck: 0.07, noise: null,     extra: 'crickets' },
  education: { root: 64, scale: [0, 2, 4, 7, 9],  step: 0.6,  wave: 'triangle', pad: 0.045, pluck: 0.07, noise: 'breeze', extra: 'birds' },
  contact:   { root: 60, scale: [0, 2, 4, 7, 9],  step: 0.95, wave: 'sine',     pad: 0.06, pluck: 0.07, noise: 'waves',  extra: 'bells' },
};

function makeMusic(ctx, out) {
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const master = ctx.createGain(); master.gain.value = 1.2; master.connect(out);
  // a soft echo shared by all moods
  const echo = ctx.createDelay(2); echo.delayTime.value = 0.38;
  const echoBack = ctx.createGain(); echoBack.gain.value = 0.32;
  const echoOut = ctx.createGain(); echoOut.gain.value = 0.35;
  echo.connect(echoBack); echoBack.connect(echo); echo.connect(echoOut); echoOut.connect(master);
  // white noise, used for waves / wind / hum
  const noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const nd = noiseBuf.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;

  let mood = null, bus = null, noiseNode = null, chordAt = 0, noteAt = 0, extraAt = 0, chordIx = 0;

  function note(dest, freq, t, dur, vol, wave = 'sine', attack = 0.01) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = wave; o.frequency.value = freq;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.05);
    return g;
  }
  function sweep(dest, f1, f2, t, dur, vol) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.05);
  }
  function startNoise(kind, dest) {
    if (!kind) return null;
    const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const f = ctx.createBiquadFilter(), g = ctx.createGain();
    const set = { waves: ['lowpass', 900, 0.10], wind: ['bandpass', 500, 0.05], hum: ['lowpass', 160, 0.06], breeze: ['bandpass', 1400, 0.025] }[kind];
    f.type = set[0]; f.frequency.value = set[1]; g.gain.value = set[2];
    if (kind === 'waves' || kind === 'wind' || kind === 'breeze') {   // slow swell, like waves coming in
      const lfo = ctx.createOscillator(), depth = ctx.createGain();
      lfo.frequency.value = kind === 'waves' ? 0.11 : 0.06; depth.gain.value = set[2] * 0.9;
      lfo.connect(depth); depth.connect(g.gain); lfo.start();
    }
    src.connect(f); f.connect(g); g.connect(dest); src.start();
    return src;
  }
  function extra(kind, dest, t) {
    if (kind === 'gulls') { sweep(dest, 1900, 1150, t, 0.35, 0.03); sweep(dest, 1800, 1100, t + 0.45, 0.4, 0.025); return 6 + Math.random() * 6; }
    if (kind === 'birds') { for (let i = 0; i < 3; i++) sweep(dest, 3400 + Math.random() * 1200, 4800, t + i * 0.12, 0.08, 0.02); return 2.5 + Math.random() * 3; }
    if (kind === 'crickets') { for (let i = 0; i < 6; i++) note(dest, 4600, t + i * 0.07, 0.04, 0.012, 'sine', 0.005); return 0.9 + Math.random() * 0.8; }
    if (kind === 'bells') { note(dest, hz(mood.root + 31 + [0, 4, 7][Math.floor(Math.random() * 3)]), t, 3.5, 0.03, 'sine'); return 4 + Math.random() * 4; }
    if (kind === 'beeps') { note(dest, hz(mood.root + 36), t, 0.12, 0.012, 'square'); note(dest, hz(mood.root + 43), t + 0.15, 0.12, 0.01, 'square'); return 5 + Math.random() * 5; }
    return 999;
  }

  function setMood(id) {
    if (!MOODS[id] || (mood && mood === MOODS[id])) return;
    const t = ctx.currentTime;
    if (bus) {   // fade the old mood out
      const old = bus, oldNoise = noiseNode;
      old.gain.cancelScheduledValues(t); old.gain.setValueAtTime(old.gain.value, t); old.gain.linearRampToValueAtTime(0, t + 1.5);
      setTimeout(() => { try { oldNoise && oldNoise.stop(); } catch (e) {} old.disconnect(); }, 1700);
    }
    mood = MOODS[id];
    bus = ctx.createGain(); bus.gain.setValueAtTime(0, t); bus.gain.linearRampToValueAtTime(1, t + 1.5);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400;
    bus.connect(lp); lp.connect(master); lp.connect(echo);
    noiseNode = startNoise(mood.noise, bus);
    chordAt = t; noteAt = t + 0.5; extraAt = t + 1.5; chordIx = 0;
  }

  // look a little ahead and schedule the next notes
  function tick(until) {
    if (!mood) return;
    const m = mood, sc = m.scale;
    const pick = (i) => m.root + sc[((i % sc.length) + sc.length) % sc.length] + 12 * Math.floor(i / sc.length);
    while (chordAt < until) {           // soft pad chord every 6 seconds
      const base = [0, 3, 1, 4][chordIx % 4];
      [0, 2, 4].forEach((k) => {
        const f = hz(pick(base + k) - 12);
        note(bus, f, chordAt, 6.5, m.pad, 'sine', 1.6);
        note(bus, f * 1.004, chordAt, 6.5, m.pad * 0.6, 'triangle', 1.8);
      });
      chordAt += 6; chordIx++;
    }
    while (noteAt < until) {            // little melody notes
      if (Math.random() < 0.7) note(bus, hz(pick(5 + Math.floor(Math.random() * 7))), noteAt, 1.2, m.pluck, m.wave);
      noteAt += m.step * (Math.random() < 0.25 ? 2 : 1);
    }
    while (extraAt < until) extraAt += extra(m.extra, bus, extraAt);
  }
  return { setMood, tick, master };
}

// ===== QUICK VIEW: one simple paper with everything, made automatically from the website =====
const qvLang = () => (document.body.classList.contains('lang-ms') ? 'ms' : 'en');
const qvT = (en, ms) => (qvLang() === 'ms' ? ms : en);
function qvText(el) {   // the text of an element, in the language that is showing
  if (!el) return '';
  const copy = el.cloneNode(true);
  copy.querySelectorAll('[lang]').forEach((x) => { if (x.getAttribute('lang') !== qvLang()) x.remove(); });
  return copy.textContent.replace(/\s+/g, ' ').trim();
}
const qvShown = (list) => [...list].filter((el) => !el.hasAttribute('lang') || el.getAttribute('lang') === qvLang());
const qvEsc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function buildQuickView() {
  const about = document.querySelector('.about-text');
  const name = qvText(about.querySelector('.hi')).replace(/^(Hi, I'm|Hai, saya)\s*/, '');
  const role = qvText(qvShown(about.querySelectorAll('.role'))[0]);
  const intro = qvShown(about.querySelectorAll(':scope > p:not([class])')).map(qvText).join(' ');
  const openTitles = [...about.querySelectorAll('.open-title')].map(qvText);
  const chipRows = [...about.querySelectorAll('.chips')].map((c) => [...c.children].map(qvText).join(', '));
  const note = qvShown(about.querySelectorAll('.note')).map(qvText).join(' ');

  const contacts = [...document.querySelectorAll('.contact-links a')].map((a) =>
    `<a href="${qvEsc(a.href)}">${qvEsc(qvText(a.querySelector('.text')))}</a>`).join('<span>·</span>');

  const projects = [...document.querySelectorAll('.paper-stack .paper')].map((p) => `
    <div class="qv-item">
      <div class="qv-row"><h4>${qvEsc(qvText(p.querySelector('h3')))}</h4><span class="qv-meta">${qvEsc(qvText(p.querySelector('.paper-num')).replace(/^\d+\s*·\s*/, ''))}</span></div>
      <ul>${qvShown(p.querySelectorAll('ul')).flatMap((ul) => [...ul.children]).map((li) => `<li>${qvEsc(qvText(li))}</li>`).join('')}</ul>
      <p class="qv-tags">${[...p.querySelectorAll('.tags span')].map((s) => qvEsc(qvText(s))).join(' · ')}</p>
    </div>`).join('');

  const eduItems = (sel) => [...document.querySelectorAll(sel + ' .edu-item')].map((it) => `
    <div class="qv-item">
      <div class="qv-row"><h4>${qvEsc(qvText(it.querySelector('h4')))}</h4><span class="qv-meta">${qvEsc(qvText(it.querySelector('.date')))}</span></div>
      ${qvShown(it.querySelectorAll('p')).map((x) => `<p>${qvEsc(qvText(x)).replace(/(NSE \d)/g, '<br>$1').replace(/^<br>/, '')}</p>`).join('')}
    </div>`).join('');

  const skills = [...document.querySelectorAll('#tab-skills .skill-group')].map((g) => {
    const items = g.querySelector('.tags') ? [...g.querySelectorAll('.tags span')].map(qvText).join(', ') : qvShown(g.querySelectorAll('p')).map(qvText).join(' ');
    return `<p><b>${qvEsc(qvText(g.querySelector('h4')))}:</b> ${qvEsc(items)}</p>`;
  }).join('');

  return `
    <div class="qv-bar">
      <button class="qv-btn" data-qv="print">🖨 ${qvT('Print / Save as PDF', 'Cetak / Simpan PDF')}</button>
      <button class="qv-btn qv-close" data-qv="close">✕ ${qvT('Close', 'Tutup')}</button>
    </div>
    <article class="qv-paper">
      <header>
        <h1>${qvEsc(name)}</h1>
        <p class="qv-role">${qvEsc(role)}</p>
        <p class="qv-contact">${contacts}</p>
      </header>
      <div class="qv-sec"><h3>${qvT('About me', 'Tentang saya')}</h3><p>${qvEsc(intro)}</p>
        ${openTitles.map((t, i) => `<p><b>${qvEsc(t)}:</b> ${qvEsc(chipRows[i] || '')}</p>`).join('')}
        <p>${qvEsc(note)}</p></div>
      <div class="qv-sec"><h3>${qvT('Education', 'Pendidikan')}</h3>${eduItems('#tab-edu')}</div>
      <div class="qv-sec"><h3>${qvT('Projects', 'Projek')}</h3>${projects}</div>
      <div class="qv-sec"><h3>${qvT('Certificates', 'Sijil')}</h3>${eduItems('#tab-cert')}</div>
      <div class="qv-sec"><h3>${qvT('Skills', 'Kemahiran')}</h3>${skills}</div>
      <footer>${qvT('Made automatically from my portfolio website', 'Dijana secara automatik daripada laman portfolio saya')}</footer>
    </article>`;
}

const quickView = document.createElement('div');
quickView.className = 'quick-view';
document.body.appendChild(quickView);
function openQuickView() {
  quickView.innerHTML = buildQuickView();          // always fresh, in the language that is showing
  quickView.classList.add('open');
  quickView.scrollTop = 0;
}
function closeQuickView() { quickView.classList.remove('open'); }
quickView.addEventListener('click', (e) => {
  const act = e.target.closest('[data-qv]')?.dataset.qv;
  if (act === 'print') { document.body.classList.add('qv-printing'); window.print(); document.body.classList.remove('qv-printing'); }
  if (act === 'close' || e.target === quickView) closeQuickView();
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeQuickView(); });

// ===== two new dock buttons: Quick view + music =====
const dock = document.querySelector('.dock');
const dockLang = document.getElementById('langBtn');
const qvButton = document.createElement('button');
qvButton.className = 'dock-extra'; qvButton.type = 'button';
qvButton.title = 'Quick view'; qvButton.setAttribute('aria-label', 'Quick view');
qvButton.innerHTML = '<span class="icon">📄</span>';
const musicButton = document.createElement('button');
musicButton.className = 'dock-extra music-btn'; musicButton.type = 'button';
musicButton.title = 'Music'; musicButton.setAttribute('aria-label', 'Music on / off');
musicButton.innerHTML = '<span class="icon">🎵</span><span class="eq"><i></i><i></i><i></i></span>';
dock.insertBefore(qvButton, dockLang);
dock.insertBefore(musicButton, dockLang);
qvButton.addEventListener('click', openQuickView);

// music on / off, following the page you are on
let audioCtx = null, music = null, musicOn = false, musicTimer = null;
const currentMood = () => (document.body.classList.contains('started') && current ? current : 'home');
function musicLoop() {
  music.setMood(currentMood());
  music.tick(audioCtx.currentTime + 1.5);
}
musicButton.addEventListener('click', () => {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    music = makeMusic(audioCtx, audioCtx.destination);
  }
  musicOn = !musicOn;
  musicButton.classList.toggle('on', musicOn);
  if (musicOn) {
    audioCtx.resume();
    music.master.gain.setTargetAtTime(1.2, audioCtx.currentTime, 0.4);
    musicLoop(); musicTimer = setInterval(musicLoop, 500);
  } else {
    music.master.gain.setTargetAtTime(0, audioCtx.currentTime, 0.3);
    clearInterval(musicTimer);
    setTimeout(() => { if (!musicOn) audioCtx.suspend(); }, 1200);
  }
});