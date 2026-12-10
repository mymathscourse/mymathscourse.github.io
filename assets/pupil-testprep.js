/* Pupil version of the S1 and S2 Term 2 test preparation pages on the course website.
   build.py adds this (with pupil-testprep.css) to the pages listed in PUPIL_TESTPREP. The hub copy is unchanged.

   - Every question gets answer boxes. The expected answers are read from the page's own worked solutions
     (the highlighted answers), so new numbers work automatically.
   - Pupils press "Mark Paper 1/2". Each box goes green or red, the worked solutions open up, and a results
     panel gives a friendly summary: score, how each topic went, what went well, and a card for every skill
     they got wrong. Each card opens the topic page's "Practise with a scaffold" tab for that skill.
   - Answers and marking are saved on the device. */
(function () {
  'use strict';
  if (typeof QS === 'undefined' || typeof built === 'undefined' || typeof renderPapers !== 'function') return;
  const $ = id => document.getElementById(id);
  const H = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const STORE = KEY + '-pupil';

  /* Each page's skills. PART_STEP: the topic-page step for a question part, when it differs from the question's own step */
  const CONFIG = {
    s1: {
      PART_STEP: {
        1: { '(a)': 2, '(b)': 3, '(c)': 4 },
        5: { '(d)': 4, '(e)': 4, '(f)': 4 },
        8: { '(b)': 5 },
        9: { '(a)': 1, '(b)': 3 },
        10: { '(a)': 2, '(b)': 7 }
      },
      SKILL: {
        int: { 2: 'Subtracting past zero', 3: 'Subtracting below zero', 4: 'Adding to a negative number', 5: 'Adding and subtracting negatives',
               6: 'Negative numbers in real life', 9: 'Problems with negative numbers' },
        alg: { 2: 'Collecting like terms', 4: 'Simplifying products', 5: 'Substituting numbers', 6: 'Substituting negative numbers',
               7: 'Expressions for perimeter' },
        area: { 1: 'Area of a rectangle', 2: 'Area of an L-shape', 3: 'Area of a triangle', 4: 'Area of a shape made of a rectangle and a triangle',
                5: 'Area problems with units and money', 7: 'Perimeter with missing sides', 8: 'Area and perimeter puzzles' },
        coord: { 2: 'Coordinates in all four quadrants', 4: 'Reflecting and translating shapes' }
      }
    },
    s2: {
      PART_STEP: {
        1: { '(c)': 4, '(d)': 4 },
        12: { '(a)': 2 }
      },
      SKILL: {
        frac: { 2: 'Multiplying fractions', 4: 'Dividing fractions', 5: 'Multiplying and dividing mixed numbers', 7: 'Word problems with fractions' },
        scale: { 1: 'Using a scale to find real lengths', 3: 'Enlarging with a scale factor', 4: 'Three-figure bearings', 6: 'Back bearings',
                 7: 'Scale drawings of journeys', 8: 'Accurate scale drawings of triangles' },
        stats: { 1: 'Median, mode and range', 2: 'Finding the mean', 3: 'Comparing data and choosing an average', 4: 'Fair surveys',
                 5: 'Reading a bar chart' }
      }
    }
  };
  const { PART_STEP, SKILL } = TOPIC.frac ? CONFIG.s2 : CONFIG.s1;
  const skillName = (t, s) => (SKILL[t] && SKILL[t][s]) || `${TOPIC[t].name}: step ${s}`;

  let P = { ans: {}, marked: {} };
  try { Object.assign(P, JSON.parse(localStorage.getItem(STORE) || '{}')); } catch (e) { }
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify(P)); } catch (e) { } };

  /* ---------------- Reading the expected answers from the worked solution ---------------- */
  const tpl = document.createElement('template');
  function answersOf(q) {
    const g = built[q.n]; if (!g) return [];
    return g.parts.map((p, pi) => {
      const list = [];
      p.sol.forEach(l => {
        tpl.innerHTML = l[1];
        // fractions are drawn as stacked spans: write them as 3/4 (and 2 1/4)
        tpl.content.querySelectorAll('.fr').forEach(f => f.replaceWith(` ${f.children[0].textContent}/${f.children[1].textContent}`));
        const line = tpl.content.textContent;
        // "anything from 32 m to 36 m is fine": a measured answer, so any value in that range is right
        const rg = line.match(/anything from (.+?) to (.+?)(?: is fine|\)|$)/);
        const range = rg && nums(rg[1]).length && nums(rg[2]).length ? [nums(rg[1])[0], nums(rg[2])[0]] : null;
        tpl.content.querySelectorAll('.ans').forEach(span => {
          span.querySelectorAll('sup').forEach(s => s.replaceWith(s.textContent === '2' ? '²' : '^' + s.textContent));
          let lab = '';
          const prev = span.previousSibling;
          if (prev && prev.nodeType === 3) {
            lab = prev.textContent.replace(/[,:]/g, ' ').trim().split(/\s+/).slice(-3).join(' ');
            if (!/[a-z]/i.test(lab)) { const w = prev.textContent.match(/[A-Za-z]+/g); if (w) lab = w[w.length - 1] + ' ='; }
          }
          list.push({ exp: span.textContent.replace(/\s+/g, ' ').trim(), lab, range });
        });
      });
      const marks = p.sol.filter(l => l[0]).length;
      const step = (PART_STEP[q.n] && PART_STEP[q.n][p.lab]) || q.step;
      const drawing = /\b(draw|construct|sketch|scale drawing)\b/i.test(String(p.q || '').replace(/<[^>]+>/g, ''));
      return { pi, lab: p.lab, q: p.q, list, marks, step, drawing };
    });
  }

  /* ---------------- Checking ---------------- */
  const isAlg = (q, exp) => q.topic === 'alg' && /[a-z]/i.test(exp) && !/\bcm\b/.test(exp);
  const hasUnits = exp => /cm|m²|m\b|°|degrees|£|tins?/.test(exp);
  function nums(s) {
    s = String(s).replace(/[−–—]/g, '-').replace(/£/g, '').replace(/(mm|cm|km|m)\s*(\^\s*2|²|2\b)/gi, ' ').replace(/°\s*c/gi, ' ');
    return (s.match(/-?\d+(\.\d+)?/g) || []).map(Number);
  }
  function expr(s) {
    s = String(s).toLowerCase().replace(/[−–—]/g, '-').replace(/\s+/g, '').replace(/\^2/g, '²').replace(/[×*]/g, '');
    if (!s || /[^0-9a-z²+\-.]/.test(s)) return null;
    const terms = s.match(/[+-]?[^+-]+/g); if (!terms) return null;
    const map = {}; let messy = false;
    for (const t of terms) {
      const m = t.match(/^([+-]?)(\d*\.?\d*)([a-z²]*)$/); if (!m || (!m[2] && !m[3])) return null;
      const pw = {}; let last = null;
      for (const ch of m[3]) {
        if (ch === '²') { if (!last) return null; pw[last]++; }
        else { if (pw[ch]) messy = true; pw[ch] = (pw[ch] || 0) + 1; last = ch; }
      }
      const key = Object.keys(pw).sort().map(k => k + (pw[k] > 1 ? pw[k] : '')).join('');
      map[key] = (map[key] || 0) + (m[1] === '-' ? -1 : 1) * (m[2] ? parseFloat(m[2]) : 1);
    }
    const keys = Object.keys(map);
    if (keys.length < terms.length) messy = true;
    keys.forEach(k => { if (Math.abs(map[k]) < 1e-9) delete map[k]; });
    return { map, messy };
  }
  // Fractions: "3/4", "2 1/4", "9/4", "6", "½" -> {v:[top, bottom] simplified, simple, top-heavy}
  const UNI = { '½': '1/2', '¼': '1/4', '¾': '3/4', '⅓': '1/3', '⅔': '2/3', '⅕': '1/5', '⅖': '2/5', '⅗': '3/5', '⅘': '4/5', '⅙': '1/6', '⅚': '5/6', '⅛': '1/8', '⅜': '3/8', '⅝': '5/8', '⅞': '7/8' };
  const gcdF = (a, b) => b ? gcdF(b, a % b) : Math.abs(a);
  function frac(s) {
    s = String(s).replace(/[½¼¾⅓⅔⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞]/g, c => ' ' + UNI[c]).replace(/[a-zA-Z£°]+/g, ' ').replace(/\s*\/\s*/g, '/').replace(/_/g, ' ').trim().replace(/\s+/g, ' ');
    let m, n, d;
    if ((m = s.match(/^(\d+)$/))) return { v: [+m[1], 1], simple: true, heavy: false };
    if ((m = s.match(/^(\d+)\/(\d+)$/))) { n = +m[1]; d = +m[2]; }
    else if ((m = s.match(/^(\d+) (\d+)\/(\d+)$/))) { if (+m[2] >= +m[3]) return null; n = +m[1] * +m[3] + +m[2]; d = +m[3]; }
    else return null;
    if (!d) return null;
    const g = gcdF(n, d), simple = (m[3] ? gcdF(+m[2], d) : g) === 1;
    return { v: [n / g, d / g], simple, heavy: !m[3] && n > d };
  }
  const isFrac = exp => /\d\/\d/.test(exp);
  const isBearing = exp => /^\d{3}°$/.test(exp);
  const words = s => String(s).toLowerCase().replace(/[^a-z ]/g, ' ').trim().split(/\s+/);
  // -> {ok, note}
  function mark(q, a, raw) {
    const exp = a.exp;
    raw = String(raw || '').trim();
    if (!raw) return { ok: false, empty: true };
    if (!/\d/.test(exp)) {   // a word answer, e.g. Yes or No
      const w = words(exp)[0], got = words(raw)[0];
      return { ok: got === w || (w.length > 1 && got === w[0]) };
    }
    if (isFrac(exp)) {
      const want = frac(exp), got = frac(raw);
      if (!got) return { ok: false, note: 'Write fractions like 3/4, or 2 1/4 for a mixed number.' };
      const same = got.v[0] === want.v[0] && got.v[1] === want.v[1];
      if (same && !got.simple) return { ok: false, note: 'Right value, but simplify it fully.' };
      return { ok: same, note: same && got.heavy ? `You could also write it as ${exp}.` : '' };
    }
    if (a.range) {
      const got = nums(raw); if (!got.length) return { ok: false };
      const v = got[got.length - 1], [lo, hi] = a.range;
      const ok = lo <= hi ? v >= lo && v <= hi : v >= lo || v <= hi;
      if (ok && isBearing(exp) && !/\d{3}/.test(raw)) return { ok: false, note: 'Bearings always have three figures, e.g. 045°.' };
      return { ok };
    }
    if (isBearing(exp)) {
      const got = nums(raw), ok = got.length && got[got.length - 1] === nums(exp)[0];
      if (ok && !/\d{3}/.test(raw)) return { ok: false, note: 'Bearings always have three figures, e.g. 045°.' };
      return { ok: !!ok };
    }
    if (isAlg(q, exp)) {
      const a = expr(exp), b = expr(raw);
      if (!b) return { ok: false };
      const same = Object.keys(a.map).length === Object.keys(b.map).length && Object.keys(a.map).every(k => Math.abs((b.map[k] || 0) - a.map[k]) < 1e-9);
      if (same && b.messy) return { ok: false, note: 'Right value, but simplify it fully.' };
      return { ok: same };
    }
    const want = nums(exp), got = nums(raw);
    if (!want.length || got.length < want.length) return { ok: false };
    const last = got.slice(-want.length);
    const ok = last.every((v, i) => Math.abs(v - want[i]) < 1e-6);
    const noUnits = ok && hasUnits(exp) && !isBearing(exp) && !/[a-z£°²]/i.test(raw);
    return { ok, units: noUnits, note: noUnits ? 'Remember the units.' : '' };
  }
  const placeholder = (q, exp) => isAlg(q, exp) ? 'e.g. 5a + 2' : /^\(/.test(exp) ? '( , )' : isFrac(exp) ? 'e.g. 2 1/4' : isBearing(exp) ? 'e.g. 045°' : !/\d/.test(exp) ? 'Yes or No' : '';

  /* ---------------- Answer boxes on each question ---------------- */
  const akey = (q, pi, ai) => `${q.n}|${seedOf(q)}|${pi}|${ai}`;
  function decorate(q) {
    const card = $('q' + q.n); if (!card || card.querySelector('.pt-ans')) return;
    const parts = answersOf(q);
    const rows = parts.map(p => {
      const short = p.q && !/<svg|<br/.test(p.q) && p.q.replace(/<[^>]+>/g, '').length < 40 ? p.q : '';
      if (!p.list.length) return `<div class="pt-row">${p.lab ? `<span class="pl">${p.lab}</span>` : ''}<span class="pt-draw">${p.drawing
        ? 'This part is a drawing. Do it on paper, then check it with the worked solution after marking.'
        : 'Write this answer in a sentence on paper, then check it with the worked solution after marking.'}</span></div>`;
      return `<div class="pt-row">${p.lab ? `<span class="pl">${p.lab}</span>` : ''}${short ? `<span class="pq">${short} =</span>` : ''}` +
        p.list.map((a, ai) => `<label>${p.list.length > 1 && a.lab ? H(a.lab) : ''}<input data-ak="${akey(q, p.pi, ai)}" data-n="${q.n}" data-pi="${p.pi}" data-ai="${ai}"
          value="${H(P.ans[akey(q, p.pi, ai)] || '')}" placeholder="${H(placeholder(q, a.exp))}" autocomplete="off" spellcheck="false"
          aria-label="Question ${q.n}${p.lab ? ' ' + p.lab : ''} answer${p.list.length > 1 ? ' ' + (a.lab || ai + 1) : ''}"></label>`).join('') +
        `<span class="pt-fb"></span></div>`;
    }).join('');
    card.querySelector('.qbody').insertAdjacentHTML('afterend', `<div class="pt-ans"><h3>Your answers</h3>${rows}</div>`);
    if (P.marked[q.paper]) showMarks(q);
  }
  function showMarks(q) {
    const card = $('q' + q.n); if (!card) return;
    const parts = answersOf(q);
    card.querySelectorAll('.pt-row').forEach(row => {
      const inputs = row.querySelectorAll('input'); if (!inputs.length) return;
      const p = parts[+inputs[0].dataset.pi], fb = row.querySelector('.pt-fb');
      let allOk = true, notes = [], wrong = [];
      inputs.forEach(inp => {
        const a = p.list[+inp.dataset.ai], r = mark(q, a, inp.value);
        inp.classList.toggle('ok', r.ok); inp.classList.toggle('no', !r.ok);
        if (!r.ok) { allOk = false; wrong.push(a.exp); }
        if (r.note) notes.push(r.note);
      });
      fb.className = 'pt-fb ' + (allOk ? 'ok' : 'no');
      fb.textContent = allOk ? '✓ Correct' + (notes.length ? '. ' + notes[0] : '') : '✗ Answer: ' + wrong.join(', ') + (notes.length ? '. ' + notes[0] : '');
    });
  }
  function clearMarks(card) {
    card.querySelectorAll('.pt-row input').forEach(i => i.classList.remove('ok', 'no'));
    card.querySelectorAll('.pt-fb').forEach(f => { f.textContent = ''; f.className = 'pt-fb'; });
  }

  document.addEventListener('input', e => {
    const i = e.target.closest('[data-ak]'); if (!i) return;
    P.ans[i.dataset.ak] = i.value; save();
    if (i.classList.contains('ok') || i.classList.contains('no')) { i.classList.remove('ok', 'no'); }
    updateBars();
  });
  document.addEventListener('keydown', e => {
    const i = e.target.closest && e.target.closest('[data-ak]'); if (!i || e.key !== 'Enter') return;
    const all = [...document.querySelectorAll('[data-ak]')].filter(x => x.offsetParent);
    const nx = all[all.indexOf(i) + 1]; if (nx) nx.focus();
  });

  /* ---------------- Mark bar and results for each paper ---------------- */
  [1, 2].forEach(n => {
    const sec = $('paper' + n);
    sec.insertAdjacentHTML('beforeend', `<div class="pt-markbar" id="ptBar${n}"><button type="button" class="btn" data-markpaper="${n}">Mark Paper ${n}</button><span id="ptCount${n}"></span></div><div class="pt-res" id="ptRes${n}" hidden></div>`);
  });
  function updateBars() {
    [1, 2].forEach(n => {
      const boxes = [...$('paper' + n).querySelectorAll('[data-ak]')], done = boxes.filter(b => b.value.trim()).length;
      $('ptCount' + n).textContent = P.marked[n] ? 'Marked. Change any answer and press Mark again.' : `You've answered ${done} of ${boxes.length}. Blank boxes count as wrong.`;
    });
  }

  function results(n) {
    const qs = QS.filter(q => q.paper === n);
    let got = 0, tot = 0, drawMarks = 0, missingUnits = 0;
    const topics = {}, skills = {}, good = new Set();
    qs.forEach(q => {
      answersOf(q).forEach(p => {
        if (!p.list.length) { drawMarks += p.marks; return; }
        let right = 0;
        p.list.forEach((a, ai) => { const r = mark(q, a, P.ans[akey(q, p.pi, ai)]); if (r.ok) right++; if (r.units) missingUnits++; });
        const earned = right === p.list.length ? p.marks : Math.floor(p.marks * right / p.list.length);
        got += earned; tot += p.marks;
        const t = topics[q.topic] = topics[q.topic] || [0, 0]; t[0] += earned; t[1] += p.marks;
        const sk = q.topic + '|' + p.step;
        if (right < p.list.length) { (skills[sk] = skills[sk] || { t: q.topic, s: p.step, qs: [] }).qs.push(`${q.n}${p.lab}`); }
        else good.add(sk);
      });
    });
    Object.keys(skills).forEach(k => good.delete(k));
    return { got, tot, drawMarks, missingUnits, topics, skills: Object.values(skills), good: [...good] };
  }
  function renderResults(n) {
    const box = $('ptRes' + n);
    if (!P.marked[n]) { box.hidden = true; return; }
    const R = results(n), pc = R.tot ? Math.round(100 * R.got / R.tot) : 0;
    const msg = pc >= 85 ? 'Excellent work. You are ready for this paper!' : pc >= 60 ? 'Good work. Just a few things to tidy up.' :
      pc >= 35 ? 'A good start. Practise the skills below, then have another go.' : 'Keep going! Work through the skills below one at a time, then try again.';
    const tag = (g, t) => { const r = t ? g / t : 0; return r >= .8 ? '<span class="pt-tag s">Strong</span>' : r >= .5 ? '<span class="pt-tag g">Getting there</span>' : '<span class="pt-tag n">Needs practice</span>'; };
    const page = t => TOPIC[t].page;
    box.innerHTML = `<h3>Your results: Paper ${n}</h3>
      <div class="pt-big">${R.got} <small>out of ${R.tot} marks (${pc}%)</small></div>
      <p class="pt-msg">${msg}</p>
      <p class="pt-note">This counts the answers you typed in. In the real test you can also get marks for your working, so always show it.${R.drawMarks ? ` ${R.drawMarks} more mark${R.drawMarks > 1 ? 's are' : ' is'} for drawings or written answers: check ${R.drawMarks > 1 ? 'them' : 'it'} yourself with the worked solution.` : ''}</p>
      <h4>How each topic went</h4>
      <div class="pt-topics">${Object.entries(R.topics).map(([t, [g, tt]]) => `<div class="pt-topic"><b>${H(TOPIC[t].name)}</b><div class="pt-meter"><span style="width:${tt ? Math.round(100 * g / tt) : 0}%"></span></div><span>${g} / ${tt} ${tag(g, tt)}</span></div>`).join('')}</div>
      ${R.good.length ? `<h4>What went well</h4><ul class="pt-well">${R.good.map(k => { const [t, s] = k.split('|'); return `<li>${H(skillName(t, +s))}</li>`; }).join('')}</ul>` : ''}
      ${R.missingUnits ? `<p class="pt-note" style="color:var(--assess)"><b>Units:</b> you left the units off ${R.missingUnits} answer${R.missingUnits > 1 ? 's' : ''}. In the test, write cm, m², °C or £ to make sure you get the mark.</p>` : ''}
      ${R.skills.length ? `<h4>Practise these next</h4><p class="pt-note" style="margin:0 0 .6rem">Click a card to practise that skill with hints. It opens in a new tab, so your results stay here.</p>
        <ul class="pt-fix">${R.skills.map(k => `<li><a class="pt-card" href="${H(page(k.t))}#scaffold-${k.s}" target="_blank" rel="noopener">
          <span class="pt-qs">Question${k.qs.length > 1 ? 's' : ''} ${k.qs.join(', ')}</span>
          <span class="pt-skill">${H(skillName(k.t, k.s))}</span>
          <span class="pt-go">Practise with a scaffold →</span></a>
          <div class="pt-small"><a href="${H(page(k.t))}#learn-${k.s}" target="_blank" rel="noopener">Learn it first</a><a href="#q${parseInt(k.qs[0])}" data-opensol="${parseInt(k.qs[0])}">See the worked solution</a></div></li>`).join('')}</ul>`
        : `<h4>Nothing to fix!</h4><p>Every answer was right. Try <b>New numbers</b> to check it wasn't luck${n === 1 ? ', or have a go at Paper 2' : ''}.</p>`}
      <div class="pt-again"><button type="button" class="btn" data-retry="${n}">Try Paper ${n} again with new numbers</button>${n === 1 ? '<button type="button" class="btn alt" data-gopaper="2">Go to Paper 2</button>' : ''}</div>`;
    box.hidden = false;
  }

  function markPaper(n) {
    P.marked[n] = true; save();
    $('paper' + n).classList.add('pt-marked');
    QS.filter(q => q.paper === n).forEach(showMarks);
    renderResults(n); updateBars();
    $('ptRes' + n).scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function unmark(n) {
    P.marked[n] = false; save();
    $('paper' + n).classList.remove('pt-marked');
    $('paper' + n).querySelectorAll('.qcard').forEach(clearMarks);
    renderResults(n); updateBars();
  }
  document.addEventListener('click', e => {
    const m = e.target.closest('[data-markpaper]'); if (m) { markPaper(+m.dataset.markpaper); return; }
    const r = e.target.closest('[data-retry]');
    if (r) {
      const n = +r.dataset.retry;
      QS.filter(q => q.paper === n).forEach(q => S.seeds[q.n] = (S.seeds[q.n] || 1) + 1);
      try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (err) { }
      P.marked[n] = false; save();
      renderPapers();
      $('paper' + n).scrollIntoView({ behavior: 'smooth' });
      return;
    }
    const os = e.target.closest('[data-opensol]');
    if (os) { const c = $('q' + os.dataset.opensol), sol = c && c.querySelector('[data-sol]'); if (sol && sol.hidden) c.querySelector('[data-togglesol]').click(); return; }
    const gp = e.target.closest('[data-gopaper]');
    if (gp) { const b = document.querySelector(`[data-show="${S.show === '1' ? '2' : S.show}"]`); if (S.show === '1' && b) b.click(); $('paper2').scrollIntoView({ behavior: 'smooth' }); }
  });

  /* ---------------- Keep the boxes when the page redraws ---------------- */
  const oldRender = renderPapers, oldRerender = rerender;
  window.renderPapers = function () {
    oldRender();
    QS.forEach(decorate);
    [1, 2].forEach(n => { $('paper' + n).classList.toggle('pt-marked', !!P.marked[n]); renderResults(n); });
    updateBars();
  };
  window.rerender = function (n) {
    oldRerender(n);
    const q = QS.find(x => x.n === n);
    if (P.marked[q.paper]) unmark(q.paper);
    decorate(q); updateBars();
  };

  /* ---------------- "What I can do": a compact card per topic, with a dropdown for each statement ---------------- */
  function renderIcan() {
    const list = $('icanList'); if (!list || typeof ICAN === 'undefined') return;
    const groups = [];
    ICAN.forEach(([g, t, tp, st], i) => { let grp = groups.find(x => x.g === g); if (!grp) groups.push(grp = { g, items: [] }); grp.items.push({ i, t, tp, st }); });
    const opts = ['Not yet', 'Nearly', 'Got it'];
    const wrap = document.createElement('div');
    wrap.className = 'pt-ican'; wrap.id = 'icanList';
    wrap.innerHTML = groups.map(({ g, items }) => `<div class="pt-ican-card">
      <a class="pt-ican-h" href="${H(TOPIC[g].page)}">${H(TOPIC[g].name)} <span>Open the topic page →</span></a>
      <ul>${items.map(({ i, t, tp, st }) => { const v = S.ican[i];
        return `<li><span class="pt-ican-t">I can ${H(t)} <a href="${H(TOPIC[tp].page)}#learn-${st}">Revise</a></span>
          <select data-icansel="${i}" class="v${v === undefined || v === null ? '' : v}" aria-label="How sure are you: I can ${H(t)}">
            <option value="">How sure?</option>${opts.map((w, k) => `<option value="${k}"${v === k ? ' selected' : ''}>${w}</option>`).join('')}
          </select></li>`; }).join('')}</ul></div>`).join('');
    list.replaceWith(wrap);
    const sub = document.querySelector('#ican .block-head p');
    if (sub) sub.textContent = 'Choose how sure you feel now, and again after the practice papers. Click a topic name to open its topic page. Saved on this device.';
  }
  document.addEventListener('change', e => {
    const sel = e.target.closest && e.target.closest('[data-icansel]'); if (!sel) return;
    const i = +sel.dataset.icansel;
    S.ican[i] = sel.value === '' ? undefined : +sel.value;
    sel.className = 'v' + sel.value;
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (err) { }
  });
  renderIcan();

  /* Words at the top */
  const lede = document.querySelector('.hero .lede');
  if (lede) lede.innerHTML = 'Everything for the test is on this page. Try the two practice papers: they are set out like the real test, with different numbers. ' +
    'Type your answers in the boxes, then press <b>Mark Paper 1</b> (or 2) at the end. You will see what you got right, the worked solutions, and links to practise anything you got wrong. ' +
    'Switch on <b>Help boxes</b> if you need a start.';
  const brand = document.querySelector('.topbar .brand');
  if (brand && window.PUPIL_SITE) { brand.textContent = 'Maths course guide'; brand.href = window.PUPIL_SITE.root + '/index.html'; }

  window.renderPapers();
})();
