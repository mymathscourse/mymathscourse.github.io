/* Reading settings for pupils, on every page of the site (and the hub pages copied onto it).
   Saved on the pupil's device. Nothing is on unless a pupil turns it on, apart from word tips.
   - Text size, more space between lines and letters, an easier-to-read font
   - Coloured background (like a coloured overlay sheet)
   - Read aloud: 🔊 buttons on questions and worked examples, and "Read this" for any text a pupil
     highlights. Maths is read the way you'd say it: x² → "x squared", ¾ → "three quarters".
   - Worked examples one step at a time
   - Calmer screen: no moving or flashing things
   - Word tips on/off (the dotted underlines from wordtips.js)
   Site pages have a "Reading settings" button in the header; hub pages get a small button in the corner. */
(function () {
  const KEY = "a11y-settings";
  const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
                  set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
  const DEF = { size: 0, space: false, font: false, tint: "none", read: false, steps: false, calm: false };
  let S = Object.assign({}, DEF);
  try { Object.assign(S, JSON.parse(store.get(KEY) || "{}")); } catch (e) {}
  const H = document.documentElement;
  const SIZES = ["100%", "112.5%", "125%", "150%"];
  const SIZE_NAMES = ["Normal", "Big", "Bigger", "Biggest"];
  const TINTS = { none: ["No colour", "#ffffff"], cream: ["Cream", "#FBEFCB"], yellow: ["Yellow", "#FFF5A5"],
                  blue: ["Blue", "#D3E6F8"], green: ["Green", "#D7F0D2"], pink: ["Pink", "#F8D9E4"], grey: ["Grey", "#E4E4E4"] };

  // ---------------------------------------------------------------- styles
  const css = `
html.a-size-1 { font-size: 112.5% } html.a-size-2 { font-size: 125% } html.a-size-3 { font-size: 150% }
html.a-space :is(p, li, dd, dt, td, th, label, blockquote, figcaption, .exq, .exa, .note):not(.katex *, mjx-container *) { line-height: 1.85 !important; letter-spacing: .03em !important; word-spacing: .14em !important }
html.a-font body, html.a-font body :is(p, li, dd, dt, td, th, label, span, div, a, button, input, select, textarea, h1, h2, h3, h4, h5, strong, b, em):not(.katex, .katex *, mjx-container, mjx-container *) { font-family: "Atkinson Hyperlegible", Verdana, Tahoma, sans-serif !important }
html.a-calm *, html.a-calm *::before, html.a-calm *::after { animation-duration: .001s !important; animation-iteration-count: 1 !important; animation-delay: 0s !important; transition-duration: .001s !important; transition-delay: 0s !important; scroll-behavior: auto !important }
#a11y-tint { position: fixed; inset: 0; pointer-events: none; mix-blend-mode: multiply; z-index: 2147483000 }
@media print { #a11y-tint, #a11y-fab, #a11y-panel, .a11y-say, #a11y-sel, .a11y-next { display: none !important } .ex li[data-a11y-hidden], .ex .exa[data-a11y-hidden] { display: revert !important } }
#a11y-fab { position: fixed; left: 12px; bottom: 12px; z-index: 2147483100; font: 700 .95rem/1 "Atkinson Hyperlegible", Verdana, sans-serif; color: #fff; background: #1C6670; border: 2px solid #fff; border-radius: 999px; padding: .55rem .85rem; box-shadow: 0 3px 10px rgba(0,0,0,.25); cursor: pointer }
#a11y-fab:focus-visible, #a11y-panel :focus-visible, .a11y-say:focus-visible, .a11y-next:focus-visible, #a11y-sel:focus-visible { outline: 3px solid #F3C64F; outline-offset: 2px }
#a11y-panel { position: fixed; z-index: 2147483200; right: 12px; top: 12px; width: min(23rem, calc(100vw - 24px)); max-height: calc(100vh - 24px); overflow: auto;
  background: #fff; color: #17262E; border: 2px solid #1C6670; border-radius: 14px; box-shadow: 0 10px 30px rgba(0,0,0,.25); padding: 1rem 1.1rem 1.1rem;
  font: 400 1rem/1.45 "Atkinson Hyperlegible", Verdana, sans-serif; text-align: left; letter-spacing: normal; word-spacing: normal }
#a11y-panel h2 { font: 700 1.2rem/1.2 "Lexend", "Atkinson Hyperlegible", sans-serif; margin: 0; color: #0E3A42 }
#a11y-panel .a-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: .6rem }
#a11y-panel .a-x { font: 700 1.4rem/1 sans-serif; background: none; border: 0; color: #1C6670; cursor: pointer; padding: .2rem .45rem; border-radius: 6px }
#a11y-panel fieldset { border: 0; padding: 0; margin: 0 0 .8rem }
#a11y-panel legend { font-weight: 700; margin-bottom: .3rem; padding: 0 }
#a11y-panel .a-row { display: flex; flex-wrap: wrap; gap: .35rem }
#a11y-panel .a-opt { font: inherit; font-size: .92rem; border: 2px solid #C9D6D5; background: #fff; color: #17262E; border-radius: 8px; padding: .3rem .6rem; cursor: pointer; min-height: 2.4rem }
#a11y-panel .a-opt[aria-pressed="true"] { border-color: #1C6670; background: #DCEDEC; font-weight: 700 }
#a11y-panel .a-sw { width: 1.1rem; height: 1.1rem; display: inline-block; border-radius: 4px; border: 1px solid #8aa; vertical-align: -3px; margin-right: .3rem }
#a11y-panel .a-check { display: flex; gap: .6rem; align-items: flex-start; padding: .45rem 0; border-top: 1px solid #E2E8E8; cursor: pointer }
#a11y-panel .a-check input { width: 1.3rem; height: 1.3rem; margin: .1rem 0 0; flex: none; accent-color: #1C6670 }
#a11y-panel .a-check small { display: block; color: #55666E; font-size: .86rem }
#a11y-panel .a-reset { font: inherit; font-size: .9rem; margin-top: .6rem; background: none; border: 0; color: #1C6670; text-decoration: underline; cursor: pointer; padding: 0 }
.a11y-say { font: 400 .95rem/1 sans-serif; background: #DCEDEC; color: #0E3A42; border: 1.5px solid #1C6670; border-radius: 999px; padding: .25rem .5rem; cursor: pointer; margin: .25rem 0; vertical-align: middle }
.a11y-say[aria-pressed="true"] { background: #F3C64F }
.ex > .a11y-say { float: right; margin: 0 0 .3rem .5rem }
#a11y-sel { position: absolute; z-index: 2147483150; font: 700 .9rem/1 "Atkinson Hyperlegible", sans-serif; background: #1C6670; color: #fff; border: 2px solid #fff; border-radius: 999px; padding: .45rem .75rem; box-shadow: 0 3px 10px rgba(0,0,0,.25); cursor: pointer }
.a11y-next { font: 700 .95rem/1.2 "Atkinson Hyperlegible", sans-serif; margin: .4rem 0 0; background: #1C6670; color: #fff; border: 0; border-radius: 8px; padding: .45rem .8rem; cursor: pointer }
.ex li[data-a11y-hidden], .ex .exa[data-a11y-hidden], .ex .note[data-a11y-hidden] { display: none !important }
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) #a11y-panel { background: #16252A; color: #E6EEEE; border-color: #6CC3C9 }
  :root:not([data-theme="light"]) #a11y-panel h2 { color: #BFE6E6 } :root:not([data-theme="light"]) #a11y-panel .a-opt { background: #0F1A1E; color: #E6EEEE; border-color: #2A3D42 }
  :root:not([data-theme="light"]) #a11y-panel .a-opt[aria-pressed="true"] { background: #1B3A3E; border-color: #6CC3C9 } :root:not([data-theme="light"]) #a11y-panel .a-check small { color: #9DB0B4 } }`;
  const st = document.createElement("style"); st.id = "a11y-style"; st.textContent = css; document.head.append(st);

  // ---------------------------------------------------------------- apply settings
  let tint = null;
  function apply() {
    [1, 2, 3].forEach(i => H.classList.toggle("a-size-" + i, S.size === i));
    H.classList.toggle("a-space", !!S.space);
    H.classList.toggle("a-font", !!S.font);
    H.classList.toggle("a-calm", !!S.calm);
    if (S.font && !document.querySelector('link[href*="Atkinson+Hyperlegible"]')) {
      const l = document.createElement("link"); l.rel = "stylesheet";
      l.href = "https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:wght@400;700&display=swap";
      document.head.append(l);
    }
    if (S.tint !== "none" && TINTS[S.tint]) {
      if (!tint) { tint = document.createElement("div"); tint.id = "a11y-tint"; tint.setAttribute("aria-hidden", "true"); document.body.append(tint); }
      tint.style.background = TINTS[S.tint][1];
    } else if (tint) { tint.remove(); tint = null; }
    readButtons(); stepExamples();
    if (!S.read) { hideSel(); stopSpeaking(); }
  }
  function save() { store.set(KEY, JSON.stringify(S)); apply(); syncPanel(); }

  // ---------------------------------------------------------------- maths into words
  const SUP = { "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9", "⁻": "minus ", "ⁿ": "n", "ˣ": "x", "⁺": "plus " };
  const SUB = { "₀": "0", "₁": "1", "₂": "2", "₃": "3", "₄": "4", "₅": "5", "₆": "6", "₇": "7", "₈": "8", "₉": "9", "ₙ": "n" };
  const FR = { "½": " a half", "⅓": " a third", "⅔": " two thirds", "¼": " a quarter", "¾": " three quarters", "⅕": " a fifth", "⅖": " two fifths", "⅗": " three fifths", "⅘": " four fifths", "⅙": " a sixth", "⅚": " five sixths", "⅛": " an eighth", "⅜": " three eighths", "⅝": " five eighths", "⅞": " seven eighths", "⅒": " a tenth" };
  const power = p => p === "2" ? " squared" : p === "3" ? " cubed" : ` to the power ${p}`;
  function mathWords(s) {
    s = s.replace(/(\d)\s+(mm|cm|km|m)([²³])(?![a-zA-Z])/g, (m, a, u, p) => `${a} ${p === "²" ? "square" : "cubic"} ${{ mm: "millimetres", cm: "centimetres", km: "kilometres", m: "metres" }[u]}`);
    s = s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻ⁿˣ⁺]+/g, m => power([...m].map(c => SUP[c]).join("")));
    s = s.replace(/[₀₁₂₃₄₅₆₇₈₉ₙ]+/g, m => " " + [...m].map(c => SUB[c]).join(""));
    s = s.replace(/\^\(?([\w.+−-]+)\)?/g, (m, p) => power(p));
    s = s.replace(/[½⅓⅔¼¾⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞⅒]/g, m => FR[m]);
    s = s.replace(/\bdy\s*\/\s*dx\b/g, "d y by d x");
    s = s.replace(/\b([fgh])\s*(⁻¹|\^-1)?\(([^()]{1,12})\)/g, (m, f, inv, x) => `${f}${inv ? " inverse" : ""} of ${x}`);
    s = s.replace(/(\d|\b[a-z])\s*\/\s*(\d+|[a-z]\b)/g, "$1 over $2");
    s = s.replace(/∛\s*/g, " the cube root of ").replace(/√\s*/g, " the square root of ");
    s = s.replace(/([\d)a-z])\s*–\s*(?=[\d(−-]|[a-z]\b)/g, "$1 minus ");
    s = s.replace(/(^|[\s(=,:;])[−-](?=\s?[\d£a-zA-Z(√])/g, "$1minus ");
    s = s.replace(/\s?\+\s?/g, " plus ");
    s = s.replace(/\s[−-]\s/g, " minus ").replace(/−/g, " minus ");
    s = s.replace(/×|·/g, " times ").replace(/÷/g, " divided by ").replace(/±/g, " plus or minus ")
         .replace(/≤/g, " is less than or equal to ").replace(/≥/g, " is greater than or equal to ").replace(/≠/g, " is not equal to ")
         .replace(/≈/g, " is approximately ").replace(/\s<\s/g, " is less than ").replace(/\s>\s/g, " is greater than ")
         .replace(/°/g, " degrees").replace(/π/g, " pi ").replace(/θ/g, " theta ").replace(/∠/g, " angle ").replace(/△/g, " triangle ")
         .replace(/\s*=\s*/g, " equals ").replace(/→/g, ", becomes, ").replace(/…/g, ", and so on");
    return s.replace(/\s+/g, " ").trim();
  }
  function group(t, i) {             // reads {…} starting at t[i] === "{"; returns [inside, next index]
    let d = 0, j = i;
    for (; j < t.length; j++) { if (t[j] === "{") d++; else if (t[j] === "}" && --d === 0) break; }
    return [t.slice(i + 1, j), j + 1];
  }
  function texWords(t) {
    t = t.replace(/\\(left|right|displaystyle|,|;|!|quad|qquad)/g, " ").replace(/\\[dt]frac/g, "\\frac");
    let out = "", i = 0;
    while (i < t.length) {
      if (t.startsWith("\\frac", i) && t[i + 5] === "{") {
        const [a, j] = group(t, i + 5); const [b, k] = t[j] === "{" ? group(t, j) : ["", j];
        out += ` ${texWords(a)} over ${texWords(b)} `; i = k; continue;
      }
      if (t.startsWith("\\sqrt", i)) {
        let j = i + 5, n = "";
        if (t[j] === "[") { const e = t.indexOf("]", j); n = t.slice(j + 1, e); j = e + 1; }
        const [a, k] = t[j] === "{" ? group(t, j) : [t[j] || "", j + 1];
        out += ` the ${n === "3" ? "cube" : n ? n + "th" : "square"} root of ${texWords(a)} `; i = k; continue;
      }
      if (t[i] === "^" ) {
        let j = i + 1, p;
        if (t[j] === "{") [p, j] = group(t, j);
        else if (t[j] === "\\") { const m = t.slice(j).match(/^\\[a-zA-Z]+/); p = m[0]; j += p.length; }
        else p = t[j++];
        p = p.trim();
        out += /^\\circ$/.test(p) ? " degrees " : power(texWords(p)) + " "; i = j; continue;
      }
      if (t[i] === "_") { let j = i + 1, p; if (t[j] === "{") [p, j] = group(t, j); else p = t[j++]; out += " " + texWords(p) + " "; i = j; continue; }
      if (t.startsWith("\\text", i) || t.startsWith("\\mathrm", i) || t.startsWith("\\mathbf", i)) {
        const b = t.indexOf("{", i); if (b > -1) { const [a, j] = group(t, b); out += " " + a + " "; i = j; continue; }
      }
      out += t[i]; i++;
    }
    const W = { times: "×", div: "÷", pm: "±", le: "≤", leq: "≤", ge: "≥", geq: "≥", neq: "≠", ne: "≠", approx: "≈", cdot: "×", pi: "π", theta: "θ",
                circ: "°", alpha: "alpha", beta: "beta", sin: "sin", cos: "cos", tan: "tan", log: "log", ln: "l n", infty: "infinity", lt: " < ", gt: " > ",
                angle: "∠", triangle: "△", int: " the integral of ", sum: " the sum of ", Delta: "delta", lambda: "lambda", mu: "mu", sigma: "sigma" };
    out = out.replace(/\\([a-zA-Z]+)/g, (m, w) => W[w] !== undefined ? ` ${W[w]} ` : " ").replace(/[{}\\]/g, " ");
    return out;
  }
  function nodeText(node) {
    const c = node.cloneNode(true);
    const root = c;
    root.querySelectorAll && root.querySelectorAll(".katex").forEach(k => {
      const a = k.querySelector('annotation[encoding="application/x-tex"]');
      k.replaceWith(document.createTextNode(" " + (a ? texWords(a.textContent) : k.textContent) + " "));
    });
    root.querySelectorAll && root.querySelectorAll("mjx-container").forEach(m => {
      const mml = m.querySelector("mjx-assistive-mml");
      m.replaceWith(document.createTextNode(" " + (m.getAttribute("aria-label") || (mml ? mml.textContent : m.textContent)) + " "));
    });
    root.querySelectorAll && root.querySelectorAll("button, input, select, textarea, script, style, .a11y-say, .say, .feedback:empty, [data-a11y-hidden], #gloss-tip").forEach(e => e.remove());
    root.querySelectorAll && root.querySelectorAll("li, p, div, h1, h2, h3, h4, dt, dd, br, tr").forEach(e => e.append(document.createTextNode(". ")));
    return mathWords(root.textContent.replace(/(\.\s*){2,}/g, ". "));
  }
  window.A11Y = { mathWords, texWords, nodeText };

  // ---------------------------------------------------------------- speaking
  const canSpeak = "speechSynthesis" in window;
  let speakingBtn = null;
  function stopSpeaking() { if (canSpeak) speechSynthesis.cancel(); if (speakingBtn) speakingBtn.setAttribute("aria-pressed", "false"); speakingBtn = null; }
  function speak(text, btn) {
    if (!canSpeak || !text) return;
    const again = btn && speakingBtn === btn;
    stopSpeaking();
    if (again) return;                      // pressing the same button again stops it
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-GB"; u.rate = 0.9;
    const v = speechSynthesis.getVoices().find(v => v.lang === "en-GB");
    if (v) u.voice = v;
    if (btn) { speakingBtn = btn; btn.setAttribute("aria-pressed", "true"); }
    u.onend = u.onerror = () => { if (speakingBtn === btn && btn) { btn.setAttribute("aria-pressed", "false"); speakingBtn = null; } };
    speechSynthesis.speak(u);
  }
  window.A11Y.speak = speak;

  // 🔊 buttons on questions, worked examples and the "What you'll learn" blocks
  const READ_TARGETS = ".ex, .p-qt, #scQ, .wblock, .qs > li > .q, .qt, .gb-q";
  const AFTER = ".p-qt, #scQ, .q, .qt, .gb-q";
  function readButtons() {
    if (!S.read || !canSpeak) { document.querySelectorAll(".a11y-say").forEach(b => b.remove()); return; }
    document.querySelectorAll(READ_TARGETS).forEach(t => {
      const after = t.matches(AFTER);
      const has = after ? (t.nextElementSibling && t.nextElementSibling.classList.contains("a11y-say")) : t.querySelector(":scope > .a11y-say");
      if (has) return;
      if (!t.textContent.trim()) return;
      t.dataset.a11yRead = "1";
      const b = document.createElement("button");
      b.type = "button"; b.className = "a11y-say"; b.textContent = "🔊 Read";
      b.setAttribute("aria-label", "Read this aloud"); b.setAttribute("aria-pressed", "false");
      b.addEventListener("click", e => { e.preventDefault(); e.stopPropagation(); speak(nodeText(t), b); });
      if (after) t.after(b); else t.prepend(b);
    });
  }

  // Highlight any text, then press "Read this"
  let selBtn = null;
  function hideSel() { if (selBtn) selBtn.hidden = true; }
  function onSelect() {
    if (!S.read || !canSpeak) return;
    const sel = getSelection();
    if (!sel || sel.isCollapsed || sel.toString().trim().length < 2) { hideSel(); return; }
    const a = sel.anchorNode && (sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement);
    if (a && a.closest("input, textarea, #a11y-panel")) return;
    if (!selBtn) {
      selBtn = document.createElement("button"); selBtn.id = "a11y-sel"; selBtn.type = "button"; selBtn.textContent = "🔊 Read this";
      selBtn.addEventListener("mousedown", e => e.preventDefault());
      selBtn.addEventListener("click", () => {
        const s = getSelection(); if (!s || s.isCollapsed) return hideSel();
        const box = document.createElement("div"); box.append(s.getRangeAt(0).cloneContents());
        speak(nodeText(box)); hideSel();
      });
      document.body.append(selBtn);
    }
    const r = sel.getRangeAt(0).getBoundingClientRect();
    selBtn.hidden = false;
    selBtn.style.left = Math.max(8, Math.min(r.left + window.scrollX, window.scrollX + document.documentElement.clientWidth - 140)) + "px";
    selBtn.style.top = (r.bottom + window.scrollY + 8) + "px";
  }
  document.addEventListener("mouseup", () => setTimeout(onSelect, 10));
  document.addEventListener("keyup", e => { if (e.shiftKey || e.key === "Shift") setTimeout(onSelect, 10); });
  document.addEventListener("touchend", () => setTimeout(onSelect, 350));
  document.addEventListener("selectionchange", () => { const s = getSelection(); if (!s || s.isCollapsed) setTimeout(() => { const t = getSelection(); if (!t || t.isCollapsed) hideSel(); }, 200); });

  // ---------------------------------------------------------------- worked examples one step at a time
  function stepExamples() {
    document.querySelectorAll(".ex").forEach(ex => {
      const lis = [...ex.querySelectorAll(":scope > ol > li")];
      const tail = [...ex.querySelectorAll(":scope > .exa, :scope > .note")];
      if (!S.steps) {
        if (ex.dataset.a11ySteps) {
          lis.concat(tail).forEach(e => e.removeAttribute("data-a11y-hidden"));
          ex.querySelectorAll(":scope > .a11y-next").forEach(b => b.remove());
          delete ex.dataset.a11ySteps;
        }
        return;
      }
      if (ex.dataset.a11ySteps || lis.length < 2) return;
      ex.dataset.a11ySteps = "1";
      lis.slice(1).concat(tail).forEach(e => e.setAttribute("data-a11y-hidden", ""));
      const b = document.createElement("button");
      b.type = "button"; b.className = "a11y-next"; b.textContent = "Show the next step";
      b.addEventListener("click", () => {
        const next = ex.querySelector(":scope > ol > li[data-a11y-hidden]");
        if (!next) { tail.forEach(e => e.removeAttribute("data-a11y-hidden")); b.remove(); return; }
        next.removeAttribute("data-a11y-hidden"); next.setAttribute("tabindex", "-1"); next.focus({ preventScroll: true });
        if (!ex.querySelector(":scope > ol > li[data-a11y-hidden]")) { if (tail.length) b.textContent = "Show the answer"; else b.remove(); }
      });
      (ex.querySelector(":scope > ol") || ex).after(b);
    });
  }

  // ---------------------------------------------------------------- the settings panel
  let panel = null, opener = null;
  function opt(label, pressed, on, extra) {
    const b = document.createElement("button"); b.type = "button"; b.className = "a-opt";
    b.setAttribute("aria-pressed", String(pressed)); b.innerHTML = extra || ""; b.append(label);
    b.addEventListener("click", on); return b;
  }
  function check(id, label, hint, get, set) {
    const l = document.createElement("label"); l.className = "a-check";
    const i = document.createElement("input"); i.type = "checkbox"; i.id = id; i.checked = get();
    i.setAttribute("aria-label", label + (hint ? ". " + hint : ""));
    i.addEventListener("change", () => set(i.checked));
    const t = document.createElement("span"); t.textContent = label;
    if (hint) { const s = document.createElement("small"); s.textContent = hint; t.append(s); }
    l.append(i, t); return l;
  }
  function buildPanel() {
    panel = document.createElement("div"); panel.id = "a11y-panel";
    panel.setAttribute("role", "dialog"); panel.setAttribute("aria-labelledby", "a11y-h"); panel.hidden = true;
    const head = document.createElement("div"); head.className = "a-head";
    const h = document.createElement("h2"); h.id = "a11y-h"; h.textContent = "Reading settings";
    const x = document.createElement("button"); x.type = "button"; x.className = "a-x"; x.textContent = "×"; x.setAttribute("aria-label", "Close reading settings");
    x.addEventListener("click", closePanel);
    head.append(h, x); panel.append(head);
    const body = document.createElement("div"); body.className = "a-body"; panel.append(body);
    document.body.append(panel);
    panel.addEventListener("keydown", e => { if (e.key === "Escape") { e.stopPropagation(); closePanel(); } });
    document.addEventListener("mousedown", e => { if (!panel.hidden && !panel.contains(e.target) && !(opener && opener.contains(e.target))) closePanel(); });
    syncPanel();
  }
  function syncPanel() {
    if (!panel) return;
    const body = panel.querySelector(".a-body"); body.textContent = "";
    const f1 = document.createElement("fieldset"); f1.innerHTML = "<legend>Text size</legend>";
    const r1 = document.createElement("div"); r1.className = "a-row";
    SIZE_NAMES.forEach((n, i) => r1.append(opt(n, S.size === i, () => { S.size = i; save(); focusPressed(f1); })));
    f1.append(r1); body.append(f1);
    const f2 = document.createElement("fieldset"); f2.innerHTML = "<legend>Background colour</legend>";
    const r2 = document.createElement("div"); r2.className = "a-row";
    Object.entries(TINTS).forEach(([k, [n, c]]) => r2.append(opt(n, S.tint === k, () => { S.tint = k; save(); focusPressed(f2); },
      `<span class="a-sw" style="background:${c}" aria-hidden="true"></span>`)));
    f2.append(r2); body.append(f2);
    body.append(
      check("a-space", "More space between lines and words", "", () => S.space, v => { S.space = v; save(); refocus("a-space"); }),
      check("a-font", "Easier-to-read font", "Atkinson Hyperlegible, made for people with low vision", () => S.font, v => { S.font = v; save(); refocus("a-font"); }),
      check("a-read", "Read aloud", canSpeak ? "🔊 buttons on questions and worked examples. Highlight any words to hear them too." : "This browser can't read aloud.", () => S.read, v => { S.read = v; save(); refocus("a-read"); }),
      check("a-steps", "Worked examples one step at a time", "Press “Show the next step” when you're ready", () => S.steps, v => { S.steps = v; save(); refocus("a-steps"); }),
      check("a-calm", "Calmer screen", "Stops things moving and flashing", () => S.calm, v => { S.calm = v; save(); refocus("a-calm"); }),
      check("a-tips", "Word tips", "Dotted lines under maths words: hover or tap to see what they mean", () => !H.classList.contains("wordtips-off"),
        v => { H.classList.toggle("wordtips-off", !v); store.set("wordtips", v ? "on" : "off"); const t = document.getElementById("gloss-tip"); if (t && !v) t.hidden = true; })
    );
    if (!canSpeak) body.querySelector("#a-read").disabled = true;
    const reset = document.createElement("button"); reset.type = "button"; reset.className = "a-reset"; reset.textContent = "Put everything back to normal";
    reset.addEventListener("click", () => { S = Object.assign({}, DEF); H.classList.remove("wordtips-off"); store.set("wordtips", "on"); save(); refocus(); });
    body.append(reset);
  }
  const refocus = id => { const e = id ? document.getElementById(id) : panel.querySelector(".a-x"); if (e) e.focus(); };
  const focusPressed = f => { const which = f.querySelector("legend").textContent; const fs = [...panel.querySelectorAll("fieldset")].find(x => x.querySelector("legend").textContent === which); const b = fs && fs.querySelector('[aria-pressed="true"]'); if (b) b.focus(); };
  function openPanel(btn) {
    if (!panel) buildPanel();
    opener = btn; panel.hidden = false; if (btn) btn.setAttribute("aria-expanded", "true");
    panel.querySelector(".a-x").focus();
  }
  function closePanel() {
    if (!panel || panel.hidden) return;
    panel.hidden = true;
    if (opener) { opener.setAttribute("aria-expanded", "false"); opener.focus(); }
  }

  // header button on site pages, or a small floating button on hub pages
  let openers = [...document.querySelectorAll("[data-access-open]")];
  if (!openers.length) {
    const f = document.createElement("button"); f.id = "a11y-fab"; f.type = "button";
    f.textContent = "Aa Reading"; f.setAttribute("aria-label", "Reading settings: text size, colours, read aloud");
    document.body.append(f); openers = [f];
    document.body.style.paddingBottom = "max(" + (getComputedStyle(document.body).paddingBottom || "0px") + ", 3.5rem)";
  }
  openers.forEach(b => {
    b.setAttribute("aria-haspopup", "dialog"); b.setAttribute("aria-expanded", "false");
    b.addEventListener("click", () => panel && !panel.hidden ? closePanel() : openPanel(b));
  });

  // keep buttons and steps on content that pages draw later (tabs, new questions)
  apply();
  let t = 0;
  new MutationObserver(() => { clearTimeout(t); t = setTimeout(() => { readButtons(); stepExamples(); }, 200); })
    .observe(document.body, { childList: true, subtree: true });
})();
