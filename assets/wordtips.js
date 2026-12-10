/* Word tips: maths words pupils may have forgotten get a dotted underline. Hover, tap or tab to one
   to see what it means, with an example and a button that reads it aloud.
   The words and meanings come from word-bank.json (built into assets/glossary-data.js by build.py).
   Each word is marked once per section, so pages don't fill up with underlines.
   Pupils can turn the underlines off with the "Word tips" switch (saved on their device). */
(function () {
  const G = window.GLOSSARY;
  if (!G || !G.words) return;
  const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
                  set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };

  // ---------- styles (injected so hub pages copied onto the site get them too)
  const css = `
.gloss { border-bottom: 2px dotted currentColor; cursor: help; border-radius: 2px }
.gloss:hover, .gloss:focus, .gloss[aria-expanded="true"] { background: rgba(243,198,79,.35); outline: none }
html.wordtips-off .gloss { border-bottom: 0; cursor: inherit; background: none }
#gloss-tip { position: absolute; z-index: 99999; max-width: min(22rem, calc(100vw - 16px)); background: #FFFDF5; color: #17262E;
  border: 2px solid #1C6670; border-radius: 10px; padding: .6rem .8rem .65rem; box-shadow: 0 6px 20px rgba(0,0,0,.18);
  font: 400 1rem/1.45 "Atkinson Hyperlegible", "Segoe UI", Verdana, system-ui, sans-serif; text-align: left }
#gloss-tip .gt-word { font-weight: 700; font-size: 1.05rem; margin-right: .4rem }
#gloss-tip .gt-eg { margin-top: .3rem; color: #3d4f57; font-size: .95rem }
#gloss-tip .gt-eg b { color: #17262E }
#gloss-tip p { margin: .2rem 0 0 }
.gt-say { font: inherit; font-size: .85rem; border: 1.5px solid #1C6670; background: #fff; color: #1C6670; border-radius: 99px; padding: 0 .55rem; cursor: pointer; vertical-align: 1px }
.gt-say:focus-visible { outline: 3px solid #F3C64F; outline-offset: 2px }
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) #gloss-tip { background: #16252A; color: #E6EEEE; border-color: #6CC3C9 }
  :root:not([data-theme="light"]) #gloss-tip .gt-eg { color: #B9C9CC } :root:not([data-theme="light"]) #gloss-tip .gt-eg b { color: #E6EEEE }
  :root:not([data-theme="light"]) .gt-say { background: #0F1A1E; color: #6CC3C9; border-color: #6CC3C9 } }
@media print { .gloss { border: 0 } #gloss-tip { display: none } }`;
  const st = document.createElement("style"); st.textContent = css; document.head.append(st);
  if (store.get("wordtips") === "off") document.documentElement.classList.add("wordtips-off");

  // ---------- read aloud (used by tips and the word bank)
  const canSpeak = "speechSynthesis" in window;
  function say(text) {
    if (!canSpeak) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-GB"; u.rate = 0.9;
    const v = speechSynthesis.getVoices().find(v => v.lang === "en-GB");
    if (v) u.voice = v;
    speechSynthesis.speak(u);
  }
  window.wordtipsSay = say;
  const spoken = w => { const t = `${w.w}. ${w.d}${w.eg ? ". For example, " + w.eg : ""}`;
    return window.A11Y ? window.A11Y.mathWords(t) : t.replace(/×/g, " times ").replace(/÷/g, " divided by ").replace(/−/g, " minus "); };

  // ---------- word bank "Hear it" buttons on site pages
  document.querySelectorAll("[data-say]").forEach(b => {
    if (!canSpeak) { b.hidden = true; return; }
    b.addEventListener("click", () => { const w = G.words[b.dataset.say]; if (w) say(spoken(w)); });
  });

  // ---------- find the words in the page
  const forms = [];
  for (const [key, w] of Object.entries(G.words)) if (w.tip !== false) for (const f of [w.w, ...(w.also || [])]) forms.push([f.toLowerCase(), key]);
  forms.sort((a, b) => b[0].length - a[0].length);
  const lookup = new Map(forms);
  const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/ /g, "\\s+");
  const RE = new RegExp(`(?<![\\w-])(${forms.map(f => escRe(f[0])).join("|")})(?![\\w-])`, "gi");

  const SKIP = "script,style,noscript,textarea,input,select,option,button,a,code,pre,svg,math,label,h1,title," +
               ".katex,.MathJax,mjx-container,.mjx-chtml,[contenteditable],.gloss,#gloss-tip,.wordbank,.no-tips," +
               "#vocab,[class*=flash],[class*=scramble],[aria-hidden=true]";
  const SECTION = "section,article,[role=tabpanel],.wblock,.panel,.tab,main,body";
  const done = new WeakMap();   // section element -> Set of word keys already marked there

  function marked(sec) { let s = done.get(sec); if (!s) done.set(sec, s = new Set()); return s; }

  function scan(root) {
    if (!root || !root.querySelectorAll) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(n) {
        if (!n.nodeValue || n.nodeValue.trim().length < 3) return NodeFilter.FILTER_REJECT;
        const p = n.parentElement;
        if (!p || p.closest(SKIP)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    const nodes = []; let n;
    while ((n = walker.nextNode())) nodes.push(n);
    nodes.forEach(wrap);
  }

  function wrap(node) {
    const text = node.nodeValue;
    const sec = node.parentElement.closest(SECTION) || document.body;
    const seen = marked(sec);
    RE.lastIndex = 0;
    let m, last = 0, frag = null;
    while ((m = RE.exec(text))) {
      const key = lookup.get(m[1].toLowerCase().replace(/\s+/g, " "));
      if (!key || seen.has(key)) continue;
      seen.add(key);
      frag = frag || document.createDocumentFragment();
      frag.append(text.slice(last, m.index));
      const s = document.createElement("span");
      s.className = "gloss"; s.tabIndex = 0; s.dataset.word = key;
      s.setAttribute("role", "button"); s.setAttribute("aria-expanded", "false");
      s.setAttribute("aria-label", `${m[1]}: show what this word means`);
      s.textContent = m[1];
      frag.append(s);
      last = m.index + m[1].length;
    }
    if (!frag) return;
    frag.append(text.slice(last));
    node.replaceWith(frag);
  }

  // ---------- the tip box
  let tip = null, owner = null, hideT = 0;
  function show(el) {
    if (document.documentElement.classList.contains("wordtips-off")) return;
    const w = G.words[el.dataset.word]; if (!w) return;
    clearTimeout(hideT);
    if (owner && owner !== el) owner.setAttribute("aria-expanded", "false");
    if (!tip) {
      tip = document.createElement("div"); tip.id = "gloss-tip"; tip.setAttribute("role", "tooltip");
      tip.addEventListener("mouseenter", () => clearTimeout(hideT));
      tip.addEventListener("mouseleave", () => hide(300));
      document.body.append(tip);
    }
    tip.textContent = "";
    const head = document.createElement("div");
    const b = document.createElement("span"); b.className = "gt-word"; b.textContent = w.w; head.append(b);
    if (canSpeak) {
      const btn = document.createElement("button"); btn.type = "button"; btn.className = "gt-say";
      btn.textContent = "🔊 Hear it"; btn.setAttribute("aria-label", `Hear what ${w.w} means`);
      btn.addEventListener("click", e => { e.stopPropagation(); say(spoken(w)); });
      head.append(btn);
    }
    const d = document.createElement("p"); d.textContent = w.d;
    tip.append(head, d);
    if (w.gd) { const g = document.createElement("p"); g.className = "gt-eg"; g.lang = "gd"; const lb = document.createElement("b"); lb.textContent = "Gàidhlig: "; g.append(lb, w.gd); tip.append(g); }
    if (w.eg) { const e = document.createElement("p"); e.className = "gt-eg"; const lb = document.createElement("b"); lb.textContent = "Example: "; e.append(lb, w.eg); tip.append(e); }
    tip.hidden = false;
    owner = el; el.setAttribute("aria-expanded", "true"); el.setAttribute("aria-describedby", "gloss-tip");
    const r = el.getBoundingClientRect(), t = tip.getBoundingClientRect();
    let x = r.left + window.scrollX + r.width / 2 - t.width / 2;
    x = Math.max(window.scrollX + 8, Math.min(x, window.scrollX + document.documentElement.clientWidth - t.width - 8));
    let y = r.bottom + window.scrollY + 8;
    if (r.bottom + t.height + 16 > window.innerHeight && r.top > t.height + 16) y = r.top + window.scrollY - t.height - 8;
    tip.style.left = x + "px"; tip.style.top = y + "px";
  }
  function hide(delay) {
    clearTimeout(hideT);
    hideT = setTimeout(() => {
      if (tip) tip.hidden = true;
      if (owner) { owner.setAttribute("aria-expanded", "false"); owner.removeAttribute("aria-describedby"); owner = null; }
    }, delay || 0);
  }
  const isGloss = e => e.target.closest && e.target.closest(".gloss");
  document.addEventListener("mouseover", e => { const g = isGloss(e); if (g) show(g); });
  document.addEventListener("mouseout", e => { if (isGloss(e)) hide(350); });
  document.addEventListener("focusin", e => { const g = isGloss(e); if (g) show(g); });
  document.addEventListener("focusout", e => { if (isGloss(e) && !(tip && tip.contains(e.relatedTarget))) hide(200); });
  document.addEventListener("click", e => {
    const g = isGloss(e);
    if (g) { e.preventDefault(); e.stopPropagation(); owner === g && tip && !tip.hidden ? hide() : show(g); }
    else if (tip && !tip.contains(e.target)) hide();
  }, true);
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && owner) { const o = owner; hide(); o.focus(); }
    const g = isGloss(e);
    if (g && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); show(g); }
  });

  // ---------- run now, and again when a page draws new content (tabs, new questions)
  const start = () => scan(document.querySelector("main") || document.body);
  start();
  let pending = 0;
  new MutationObserver(muts => {
    if (muts.every(m => [...m.addedNodes].every(n => n.nodeType === 1 && (n.classList.contains("gloss") || n.id === "gloss-tip")) && m.addedNodes.length)) return;
    clearTimeout(pending); pending = setTimeout(start, 250);
  }).observe(document.body, { childList: true, subtree: true });

  // ---------- "Word tips on/off" switch (site pages put a button with data-wordtips-toggle)
  document.querySelectorAll("[data-wordtips-toggle]").forEach(b => {
    const set = () => { const off = document.documentElement.classList.contains("wordtips-off");
      b.setAttribute("aria-pressed", String(!off)); b.textContent = off ? "Word tips: off" : "Word tips: on"; };
    set();
    b.addEventListener("click", () => { const off = document.documentElement.classList.toggle("wordtips-off");
      store.set("wordtips", off ? "off" : "on"); if (off) hide(); set(); });
  });
})();
