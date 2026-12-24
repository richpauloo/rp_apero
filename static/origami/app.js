{
  const $ = s => document.querySelector(s), body = document.body, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const N = { ball: 2, butterfly: 11, cat: 5, chameleon: 12, crane: 19, dragon: 23, easyheart: 8, elephant: 10, fortune: 6, fox: 10, frog: 17, hat: 9, heart: 14, hummingbird: 20, hypar: 5, jfrog: 12, kabuto: 8, lily: 13, lotus: 9, manta: 13, masu: 11, miura: 5, penguin: 8, pinwheel: 8, plane: 6, sailboat: 7, swan: 8, tower: 6, tulip: 11, whale: 7 };
  const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('ori-' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('ori-' + k, JSON.stringify(v)); } catch { } } };
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const ICON = { play: '<svg viewBox="0 0 24 24"><path d="M8 5.5v13L18.500 12z"/></svg>', pause: '<svg viewBox="0 0 24 24"><path d="M8 6v12M16 6v12" stroke-width="4.5"/></svg>' };

  /* library */
  $('#lib').innerHTML = Levels.map(([t, d], i) => `<section class="lv"><h2>${t}</h2><p>${d}</p><div class="grid">${Catalog.filter(m => m.level === i).map(m => `<a class="card" href="#${m.id}"><span class="im"><img src="thumbs/${m.id}.webp" alt="" loading="lazy" width="600" height="500"></span><h3>${m.name}</h3><p>${m.blurb}</p><small>${N[m.id]} steps</small></a>`).join('')}</div></section>`).join('');

  let P; try { P = new Player($('#cv'), $('#ov')); } catch (e) { console.error(e); $('#wait').hidden = false; $('#wait').textContent = 'This browser can’t show 3D graphics. Turn on WebGL or try another browser to see the folds.'; }
  let info = null, playing = false, stopAt = Infinity, mode = store.get('mode', 'watch'), speed = store.get('speed', 1), tab = null, home = true, shown = -1, sceneId = '', wantLoad = '';
  const prefs = store.get('looks', {}), data = {};
  const lookOf = m => ({ c: m.c, p: m.p, r: m.r, both: !!m.both, front: !!m.front, scene: m.scene, ...(home ? {} : prefs[m.id]) });
  let look = {};

  window.ORI = d => { data[d.id] = d; };
  const fetchModel = id => data[id] ? Promise.resolve(data[id]) : new Promise((ok, no) => { const s = document.createElement('script'); s.src = `data/${id}.js`; s.onload = () => data[id] ? ok(data[id]) : no(); s.onerror = () => { s.remove(); no(); }; document.head.append(s); });

  /* backdrop: every painted layer moves on its own. The old scene stays until the new one has loaded */
  const setScene = id => {
    if (!Scenes.all[id]) id = 'sky'; if (id === sceneId) return; sceneId = id; const S = Scenes.all[id], box = document.createElement('div'); box.className = 'scene'; document.documentElement.style.setProperty('--ui', S.ui);
    Promise.all(S.layers.map(([l, cls, d]) => new Promise(ok => { const w = document.createElement('div'), m = new Image(); w.className = 'ly'; w.dataset.d = d; m.className = cls; m.alt = ''; m.onload = m.onerror = ok; m.src = Scenes.url(id, l); w.append(m); box.append(w); }))).then(() => { if (sceneId !== id) return; const bg = $('#bg'), old = [...bg.children]; bg.append(box); px = 9; setTimeout(() => old.forEach(e => e.remove()), old.length && !calm ? 600 : 0); });
  };
  let px = 0, py = 0; const parallax = () => { const x = P.dy, y = P.dp; if (Math.abs(x - px) + Math.abs(y - py) < .004) return; px = x; py = y; const sx = Math.sin(x), sy = Math.max(-.6, Math.min(.6, y)); for (const s of $('#bg').querySelectorAll('.ly')) s.style.transform = `translate(${(sx * s.dataset.d * 5).toFixed(2)}%,${(sy * s.dataset.d * 6).toFixed(2)}%)`; };

  const applyLook = () => { P.setPaper(look); setScene(look.scene); };
  const change = o => { Object.assign(look, o); const { c, p, r, both, scene } = look; prefs[info.id] = { c, p, r, both, scene }; store.set('looks', prefs); applyLook(); drawPanel(); };

  /* layout: keep the paper inside the space the controls leave free */
  const layout = () => {
    if (!P) return; P.resize(); const w = P.w, h = P.h; if (home) { P.pad = w > 820 ? { l: w * .4, r: 10, t: 20, b: 30 } : { l: 10, r: 10, t: Math.min(h * .56, $('#hero').offsetTop + $('#hero').offsetHeight + 6), b: 14 }; return; }
    const d = $('#dock').offsetHeight; document.documentElement.style.setProperty('--dock', d + 'px'); const open = !$('#panel').hidden, wide = w > 600;
    P.pad = { l: 16, r: open && wide ? 350 : 16, t: 66, b: open && !wide ? h * .58 : d + (wide ? 26 : 8) };
  };
  new ResizeObserver(layout).observe($('#stage')); new ResizeObserver(() => { if (!home) layout(); }).observe($('#dock'));

  /* captions and pleated progress strip */
  const caption = () => { const i = P.stepAt(P.t); if (i === shown) return; shown = i; const s = P.steps[i]; $('#cap h3').textContent = s.title; const n = document.createElement('span'); n.textContent = `${i + 1} of ${P.steps.length}`; $('#cap h3').append(n); $('#cap p').textContent = s.text; const B = $('#bar'); B.setAttribute('aria-valuemax', P.steps.length); B.setAttribute('aria-valuenow', i + 1); B.setAttribute('aria-valuetext', `Step ${i + 1}: ${s.title}`); [...B.children].forEach((e, k) => e.classList.toggle('on', k === i)); $('#prev').disabled = i === 0 && P.t < .01; if (tab === 'steps') markStep(); };
  const strip = () => { P.steps.forEach((s, k) => { const f = Math.min(1, Math.max(0, (P.t - s.t0) / (s.end - s.t0))); const e = $('#bar').children[k]; if (e && e._f !== f) { e._f = f; e.style.setProperty('--f', f * 100 + '%'); } }); };
  const buttons = () => { const p = $('#play'); if (p.dataset.s !== String(playing)) { p.dataset.s = playing; p.innerHTML = playing ? ICON.pause : ICON.play; p.setAttribute('aria-label', playing ? 'Pause' : 'Play'); } $('#mWatch').setAttribute('aria-pressed', mode === 'watch'); $('#mStep').setAttribute('aria-pressed', mode === 'step'); $('#speed').textContent = speed + '×'; $('#speed').setAttribute('aria-label', `Speed ${speed} times`); $('#guide').setAttribute('aria-pressed', P.guides); $('#prev').disabled = P.t < .01; $('#next').disabled = P.t >= P.steps.at(-1).end - .01; };

  /* transport */
  const last = () => P.steps.length - 1, atEnd = () => P.t >= P.steps[last()].end - .01;
  const runStep = i => { P.t = P.steps[i].t0; stopAt = P.steps[i].end; playing = true; shown = -1; buttons(); };
  const next = () => { const i = P.stepAt(P.t), s = P.steps[i], j = P.t <= s.t0 + .02 ? i : i + 1; if (j > last()) { P.t = P.steps[last()].end; playing = false; return buttons(); } if (mode === 'watch') { P.t = P.steps[Math.min(i + 1, last())].t0; shown = -1; if (i === last()) P.t = P.steps[i].end; return buttons(); } runStep(j); };
  const prev = () => { const i = P.stepAt(P.t), s = P.steps[i], j = mode === 'watch' && P.t - s.t0 > .8 ? i : Math.max(0, i - 1); if (mode === 'watch') { P.t = P.steps[j].t0; shown = -1; buttons(); } else if (P.t <= .02) return; else runStep(j); };
  const toggle = () => { if (playing) playing = false; else if (mode === 'step') { const s = P.steps[P.stepAt(P.t)]; if (atEnd()) { P.t = 0; shown = -1; runStep(0); } else if (P.t >= s.end - .01) next(); else { stopAt = s.end; playing = true; } } else { if (atEnd()) { P.t = 0; shown = -1; } stopAt = Infinity; playing = true; } buttons(); };
  const setMode = m => { mode = m; store.set('mode', m); if (m === 'step') stopAt = P.steps[P.stepAt(P.t)].end; else stopAt = Infinity; buttons(); };
  const seek = e => { const B = $('#bar'), kids = [...B.children]; let i = kids.findIndex(k => e.clientX < k.offsetLeft + B.getBoundingClientRect().left - B.offsetLeft + k.offsetWidth); if (i < 0) i = last(); const k = kids[i], f = Math.min(1, Math.max(0, (e.clientX - (k.offsetLeft + B.getBoundingClientRect().left - B.offsetLeft)) / k.offsetWidth)), s = P.steps[i]; playing = false; P.t = s.t0 + f * (s.end - s.t0); shown = -1; buttons(); };

  /* options panel */
  const markStep = () => $('#panel').querySelectorAll('ol button').forEach((b, i) => { if (i === shown) { b.setAttribute('aria-current', 'step'); const p = $('#panel'), y = b.offsetTop; if (y < p.scrollTop || y + 50 > p.scrollTop + p.clientHeight) p.scrollTop = y - 90; } else b.removeAttribute('aria-current'); });
  const drawPanel = () => {
    const el = $('#panel'), y = el.scrollTop, act = document.activeElement?.dataset?.k; document.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-expanded', b.dataset.tab === tab)); el.hidden = !tab; if (!tab) return layout();
    if (tab === 'paper') {
      const sw = (k, on) => Papers.colours.map(([n, h]) => `<button data-k="${k}:${h}" style="background:${h}" title="${n}" aria-label="${n}" aria-pressed="${on === h}"></button>`).join('');
      el.innerHTML = `<h3>Colour</h3><div class="sw">${sw('c', look.c)}<label title="Any colour"><input type="color" id="anyc" aria-label="Any colour" value="${look.c}"></label></div><h3>Pattern</h3><div class="sw">${Object.entries(Papers.pats).map(([k, v]) => `<button data-k="p:${k}" title="${v[0]}" aria-label="${v[0]}" aria-pressed="${look.p === k}"><canvas width="220" height="220"></canvas></button>`).join('')}</div><h3>Other side</h3><div class="sw">${sw('r', look.both ? '' : look.r)}</div><button class="reset" data-k="both:1" aria-pressed="${look.both}">${look.both ? 'Use a different other side' : 'Same on both sides'}</button><button class="reset" data-k="reset:paper">Back to the suggested paper</button>`;
      el.querySelectorAll('canvas').forEach((c, i) => { const g = document.createElement('canvas'); g.width = g.height = 512; const k = Object.keys(Papers.pats)[i]; Papers.draw(g, look.c, k, k === 'note' ? .43 : 1); k === 'note' ? c.getContext('2d').drawImage(g, 146, 146, 220, 220, 0, 0, 220, 220) : c.getContext('2d').drawImage(g, 0, 0, 260, 260, 0, 0, 220, 220); });
      $('#anyc').addEventListener('change', e => change({ c: e.target.value }));
    } else if (tab === 'scene') el.innerHTML = `<h3>Background</h3><div class="sc">${Object.entries(Scenes.all).sort((a, b) => (b[0] === info.scene) - (a[0] === info.scene)).map(([k, v]) => `<button data-k="scene:${k}" aria-pressed="${look.scene === k}"><span><img src="${Scenes.thumb(k)}" alt="" loading="lazy"></span>${v.name}</button>`).join('')}</div>`;
    else { el.innerHTML = `<h3>All steps</h3><ol>${P.steps.map((s, i) => `<li><button data-k="step:${i}">${esc(s.title)}</button></li>`).join('')}</ol><h3>Paper to use</h3><p>${info.paper || 'A square, 15 cm or larger'}</p>${info.by ? `<h3>Designed by</h3><p>${esc(info.by)}</p>` : ''}<h3>Diagrams</h3><p>${info.src.map(([t, u]) => `<a href="${u}" target="_blank" rel="noopener">${esc(t)}</a>`).join('<br>')}</p>`; markStep(); }
    el.scrollTop = y; if (act) el.querySelector(`[data-k="${act}"]`)?.focus({ preventScroll: true }); layout();
  };
  $('#panel').addEventListener('click', e => {
    const b = e.target.closest('[data-k]'); if (!b) return; const i = b.dataset.k.indexOf(':'), k = b.dataset.k.slice(0, i), v = b.dataset.k.slice(i + 1);
    if (k === 'step') { runStep(+v); if (mode === 'watch') stopAt = Infinity; } else if (k === 'reset') change({ c: info.c, p: info.p, r: info.r, both: !!info.both }); else if (k === 'both') change({ both: !look.both }); else if (k === 'r') change({ r: v, both: false }); else change({ [k]: v });
  });
  const openTab = t => { tab = tab === t ? null : t; $('#panel').scrollTop = 0; drawPanel(); };

  /* where the library was scrolled to when you left it, so going back puts you there again */
  let homeY = 0, came = ''; if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  if (/back_forward|reload/.test(performance.getEntriesByType?.('navigation')[0]?.type)) try { homeY = +sessionStorage.getItem('ori-y') || 0; } catch { }
  addEventListener('scroll', () => { if (home && body.className === 'home') homeY = scrollY; }, { passive: true });
  addEventListener('pagehide', () => { try { sessionStorage.setItem('ori-y', homeY); } catch { } });
  const settle = () => { const y = homeY; scrollTo(0, y); if (came) document.querySelector(`#lib a[href="#${came}"]`)?.focus({ preventScroll: true }); return y; };

  /* routing */
  const show = async id => {
    const m = Catalog.find(x => x.id === id), wasHome = home; if (wasHome && m && body.dataset.up) homeY = scrollY; body.dataset.up = 1; home = !m; const target = m || Catalog.find(x => x.id === 'crane'); body.className = home ? 'home' : 'studio'; document.title = home ? 'Origami library' : `${m.name}, origami library`; tab = null; $('#panel').hidden = true; document.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-expanded', false)); if (home) settle(); else { came = id; scrollTo(0, 0); } if (!P) return;
    playing = false; wantLoad = target.id; if (!home) $('#name').textContent = m.name; info = target; look = lookOf(target); setScene(look.scene); $('#ov').innerHTML = '';
    const w = $('#wait'), slow = setTimeout(() => { w.hidden = false; w.textContent = 'Getting the paper ready'; }, 250); let D; try { D = await fetchModel(target.id); } catch { clearTimeout(slow); if (wantLoad === target.id) { w.hidden = false; w.textContent = 'This model didn’t load. Check your connection, then open it again from the library.'; } return; }
    clearTimeout(slow); w.hidden = true; if (wantLoad !== target.id) return; P.guides = !home && store.get('guides', true); P.look = look; P.load(D, target); P.locked = home; px = 9; shown = -1; stopAt = Infinity;
    $('#bar').innerHTML = P.steps.map(s => `<i style="--w:${(s.end - s.t0).toFixed(2)}"></i>`).join(''); layout();
    if (home) { if (calm) P.t = P.dur; else playing = true; } else if (mode === 'watch' && !calm) playing = true; else playing = false; buttons(); caption(); if (!home && !wasHome) $('#play').focus({ preventScroll: true });
  };
  const route = () => show(location.hash.slice(1)); addEventListener('hashchange', route);

  /* events */
  $('#play').onclick = toggle; $('#next').onclick = next; $('#prev').onclick = prev; $('#again').onclick = () => { runStep(P.stepAt(P.t)); if (mode === 'watch') stopAt = Infinity; };
  $('#mWatch').onclick = () => { setMode('watch'); if (!playing) toggle(); }; $('#mStep').onclick = () => setMode('step');
  $('#speed').onclick = () => { const S = [.5, 1, 1.5, 2]; speed = S[(S.indexOf(speed) + 1) % 4]; store.set('speed', speed); buttons(); };
  $('#guide').onclick = () => { P.guides = !P.guides; store.set('guides', P.guides); buttons(); };
  document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => openTab(b.dataset.tab));
  { const B = $('#bar'); let down = false; B.addEventListener('pointerdown', e => { down = true; B.setPointerCapture(e.pointerId); seek(e); }); B.addEventListener('pointermove', e => { if (down) seek(e); }); for (const n of ['pointerup', 'pointercancel']) B.addEventListener(n, () => down = false); }
  addEventListener('keydown', e => { if (home || !P?.D || e.metaKey || e.ctrlKey || e.altKey || e.target.matches('input')) return; const k = e.key; if (k === ' ' && !e.target.matches('button,a')) { e.preventDefault(); toggle(); } else if (k === 'ArrowRight') { e.preventDefault(); next(); } else if (k === 'ArrowLeft') { e.preventDefault(); prev(); } else if (k === 'r' || k === 'R') $('#again').click(); else if (k === 'Escape' && tab) openTab(tab); });

  /* clock */
  let t0 = 0, rest = 0; const tick = now => {
    requestAnimationFrame(tick); const dt = Math.min(.05, (now - t0) / 1000 || 0); t0 = now; if (!P?.D || home && scrollY > P.h) return;
    if (playing) { P.t += dt * (home ? 1.7 : speed); if (P.t >= stopAt) { P.t = stopAt; playing = false; buttons(); } else if (atEnd()) { P.t = P.steps[last()].end; playing = false; rest = 0; buttons(); } else if ($('#prev').disabled) buttons(); }
    else if (home && !calm && (rest += dt) > 9) { P.t = 0; playing = true; rest = 0; }
    if (!home) { caption(); strip(); parallax(); } P.frame(dt, !calm);
  }; requestAnimationFrame(tick);
  window.origami = { get player() { return P; }, set playing(v) { playing = v; }, layout }; // for checks in the console
  route(); if (home && homeY) { const y = homeY; document.fonts?.ready.then(() => { if (home && Math.abs(homeY - y) < 2) scrollTo(0, y); }); }
}
