/* Pupil layout for the S1 topic pages and the S2 Term 2 topic pages on the course website.
   build.py adds this (with pupil-topic.css and window.PUPIL_TOPIC) to the pages listed in PUPIL_TOPICS.
   The teaching hub's own copy of each page is not changed.

   It turns the teaching page into four tabs:
     Learn                     worked examples, the interactive tool and useful websites for one step
     Practice                  questions pupils answer and check themselves (no answer list on show)
     Practise with a scaffold  one question at a time with hints, step by step
     Flashcards                the page's own flashcards
   Everything uses the page's own questions (GEN), worked examples (WE), tools and answer checking,
   so changes made to the topic page in the hub come through when the site is rebuilt.

   Addresses: #learn-3, #practice-all, #scaffold-2, #flashcards-all. Old #step-3 links open Learn for step 3. */
(function () {
  'use strict';
  const T = window.PUPIL_TOPIC;
  if (!T || typeof GEN === 'undefined' || typeof STEPS === 'undefined' || typeof showView !== 'function') return;

  const $ = id => document.getElementById(id);
  const H = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const Neg = v => v < 0 ? '−' + (-v) : String(v);
  const NS = STEPS.length;
  const ALL = STEPS.map((_, i) => i + 1);
  const long = s => typeof isLong === 'function' ? isLong(s) : true;
  const hasUnits = s => /[a-z£²]/i.test(String(s).replace(/^[\d.,\s−-]+/, ''));

  /* ---------------- What each topic has ---------------- */
  const TOPICS = {
    integers: {
      year: 'S1',
      learnTools: n => n >= 2 && n <= 6 ? ['sc-tool'] : n >= 7 ? ['sc-grid'] : [],
      toolHash: n => TOOL_START[n] || [4, '-', 6],
      extra: { 1: ['sc-ord'] },
      ph: 'e.g. −5',
      tip: 'For a minus sign, use the − or - key.'
    },
    area: {
      year: 'S1',
      learnTools: n => TOOL_START[n] ? ['sc-tool'] : [],
      toolHash: n => TOOL_START[n],
      extra: {},
      ph: 'e.g. 24 cm²',
      tip: 'Give the units too, e.g. cm, m², £. You can type cm² as cm2.'
    },
    coords: {
      year: 'S1',
      learnTools: () => ['sc-tool'],
      toolHash: n => toolStart(n),
      extra: { 1: ['sc-plot'], 2: ['sc-plot'], 3: ['sc-plot'] },
      ph: 'e.g. (−3, 2)',
      tip: 'Write coordinates in brackets, e.g. (−3, 2). Fractions like 1½ or 1 1/2 are fine.'
    },
    algebra: {
      year: 'S1',
      learnTools: n => TOOL_START[n] ? ['sc-tool'] : [],
      toolHash: n => TOOL_START[n],
      extra: { 7: ['sc-perim'], 8: ['sc-pyr'] },
      ph: 'e.g. 5a + 2b',
      tip: 'Type x² as x^2. For a minus sign, use the − or - key.'
    },
    fractions: {
      year: 'S2',
      learnTools: n => (SCAFFOLD[n] || []).includes('tool') ? ['sc-tool'] : [],
      toolHash: n => TOOL_START[n],
      extra: {},
      ph: 'e.g. 2 1/4',
      tip: 'Type fractions with a slash, e.g. 3/4. Mixed numbers with a space, e.g. 2 1/4. Simplify your answer.',
      fmt: s => M(H(s))
    },
    scale: {
      year: 'S2',
      learnTools: n => (SCAFFOLD[n] || []).includes('draw') ? ['sc-draw'] : [],
      extra: {},
      ph: 'your answer',
      tip: 'You don’t need to type the units. Write bearings with three figures, e.g. 045.',
      fmt: s => String(s), weFig: ex => ex.diag && typeof diag === 'function' ? diag(ex.diag) : ''
    },
    // Pages made by "BGE/2 S1/_maker": each page says what it has (META, LEARN_TOOLS) and checks its own answers (pageCheck)
    generic: {
      year: typeof META !== 'undefined' ? META.year : 'S1',
      toolIds: typeof LEARN_TOOLS !== 'undefined' ? [...new Set(Object.values(LEARN_TOOLS).flat())] : [],
      learnTools: n => (typeof LEARN_TOOLS !== 'undefined' && LEARN_TOOLS[n]) || [],
      extra: {},
      ph: 'your answer',
      tip: (typeof META !== 'undefined' && META.tip) || 'Type just the answer. You don’t need to type the units.'
    },
    stats: {
      year: 'S2',
      learnTools: n => (SCAFFOLD[n] || []).includes('draw') ? ['sc-draw'] : [],
      extra: {},
      ph: 'your answer',
      tip: 'Type just the answer. You don’t need to type the units.',
      fmt: s => String(s)
    }
  };
  const TP = TOPICS[T];
  if (!TP) return;
  const fmt = TP.fmt || H;   // how the page writes questions, answers and hints (fractions use {3/4} markup; S2 pages use HTML)
  const S2 = T === 'fractions' || T === 'scale' || T === 'stats';
  const TOOL_IDS = TP.toolIds || ['sc-tool', 'sc-grid', 'sc-draw'];
  const EXTRA_IDS = ['sc-ord', 'sc-plot', 'sc-perim', 'sc-pyr'];

  /* ---------------- Checking an answer: {ok, msg}, or null when pupils mark it themselves ---------------- */
  function check(g, raw) {
    if (T === 'generic') return pageCheck(g, raw);
    const c = String(raw).replace(/[−–—]/g, '-');
    if (T === 'integers') {
      if (g.n === undefined) {   // putting numbers in order
        const want = (String(g.a).replace(/[−–]/g, '-').match(/-?\d+/g) || []).map(Number);
        const got = (c.match(/-?\d+/g) || []).map(Number);
        if (got.length !== want.length) return { ok: false, msg: `You need all ${want.length} numbers, with commas between them.` };
        const ok = got.every((v, i) => v === want[i]);
        return { ok, msg: ok ? '' : 'Smallest first: start with the most negative number.' };
      }
      const r = c.replace(/£|°c|°|degrees?|metres?|m\b|\s|,/gi, '');
      if (!/^-?\d+(\.\d+)?$/.test(r)) return { ok: false, msg: 'Type just the number, e.g. −5.' };
      const v = Number(r);
      if (v === g.n) return { ok: true };
      if (v === -g.n) return { ok: false, msg: 'Check the sign: should it be positive or negative?' };
      return { ok: false };
    }
    if (T === 'area') {
      const ok = answerOK(raw, g.n);
      if (ok && hasUnits(g.a) && !/[a-z£²]/i.test(raw)) return { ok: true, msg: `Remember the units: ${g.a}` };
      if (!ok && Array.isArray(g.n)) return { ok: false, msg: `This one needs ${g.n.length} answers.` };
      return { ok };
    }
    if (T === 'coords') {
      if (!g.chk) return null;
      const ok = checkAnswer(g.chk, raw);
      if (!ok && g.chk.pts && !/\(/.test(raw)) return { ok: false, msg: 'Write coordinates in brackets, e.g. (−3, 2).' };
      if (!ok && g.chk.pts) return { ok: false, msg: 'Along first (x), then up or down (y). Check the signs.' };
      return { ok };
    }
    if (T === 'algebra') {
      if (g.ex) {
        const t = parseExpr(raw);
        if (!t) return { ok: false, msg: 'Check how you typed it, e.g. 5a + 2b.' };
        const ok = sameMap(collect(t), g.ex);
        if (ok && t.length > Object.keys(g.ex).length) return { ok: false, msg: 'That is equal to the answer, but it isn’t simplified yet. Collect the like terms.' };
        return { ok, msg: ok ? '' : 'Check your like terms and the signs.' };
      }
      const ok = checkAnswer(raw, g);
      return { ok, msg: ok ? '' : 'Multiply before you add or subtract, and check any negative signs.' };
    }
    if (T === 'fractions') {
      const p = parseAns(String(raw).replace(/\s+of\b.*$/i, ''));   // "1/12 of S2" -> 1/12
      if (!p) return { ok: false, msg: 'Type a number like 3/4, 2 1/2 or 6.' };
      const same = p.v[0] === g.v[0] && p.v[1] === g.v[1];
      if (same && !p.simple) return { ok: false, msg: 'That is the right amount, but simplify it.' };
      return { ok: same, msg: same ? '' : 'Check your working: multiply across, or keep, change, flip.' };
    }
    if (T === 'scale' || T === 'stats') {
      const [ok, m] = judge(g, raw);
      if (ok) return { ok: true };
      if (/three figures/.test(m)) return { ok: false, msg: 'Bearings always have three figures, e.g. 045.' };
      return { ok: false, msg: m.replace(/^Not yet\.\s*/, '').replace(/Check your working, or show a hint\./, '').trim() };
    }
    return null;
  }

  /* Hints for integer questions that don't come with their own */
  function hints(g, step) {
    if (g.steps && g.steps.length) return g.steps;
    if (T === 'integers') {
      if (g.nl) {
        const [a, op, b] = g.nl;
        if (b < 0) {
          const m = -b;
          return op === '-'
            ? [`Two signs next to each other: − (${Neg(b)}).`, `Subtracting a negative is the same as adding: ${Neg(a)} + ${m}.`, `Start at ${Neg(a)} on the number line and move ${m} to the right.`]
            : [`Adding a negative is the same as subtracting: ${Neg(a)} − ${m}.`, `Start at ${Neg(a)} on the number line and move ${m} to the left.`];
        }
        if (op === '-') {
          const e = a - b;
          return [`Start at ${Neg(a)} on the number line.`, `Subtracting ${b} means move ${b} to the left (down).`,
            a > 0 && e < 0 ? `${a} jumps take you to 0, then ${b - a} more below zero.` : `You go further below zero: ${Math.abs(a)} + ${b} = ${Math.abs(e)} below zero.`];
        }
        const e = a + b;
        return [`Start at ${Neg(a)} on the number line.`, `Adding ${b} means move ${b} to the right (up).`,
          a < 0 && e > 0 ? `${-a} jumps take you to 0, then ${e} more.` : e === 0 ? `${-a} jumps take you exactly to 0.` : `You don't reach zero, so the answer is still negative.`];
      }
      if (step === 1) return g.n !== undefined
        ? ['Picture the number line: numbers get bigger as you go right.', 'A negative number closer to zero is bigger, e.g. −2 is bigger than −8.']
        : ['Picture the number line: negative numbers are to the left of zero.', 'The smallest number is the most negative one. Start with that.', 'Then work to the right, finishing with the biggest positive number.'];
      if (step === 7) return ['Ignore the signs and work it out with positive numbers first.', 'Then sort out the sign: same signs → positive, different signs → negative.', 'Three numbers? Count the negatives: even → positive, odd → negative.'];
    }
    return ['Press “See a worked example” and follow the same steps.'];
  }

  function phOf(g) {
    if (T === 'coords' && g.chk) return g.chk.pts ? (g.chk.pts.length > 1 ? 'e.g. (1, 2), (3, −1)' : 'e.g. (−3, 2)') : g.chk.num !== undefined ? 'a number' : 'your answer';
    if (T === 'area' && Array.isArray(g.n)) return 'e.g. 40 m and 96 m²';
    if (T === 'integers' && g.n === undefined) return 'e.g. −5, −1, 0, 3, 4';
    if (T === 'scale' || T === 'stats') return g.alts ? 'type your answer' : g.bear ? 'e.g. 045' : g.v && g.v.length > 1 ? 'all the numbers' : 'a number';
    return TP.ph;
  }
  const figOf = g => g.fig && typeof figSVG === 'function' ? figSVG(g.fig) : '';
  const qHTML = (g, cls) => { const L = long(g.q); return `<div class="${cls}${L ? ' long' : ''}">${fmt(g.q)}${L ? '' : ' = ?'}${g.fig ? `<div>${figOf(g)}</div>` : ''}${g.svg || ''}${g.tip ? `<p class="p-tip" style="margin:.4rem 0 0">${H(g.tip)}</p>` : ''}</div>`; };

  /* ---------------- Page header, tabs and panels ---------------- */
  const main = $('main');
  const topic = document.title;
  const TABS = [
    ['learn', 'Learn', 'Worked examples and tools'],
    ['practice', 'Practice', 'Answer questions and check them'],
    ['scaffold', 'Practise with a scaffold', 'Hints one step at a time'],
    ['flash', 'Flashcards', 'Say it, flip it, check it']
  ];
  const head = document.createElement('div');
  head.className = 'p-head';
  head.innerHTML = `<p class="kicker">${TP.year} · ${typeof META !== 'undefined' ? H(META.term) : 'Term 2'}</p><h1>${H(topic)}</h1><div id="pTabsTop"></div>`;
  // The tabs sit directly in <main> so they can stay stuck to the top of the screen while scrolling
  const tabsEl = document.createElement('div');
  tabsEl.className = 'p-tabs'; tabsEl.setAttribute('role', 'tablist'); tabsEl.setAttribute('aria-label', 'What do you want to do?');
  tabsEl.innerHTML = TABS.map(([k, t, s]) => `<button class="p-tab" role="tab" id="tab-${k}" aria-controls="p-${k}" data-tab="${k}">${t}<small>${s}</small></button>`).join('');
  const bar = document.createElement('div');
  bar.innerHTML = `<div class="p-stepbar">
      <label for="pStep">Step</label>
      <select id="pStep">
        <option value="all">All steps: the whole topic</option>
        ${WEEKS.map(w => `<optgroup label="${H(w.label)}">` + STEPS.slice(w.from - 1, w.to).map((s, k) => `<option value="${w.from + k}">Step ${w.from + k}: ${H(s.s)}</option>`).join('') + '</optgroup>').join('')}
      </select>
      <button class="btn alt small" id="pPrev">← Previous step</button>
      <button class="btn alt small" id="pFwd">Next step →</button>
    </div>
    <p class="p-ican" id="pIcan"></p>`;
  main.insertBefore(bar, main.firstChild);
  main.insertBefore(tabsEl, bar);
  main.insertBefore(head, tabsEl);

  const P = {};
  let before = bar.nextSibling;
  ['choose', 'learn', 'practice', 'scaffold', 'flash'].forEach(k => {
    const d = document.createElement('div');
    d.className = 'p-panel'; d.id = 'p-' + k; d.hidden = true;
    if (k !== 'choose') d.setAttribute('role', 'tabpanel');
    main.insertBefore(d, before);
    P[k] = d;
  });

  /* Choose a step (Learn and Scaffold need one) */
  P.choose.innerHTML = `<h2 class="p-h2" id="pChooseH"></h2>` + WEEKS.map(w => `<p class="p-wk">${H(w.label)}</p><ul class="p-choose">` +
    STEPS.slice(w.from - 1, w.to).map((s, k) => { const n = w.from + k; return `<li><button data-step="${n}"><span class="num">${n}</span><span>${H(s.s)}${s.eg ? `<span class="eg">${H(s.eg)}</span>` : ''}</span></button></li>`; }).join('') + '</ul>').join('');
  P.choose.addEventListener('click', e => { const b = e.target.closest('[data-step]'); if (b) go(S.tab, +b.dataset.step); });

  /* Learn: worked examples, the interactive tool, websites */
  P.learn.innerHTML = `<div class="p-intro"><p>Read the worked examples first, step by step. Then try the interactive tool to see how it works.</p></div>`;
  P.learn.appendChild($('examples'));
  const tools = document.createElement('div');
  tools.className = 'p-tools';
  tools.innerHTML = '<h2 class="p-h2">Interactive tool</h2>';
  TOOL_IDS.forEach(id => { if ($(id)) tools.appendChild($(id)); });
  P.learn.appendChild(tools);
  const links = $('links');
  if (links) {
    links.querySelector('h2').textContent = 'More help online';
    P.learn.appendChild(links);
  }
  P.learn.insertAdjacentHTML('beforeend', `<div class="p-next"><p>Ready to have a go?</p>
    <button class="btn" data-go="scaffold">Practise with a scaffold</button><button class="btn alt" data-go="practice">Practice without help</button></div>`);

  /* Practice */
  P.practice.innerHTML = `<div class="p-intro"><p>Type your answer and press <b>Check</b> (or Enter). If it’s not right, have another go. After two tries you can see the answer.</p></div>
    <h2 class="p-h2" id="prH">Practice</h2>
    <div class="p-controls" id="prControls">
      <label>Questions <select id="prCount"><option>4</option><option selected>6</option><option>8</option><option>10</option><option>12</option></select></label>
      <button class="btn" id="prNew">New questions</button>
      <span class="p-score" id="prScore" aria-live="polite"></span>
    </div>
    <p class="p-tip">${H(TP.tip)}</p>
    <ol class="p-qs" id="prQs"></ol>
    <div class="p-done" id="prDone" hidden></div>`;
  if (T === 'coords' && $('numWrap')) $('prControls').insertBefore($('numWrap'), $('prNew'));

  /* Practise with a scaffold */
  P.scaffold.innerHTML = `<div class="p-intro"><p>One question at a time. Stuck? Press <b>Show a hint</b> to get the next step, or look at a worked example.</p></div>
    <h2 class="p-h2">Practise with a scaffold</h2>
    <div class="panel">
      <div id="scQ"></div>
      <ol class="p-sc-steps" id="scSteps"></ol>
      <div class="p-sc-row">
        <label for="scIn" class="sr">Your answer</label>
        <input id="scIn" autocomplete="off" spellcheck="false" placeholder="${H(TP.ph)}">
        <button class="btn" id="scCheck">Check</button>
        <button class="btn alt" id="scHint">Show a hint</button>
        <button class="btn alt" id="scNew">New question</button>
      </div>
      <p class="p-tip" style="margin:.4rem 0 0">${H(TP.tip)}</p>
      <div class="feedback" id="scFb" role="status"></div>
      <div class="p-streak" id="scStreak" aria-live="polite"></div>
      <div class="p-sc-extra">
        <button class="btn alt small" id="scWeBtn">See a worked example</button>
        <button class="btn alt small" id="scNlBtn" hidden>Show it on a number line</button>
        <button class="btn alt small" id="scShow" hidden>Show the answer</button>
      </div>
      <div class="nl-scroll p-nl" id="scNl" hidden></div>
      <div class="p-we" id="scWe" hidden></div>
    </div>
    <div id="scMore"><h3 class="p-more-h">More practice with help</h3></div>
    <div class="p-next"><p>Getting them right without hints?</p><button class="btn" data-go="practice">Try Practice</button></div>`;
  EXTRA_IDS.forEach(id => { if ($(id)) $('scMore').appendChild($(id)); });

  /* Flashcards */
  P.flash.innerHTML = `<div class="p-intro"><p>Read the question and say your answer out loud. Then flip the card to check, and press <b>Got it</b> or <b>Not yet</b>. Choose a deck to change the cards.</p></div>`;
  P.flash.appendChild($('flashcards'));

  /* Anything still left in the old scaffold section isn't used here */
  if ($('scaffold')) $('scaffold').hidden = true;

  /* Top bar: point it at the course site */
  const brand = document.querySelector('.topbar .brand');
  if (brand && window.PUPIL_SITE) { brand.textContent = 'Maths course guide'; brand.href = window.PUPIL_SITE.root + '/index.html'; }
  const crumbs = document.querySelector('.topbar .crumbs');
  if (crumbs) crumbs.innerHTML = `<a href="../../index.html">${TP.year}</a> › ${H(topic)}`;

  /* ---------------- State and addresses ---------------- */
  const S = { tab: 'learn', step: 'all' };
  let shownView;   // the step the page's own showView last drew

  function readHash() {
    const h = decodeURIComponent(location.hash.slice(1));
    const ok = n => n >= 1 && n <= NS;
    let m = h.match(/^step-(\d+)$/);
    if (m && ok(+m[1])) return { tab: 'learn', step: +m[1] };
    if (h === 'whole-topic') return { tab: 'practice', step: 'all' };
    m = h.match(/^(learn|practice|scaffold|flashcards)(?:-(\d+|all))?$/);
    if (m) return { tab: m[1] === 'flashcards' ? 'flash' : m[1], step: m[2] && m[2] !== 'all' && ok(+m[2]) ? +m[2] : 'all' };
    return { tab: 'learn', step: 'all' };
  }
  const hashOf = (tab, step) => '#' + (tab === 'flash' ? 'flashcards' : tab) + '-' + step;
  function go(tab, step) {
    const h = hashOf(tab, step);
    if (location.hash === h) apply(); else location.hash = h;
  }
  window.removeEventListener('hashchange', fromHash);   // the teaching page's own navigation
  window.addEventListener('hashchange', () => { Object.assign(S, readHash()); apply(true); });

  const tabsTop = $('pTabsTop');
  function toTop() {
    const y = tabsTop.getBoundingClientRect().top + window.scrollY;
    if (window.scrollY > y) window.scrollTo(0, y);
  }

  function apply(scroll) {
    const stepChanged = S.step !== shownView;
    if (stepChanged) {
      showView(S.step); shownView = S.step;
      TOOL_IDS.forEach(id => { if ($(id)) tools.appendChild($(id)); });
      EXTRA_IDS.forEach(id => { if ($(id)) $('scMore').appendChild($(id)); });
    }
    const st = S.step, needStep = (S.tab === 'learn' || S.tab === 'scaffold') && st === 'all';

    // Tabs, step picker and "I can"
    document.querySelectorAll('.p-tab').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === S.tab)));
    $('pStep').value = String(st);
    $('pPrev').disabled = st === 'all' || st <= 1;
    $('pFwd').disabled = st !== 'all' && st >= NS;
    $('pFwd').textContent = st === 'all' ? 'Start at step 1 →' : 'Next step →';
    $('pIcan').innerHTML = st === 'all'
      ? 'All the steps mixed together: good for revising the whole topic.'
      : `<b>Step ${st} of ${NS}:</b> ${H(STEPS[st - 1].s)} ${STEPS[st - 1].eg ? `<span>${H(STEPS[st - 1].eg)}</span>` : ''}`;
    Object.entries(P).forEach(([k, d]) => d.hidden = k !== (needStep ? 'choose' : S.tab));
    if (needStep) $('pChooseH').textContent = S.tab === 'learn' ? 'Which step do you want to learn?' : 'Which step do you want to practise with help?';

    // Learn: which tools show for this step
    let anyTool = false;
    TOOL_IDS.forEach(id => {
      const el = $(id); if (!el) return;
      const on = st !== 'all' && TP.learnTools(st).includes(id);
      el.hidden = !on; anyTool = anyTool || on;
      if (on && id === 'sc-tool' && stepChanged && TP.toolHash) toolLoad(TP.toolHash(st));
      if (on && id === 'sc-draw' && stepChanged && typeof DRAW_START !== 'undefined' && DRAW_START[st]) drLoad(DRAW_START[st]);
    });
    tools.hidden = !anyTool;
    tools.querySelector('h2').textContent = $('sc-draw') && !$('sc-draw').hidden ? 'Step-by-step drawing tool' : 'Interactive tool';
    if (links) setTimeout(() => {
      const cards = [...$('linkCards').children].filter(c => getComputedStyle(c).display !== 'none');
      links.hidden = st === 'all' || !cards.length;
    }, 60);
    // The tool measures itself when it loads. If that happened while it was hidden, load it again now.
    const tf = $('toolFrame');
    if (S.tab === 'learn' && tf && !$('sc-tool').hidden && parseFloat(tf.style.height || '9999') < 200) {
      try { tf.contentWindow.location.reload(); } catch (e) { /* opened from a file: leave it */ }
    }

    // Scaffold: the extra scaffolds for this step
    let anyExtra = false;
    EXTRA_IDS.forEach(id => { const el = $(id); if (!el) return; const on = st !== 'all' && (TP.extra[st] || []).includes(id); el.hidden = !on; anyExtra = anyExtra || on; });
    $('scMore').hidden = !anyExtra;

    if (S.tab === 'practice' && (stepChanged || PR.step !== st)) prNew();
    if (S.tab === 'scaffold' && st !== 'all' && (stepChanged || SC.step !== st)) scNew();
    if (scroll) toTop();
  }

  tabsEl.addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) go(b.dataset.tab, S.step); });
  $('pStep').onchange = e => go(S.tab, e.target.value === 'all' ? 'all' : +e.target.value);
  $('pPrev').onclick = () => { if (S.step !== 'all' && S.step > 1) go(S.tab, S.step - 1); };
  $('pFwd').onclick = () => go(S.tab, S.step === 'all' ? 1 : Math.min(NS, S.step + 1));
  main.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b && b.closest('.p-panel')) go(b.dataset.go, b.dataset.step ? (b.dataset.step === 'all' ? 'all' : +b.dataset.step) : S.step); });

  /* ---------------- Practice ---------------- */
  let PR = { step: null, qs: [] };
  function prNew() {
    const steps = S.step === 'all' ? ALL : [S.step];
    PR = { step: S.step, qs: makeQs(steps, +$('prCount').value).map(g => ({ g, tries: 0, state: '' })) };
    $('prH').textContent = S.step === 'all' ? 'Practice: the whole topic' : `Practice: step ${S.step}`;
    $('prQs').innerHTML = PR.qs.map((q, i) => {
      const self = check(q.g, 'x') === null;
      return `<li class="p-q" data-i="${i}">
        <div class="p-qn">Question ${i + 1}${S.step === 'all' ? `<span>Step ${q.g.st}</span>` : ''}</div>
        ${qHTML(q.g, 'p-qt')}
        <div class="p-row">${self
          ? `<button class="btn alt" data-a="reveal">Work it out, then show the answer</button>`
          : `<input aria-label="Your answer to question ${i + 1}" placeholder="${H(phOf(q.g))}" autocomplete="off" spellcheck="false"><button class="btn" data-a="check">Check</button>`}</div>
        <div class="feedback" role="status"></div>
        <div class="p-after"></div>
      </li>`;
    }).join('');
    $('prDone').hidden = true;
    prScore();
  }
  function prScore() {
    const right = PR.qs.filter(q => q.state === 'ok').length, done = PR.qs.filter(q => q.state).length;
    $('prScore').textContent = `${right} right out of ${PR.qs.length}`;
    if (done < PR.qs.length || !PR.qs.length) { $('prDone').hidden = true; return; }
    const missed = [...new Set(PR.qs.filter(q => q.state !== 'ok').map(q => q.g.st))].sort((a, b) => a - b);
    const all = right === PR.qs.length;
    $('prDone').innerHTML = `<h3>You got ${right} out of ${PR.qs.length}${all ? '. Brilliant!' : '.'}</h3>` +
      (all ? `<p>${S.step === 'all' || S.step >= NS ? 'Try a new set, or test yourself with the flashcards.' : 'Try a new set, or move on to the next step.'}</p>`
           : `<p>Have another look at ${missed.length > 1 ? 'these steps' : 'this step'}, then try again:</p>` +
             missed.map(n => `<p><b>Step ${n}:</b> ${H(STEPS[n - 1].s)} <button class="btn alt small" data-go="learn" data-step="${n}">Learn</button> <button class="btn alt small" data-go="scaffold" data-step="${n}">Practise with a scaffold</button></p>`).join('')) +
      `<div class="btn-row"><button class="btn" id="prAgain">New questions</button>${all && S.step !== 'all' && S.step < NS ? `<button class="btn alt" data-go="practice" data-step="${S.step + 1}">Next step →</button>` : ''}</div>`;
    $('prDone').hidden = false;
    $('prAgain').onclick = () => { prNew(); toTop(); };
  }
  function prReveal(li, q, label) {
    q.state = q.state || 'shown';
    li.classList.add(q.state === 'ok' ? 'ok' : 'shown');
    const inp = li.querySelector('input'); if (inp) inp.disabled = true;
    li.querySelectorAll('[data-a="check"],[data-a="show"],[data-a="reveal"]').forEach(b => b.remove());
    li.querySelector('.p-after').innerHTML = `<div class="p-ans">${label || 'Answer'}: <b>${fmt(q.g.a)}</b></div>` +
      (q.g.steps && q.g.steps.length ? `<details><summary>How to do it</summary><ol>${q.g.steps.map(s => `<li>${fmt(s)}</li>`).join('')}</ol></details>` : '');
  }
  function prCheck(li) {
    const i = +li.dataset.i, q = PR.qs[i], inp = li.querySelector('input'), fb = li.querySelector('.feedback');
    if (q.state) return;
    if (!inp.value.trim()) { fb.className = 'feedback no'; fb.textContent = 'Type your answer first.'; return; }
    const r = check(q.g, inp.value);
    if (r.ok) {
      q.state = 'ok'; li.classList.add('ok'); inp.disabled = true;
      li.querySelectorAll('[data-a]').forEach(b => b.remove());
      li.querySelector('.p-after').innerHTML = '';
      fb.className = 'feedback ok'; fb.textContent = 'Correct!' + (r.msg ? ' ' + r.msg : '');
      const next = [...$('prQs').querySelectorAll('input:not(:disabled)')].find(x => +x.closest('.p-q').dataset.i > i);
      if (next) next.focus({ preventScroll: false });
    } else {
      q.tries++;
      fb.className = 'feedback no';
      fb.textContent = 'Not yet. ' + (r.msg || 'Check your working and try again.');
      if (q.tries >= 2 && !li.querySelector('[data-a="show"]'))
        li.querySelector('.p-after').innerHTML = `<div class="p-row"><button class="btn alt small" data-a="show">Show the answer</button>
          <button class="btn alt small" data-go="scaffold" data-step="${q.g.st}">Get help with step ${q.g.st}</button></div>`;
      inp.select();
    }
    prScore();
  }
  $('prQs').addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if (!b) return;
    const li = b.closest('.p-q'), q = PR.qs[+li.dataset.i];
    if (b.dataset.a === 'check') prCheck(li);
    if (b.dataset.a === 'show') { prReveal(li, q); li.querySelector('.feedback').textContent = ''; prScore(); }
    if (b.dataset.a === 'reveal') {
      prReveal(li, q);
      q.state = '';
      li.classList.remove('shown');
      li.querySelector('.p-after').insertAdjacentHTML('beforeend', `<div class="p-row"><button class="btn small got" data-a="mine-ok">I got it right</button><button class="btn small notyet" data-a="mine-no">Not this time</button></div>`);
    }
    if (b.dataset.a === 'mine-ok' || b.dataset.a === 'mine-no') {
      q.state = b.dataset.a === 'mine-ok' ? 'ok' : 'shown';
      li.classList.add(q.state === 'ok' ? 'ok' : 'shown');
      b.parentElement.remove();
      prScore();
    }
  });
  $('prQs').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('input')) prCheck(e.target.closest('.p-q')); });
  $('prNew').onclick = prNew;
  $('prCount').onchange = prNew;

  /* ---------------- Practise with a scaffold ---------------- */
  let SC = { step: null, g: null, hints: [], shown: 0, tries: 0, done: false, streak: 0, we: 0 };
  function scNew() {
    const st = S.step; if (st === 'all') return;
    let g, n = 0;
    do { g = GEN[st](); n++; } while (check(g, 'x') === null && n < 40);
    if (SC.step !== st) SC.streak = 0;
    SC = { ...SC, step: st, g, hints: hints(g, st), shown: 0, tries: 0, done: false };
    $('scIn').placeholder = phOf(g);
    $('scQ').innerHTML = qHTML(g, 'p-sc-q');
    $('scSteps').innerHTML = '';
    $('scIn').value = ''; $('scIn').disabled = false;
    $('scFb').textContent = ''; $('scFb').className = 'feedback';
    $('scHint').disabled = false; $('scHint').textContent = 'Show a hint';
    $('scCheck').hidden = false;
    $('scShow').hidden = true;
    $('scNlBtn').hidden = !(T === 'integers' && g.nl); $('scNl').hidden = true;
    $('scWe').hidden = true; $('scWeBtn').textContent = 'See a worked example';
  }
  function scHint() {
    if (SC.shown < SC.hints.length) {
      const li = document.createElement('li'); li.innerHTML = fmt(SC.hints[SC.shown++]); $('scSteps').appendChild(li);
    }
    if (SC.shown >= SC.hints.length) { $('scHint').disabled = true; $('scHint').textContent = 'No more hints'; if (!SC.done) $('scShow').hidden = false; }
  }
  function scCheck() {
    if (SC.done) { scNew(); $('scIn').focus(); return; }
    const raw = $('scIn').value, fb = $('scFb');
    if (!raw.trim()) { fb.className = 'feedback no'; fb.textContent = 'Type your answer first.'; return; }
    const r = check(SC.g, raw);
    if (r.ok) {
      SC.done = true;
      const helped = SC.shown > 0;
      SC.streak = helped ? 0 : SC.streak + 1;
      fb.className = 'feedback ok';
      fb.innerHTML = `Correct: ${fmt(SC.g.a)}.` + (r.msg && /units/.test(r.msg) ? ' Remember the units.' : '') + ' Press New question (or Enter) for another.';
      $('scStreak').textContent = SC.streak >= 3 ? `${SC.streak} in a row without hints! You could try Practice now.` : '';
      $('scShow').hidden = true;
    } else {
      SC.tries++;
      fb.className = 'feedback no';
      fb.textContent = 'Not yet. ' + (r.msg ? r.msg + ' ' : '') + (SC.shown < SC.hints.length ? 'Press Show a hint for the next step.' : 'Look back at the hints.');
      if (SC.tries >= 2 && SC.shown >= SC.hints.length) $('scShow').hidden = false;
      $('scStreak').textContent = '';
      SC.streak = 0;
    }
  }
  $('scCheck').onclick = scCheck;
  $('scIn').addEventListener('keydown', e => { if (e.key === 'Enter') scCheck(); });
  $('scHint').onclick = scHint;
  $('scNew').onclick = () => { scNew(); $('scIn').focus(); };
  $('scShow').onclick = () => {
    SC.done = true; SC.streak = 0;
    while (SC.shown < SC.hints.length) scHint();
    $('scFb').className = 'feedback'; $('scFb').innerHTML = `The answer is <b>${fmt(SC.g.a)}</b>. Read the hints, then press New question and try another.`;
    $('scShow').hidden = true; $('scStreak').textContent = '';
  };

  /* Worked example, shown under the question */
  function weHTML(ex) {
    let fig = '';
    if (ex.fig && typeof figSVG === 'function') fig = `<div class="ex-fig">${T === 'coords' ? figSVG({ m: 'dec', ...ex.fig }) : figSVG(ex.fig)}</div>`;
    if (ex.shapes && typeof shapesSVG === 'function') fig += `<div class="ex-fig">${shapesSVG()}</div>`;
    if (TP.weFig) fig += TP.weFig(ex);
    if (ex.svg) fig += `<div class="ex-fig">${ex.svg}</div>`;
    const f = S2 ? fmt : (x => x), L = long(ex.q);
    return `<div class="ex"><div class="exq${L ? ' long' : ''}">${f(ex.q)}</div>${fig}<ol>${ex.steps.map(s => `<li>${f(s)}</li>`).join('')}</ol>
      <div class="exa">${L ? 'Answer: ' : f(ex.q) + ' = '}${f(ex.a)}</div>${ex.note ? `<div class="note">${f(ex.note)}</div>` : ''}</div>`;
  }
  $('scWeBtn').onclick = () => {
    const list = (typeof WE !== 'undefined' && WE[SC.step]) || [];
    if (!list.length) { $('scWe').hidden = false; $('scWe').innerHTML = '<p>There isn’t a worked example for this step. Try the Learn tab.</p>'; return; }
    if ($('scWe').hidden) SC.we = SC.we % list.length; else SC.we = (SC.we + 1) % list.length;
    $('scWe').innerHTML = weHTML(list[SC.we]); $('scWe').hidden = false;
    $('scWeBtn').textContent = list.length > 1 ? 'Another worked example' : 'See a worked example';
  };

  /* Integers: draw the question as a jump on the number line */
  $('scNlBtn').onclick = () => {
    if (T !== 'integers' || !SC.g.nl) return;
    const [a, op, b] = SC.g.nl, move = op === '-' ? -b : b, end = a + move, y = 80;
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 900 120'); svg.setAttribute('class', 'nl');
    svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', `Number line: start at ${Neg(a)} and move ${Math.abs(move)} to the ${move > 0 ? 'right' : 'left'}`);
    drawAxis(svg, y);
    const x1 = xOf(a), x2 = xOf(end), top = y - 8 - Math.min(62, Math.abs(x2 - x1) * 0.35 + 18);
    svg.appendChild(el('path', { d: `M${x1} ${y - 6} Q ${(x1 + x2) / 2} ${top} ${x2} ${y - 6}`, class: 'hop ' + (move > 0 ? 'up' : 'down') }));
    svg.appendChild(el('text', { x: (x1 + x2) / 2, y: (top + y) / 2 - 6, class: 'hoplbl', fill: move > 0 ? 'var(--sea)' : 'var(--neg)' }, `${Math.abs(move)} to the ${move > 0 ? 'right' : 'left'}`));
    svg.appendChild(el('circle', { cx: x1, cy: y, r: 8, class: 'dot', fill: 'var(--deep)' }));
    svg.appendChild(el('circle', { cx: x2, cy: y, r: 8, class: 'dot', fill: move > 0 ? 'var(--sea)' : 'var(--neg)' }));
    $('scNl').innerHTML = '<p class="p-tip" style="margin:0 0 .3rem">Start at the dark dot. Where do you land?</p>';
    $('scNl').appendChild(svg); $('scNl').hidden = false;
  };

  /* Coordinates: whole numbers, decimals or fractions changes practice and scaffold questions too */
  if (T === 'coords' && $('numSel')) $('numSel').addEventListener('change', () => {
    shownView = undefined; PR.step = null; SC.step = null; apply();
  });

  /* ---------------- Start ---------------- */
  Object.assign(S, readHash());
  apply();
  if (S.tab === 'practice' && !PR.qs.length) prNew();
})();
