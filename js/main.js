"use strict";
(function () {
  if (typeof RULES_DATA === "undefined" || typeof QUESTIONS_DATA === "undefined" ||
      typeof CHARACTER_MESSAGES === "undefined" || typeof BAD_WORDS === "undefined") {
    document.getElementById("screen-onboarding").classList.add("hidden");
    document.getElementById("screen-fatal").classList.remove("hidden");
    const bt = document.getElementById("boot"); if (bt && bt.parentNode) bt.parentNode.removeChild(bt);
    return;
  }

  /* ---------- Утилиты ---------- */
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const rnd = a => a[Math.floor(Math.random() * a.length)];
  const shuffle = a => { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
  const CONTR = { "don't": "do not", "doesn't": "does not", "isn't": "is not", "aren't": "are not" };
  const norm = s => String(s).toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, " ").trim()
    .replace(/\b(don't|doesn't|isn't|aren't)\b/g, m => CONTR[m]).replace(/[.!?]+$/, "").trim();
  const h = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
  const toTop = () => { try { window.scrollTo({ top: 0, behavior: "smooth" }); } catch (e) { window.scrollTo(0, 0); } };
  function hl(raw) {
    let t = esc(raw);
    t = t.replace(/-(ies|es|s)\b/g, '<b style="color:#B3262A">-$1</b>');
    t = t.replace(/\b(don&#39;t|doesn&#39;t|isn&#39;t|aren&#39;t|Does|Do|does|do|am|is|are|not)\b/g, '<b style="color:#1A6FB5">$1</b>');
    t = t.replace(/→/g, '<b style="color:#8A5A36">→</b>');
    return t;
  }

  const QBY = Object.fromEntries(QUESTIONS_DATA.map(q => [q.id, q]));
  const RBY = Object.fromEntries(RULES_DATA.map(r => [r.id, r]));
  const TYPE_RANK = { fill: 0, choice: 1, order: 2, translate: 3, "find-error": 4 };
  const DIFF_RANK = { easy: 0, medium: 1, hard: 2, challenge: 3 };
  const TYPE_LABEL = { fill: "✏️ Вставь форму", choice: "🔘 Выбери вариант", order: "🧱 Собери предложение", translate: "🌍 Переведи", "find-error": "🔍 Найди и исправь ошибку" };
  const MAX_HP = 7, XP_PER = 10, XP_LEVEL = 100, FIX_PER_HEART = 3;

  /* ---------- Структура модулей ---------- */
  const R = {
    when: "present-simple-when", markers: "present-simple-markers",
    aff: "present-simple-affirmative", neg: "present-simple-negative", quest: "present-simple-questions",
    end: "present-simple-endings", be: "present-simple-to-be"
  };
  const STAGES = {
    full: [
      { icon: "🟩", title: "Когда используем Present Simple и слова-маркеры", rules: [R.when, R.markers], count: 10 },
      { icon: "🟦", title: "Утверждение, отрицание, вопрос и краткий ответ", rules: [R.aff, R.neg, R.quest], count: 10 },
      { icon: "🟨", title: "Окончания -s/-es/-ies и глагол to be", rules: [R.end, R.be], count: 10 }
    ],
    "when-we-use": [{ icon: "🟩", title: "Когда используем Present Simple и слова-маркеры", rules: [R.when, R.markers], count: 15 }],
    "sentence-forms": [{ icon: "🟦", title: "Утверждение, отрицание, вопрос и краткий ответ", rules: [R.aff, R.neg, R.quest], count: 15 }],
    endings: [{ icon: "🟨", title: "Окончания -s/-es/-ies и глагол to be", rules: [R.end, R.be], count: 15 }]
  };
  const MODULES = [
    { id: "full", icon: "🟫", title: "Полное изучение", desc: "3 темы · 30 заданий + алмазы · ~40 мин" },
    { id: "when-we-use", icon: "🟩", title: "Когда используем + маркеры", desc: "Теория и 15 заданий · ~7 мин" },
    { id: "sentence-forms", icon: "🟦", title: "Утверждение, отрицание, вопрос", desc: "Теория и 15 заданий · ~7 мин" },
    { id: "endings", icon: "🟨", title: "-s/-es/-ies и глагол to be", desc: "Теория и 15 заданий · ~7 мин" },
    { id: "test", icon: "💎", title: "Тест", desc: "10 вопросов · счёт и уровень освоения" }
  ];
  const MOD_BY = Object.fromEntries(MODULES.map(m => [m.id, m]));
  const AVATARS = [{ id: "steve", name: "Стив" }, { id: "alex", name: "Алекс" }, { id: "creeper", name: "Крипер" }, { id: "enderman", name: "Эндермен" }];

  /* ---------- Пиксель-графика ---------- */
  function rects(map, pal, s) {
    let out = "";
    map.forEach((row, r) => { for (let c = 0; c < row.length; c++) { const ch = row[c]; if (ch !== "." && pal[ch]) out += `<rect x="${c * s}" y="${r * s}" width="${s}" height="${s}" fill="${pal[ch]}"/>`; } });
    return out;
  }
  const HEART = [".oo.oo.", "owrrrro", "orrrrro", ".orrro.", "..oro..", "...o..."];
  function heartSVG(full) {
    const pal = full ? { o: "#1b1b1b", r: "#e5484d", w: "#ffe3e3" } : { o: "#141414", r: "#3a3a3a", w: "#4a4a4a" };
    return `<svg viewBox="0 0 28 24" aria-hidden="true">${rects(HEART, pal, 4)}</svg>`;
  }
  const AV = {
    steve: { w: 12, h: 16, pal: { h: "#4a2f1b", s: "#c98e63", e: "#ffffff", p: "#3b5dc9", t: "#2fa89a", a: "#c98e63", l: "#3b4da0", b: "#6e6e6e", m: "#7a4a2b" },
      map: ["..hhhhhhhh..","..hhhhhhhh..","..hssssssh..","..ssssssss..","..sepsseps..","..ssssssss..","..ssssssss..","..ssssssss..",".atttttttt..",".atttttttt..",".atttttttt..","..llllllll..","..llllllll..","..lll..lll..","..bbb..bbb..","..bbb..bbb.."],
      arm: [[10,8],[10,9],[10,10]], armCh: "a", idle: [[5,6],[6,6]], happy: [[4,5],[7,5],[5,6],[6,6]], sad: [[4,7],[7,7],[5,6],[6,6]], moodCh: "m" },
    alex: { w: 12, h: 16, pal: { h: "#c46a2b", s: "#e0b088", e: "#ffffff", p: "#3e8f37", t: "#3e8f37", a: "#e0b088", l: "#6b4a2b", b: "#6e6e6e", m: "#a06a4a" },
      map: ["..hhhhhhhh..","..hhhhhhhh..","..hssssssh..","..hssssssh..","..hepsseph..","..hssssssh..","..hssssssh..","..hssssssh..",".atttttttt..",".atttttttt..",".atttttttt..","..llllllll..","..llllllll..","..lll..lll..","..bbb..bbb..","..bbb..bbb.."],
      arm: [[10,8],[10,9],[10,10]], armCh: "a", idle: [[5,6],[6,6]], happy: [[4,5],[7,5],[5,6],[6,6]], sad: [[4,7],[7,7],[5,6],[6,6]], moodCh: "m" },
    creeper: { w: 12, h: 16, pal: { g: "#58b64a", d: "#3e8f37", k: "#101c10", r: "#e8a0b0" },
      map: ["..gggggggg..","..gdggggdg..","..gggggggg..","..gkkggkkg..","..gkkggkkg..","..gggkkggg..","..ggkkkkgg..","..ggkggkgg..","..gggggggg..","..gdggggdg..","..gggggggg..","..gggggggg..","..gdggggdg..","..gggggggg..","..ggg..ggg..","..ddd..ddd.."],
      arm: [], idle: [], happy: [[2,5],[9,5]], happyCh: "r", sad: [[3,5],[8,5]], sadCh: "k", moodCh: "k" },
    enderman: { w: 12, h: 18, pal: { k: "#17121f", u: "#d24bff", v: "#f0c0ff" },
      map: ["...kkkkkk...","...kkkkkk...","...kkkkkk...","...uukkuu...","...kkkkkk...","...kkkkkk...","...kkkkkk...","....kkkk....","..k.kkkk....","..k.kkkk....","..k.kkkk....","..k.kkkk....","....kkkk....","....k..k....","....k..k....","....k..k....","....k..k....","....k..k...."],
      arm: [[9,8],[9,9],[9,10],[9,11]], armCh: "k", idle: [], happy: [[3,3],[8,3]], happyCh: "v", sad: [[3,3],[8,3]], sadCh: "k", moodCh: "u" }
  };
  function avatarSVG(id) {
    const a = AV[id] || AV.steve, s = 6;
    const px = cells => cells.map(([c, r]) => `<rect x="${c * s}" y="${r * s}" width="${s}" height="${s}" fill="${a.pal[a.moodCh]}"/>`).join("");
    const pxCh = (cells, ch) => cells.map(([c, r]) => `<rect x="${c * s}" y="${r * s}" width="${s}" height="${s}" fill="${a.pal[ch]}"/>`).join("");
    let g = rects(a.map, a.pal, s);
    if (a.arm.length) g += `<g class="arm">${pxCh(a.arm, a.armCh)}</g>`;
    g += `<g class="m m-idle">${px(a.idle)}</g>`;
    g += `<g class="m m-happy">${a.happyCh ? pxCh(a.happy, a.happyCh) : px(a.happy)}</g>`;
    g += `<g class="m m-sad">${a.sadCh ? pxCh(a.sad, a.sadCh) : px(a.sad)}</g>`;
    return `<svg viewBox="0 0 ${a.w * s} ${a.h * s}" aria-hidden="true">${g}</svg>`;
  }

  /* ---------- Состояние ---------- */
  const LS_KEY = "present-simple-trainer-v1";
  let storageOK = true;
  const fresh = () => ({ profile: null, hp: MAX_HP, xp: 0, diamonds: 0, progress: {}, errorBank: [], history: [], session: null });
  let S = fresh();
  try { const raw = localStorage.getItem(LS_KEY); if (raw) { const p = JSON.parse(raw); if (p && typeof p === "object") S = Object.assign(fresh(), p); } } catch (e) { S = fresh(); }
  function save() {
    try { localStorage.setItem(LS_KEY, JSON.stringify(S)); }
    catch (e) { if (storageOK) { storageOK = false; const w = $("storage-warn"); if (w) w.classList.remove("hidden"); } }
  }
  const sess = () => S.session;
  const unresolved = () => S.errorBank.filter(e => !e.resolved);

  /* ---------- Экраны / панель / помощник ---------- */
  const SCREENS = ["onboarding", "hub", "module", "test", "result", "bank", "errors", "profile", "fatal"];
  function showScreen(name) {
    SCREENS.forEach(s => { const el = $("screen-" + s); if (el) el.classList.toggle("hidden", s !== name); });
    const tb = $("topbar"); if (tb) tb.classList.toggle("hidden", name === "onboarding" || name === "fatal");
    if (name !== "errors") { const m = $("fix-meter"); if (m) m.remove(); }
    window.scrollTo(0, 0); updateTopbar();
  }
  function updateTopbar() {
    if (!S.profile) return;
    $("tb-name").textContent = S.profile.name + (S.profile.sign ? " · " + S.profile.sign : "");
    $("tb-avatar").innerHTML = avatarSVG(S.profile.avatarId);
    $("tb-diamonds").textContent = S.diamonds;
    $("tb-hearts").innerHTML = Array.from({ length: MAX_HP }, (_, i) => heartSVG(i < S.hp)).join("");
    $("tb-level").textContent = "Ур. " + (Math.floor(S.xp / XP_LEVEL) + 1);
    $("tb-xpfill").style.width = (S.xp % XP_LEVEL) + "%";
  }
  let bubbleTimer = null, moodTimer = null;
  function bubble(text, ms = 4800) {
    const b = $("helper-bubble"); if (!b) return;
    b.textContent = text; b.classList.remove("hidden");
    clearTimeout(bubbleTimer); bubbleTimer = setTimeout(() => b.classList.add("hidden"), ms);
  }
  function setMood(m) {
    const el = $("helper"), sp = $("helper-sprite"); if (!el || !sp) return;
    ["m-idle", "m-happy", "m-sad"].forEach(c => { el.classList.remove(c); sp.classList.remove(c); });
    el.classList.add("m-" + m); sp.classList.add("m-" + m);
    clearTimeout(moodTimer); if (m !== "idle") moodTimer = setTimeout(() => setMood("idle"), 2300);
  }
  function renderHelper() { $("helper-sprite").innerHTML = avatarSVG(S.profile ? S.profile.avatarId : "steve"); }
  $("helper").addEventListener("click", () => {
    const el = $("helper"); el.classList.add("waving"); setTimeout(() => el.classList.remove("waving"), 1300);
    const scr = SCREENS.find(s => { const n = $("screen-" + s); return n && !n.classList.contains("hidden"); });
    if (scr === "module" && sess()) {
      const st = sess().steps[sess().si], q = st && st.q ? QBY[st.q] : null;
      bubble(q && RBY[q.ruleId] ? RBY[q.ruleId].helperLine : rnd(CHARACTER_MESSAGES.welcome));
    } else bubble(rnd(CHARACTER_MESSAGES.welcome));
  });

  /* ---------- Модалка ---------- */
  let modalPrimary = null, afterClose = [];
  function showModal(cfg) {
    const box = $("modal-box");
    box.className = "card modal-box " + (cfg.tone || "");
    box.innerHTML = (cfg.titleHtml || `<h3 class="modal-title font-pixel">${esc(cfg.title || "")}</h3>`) + (cfg.html || "");
    const row = h("div", "btn-row");
    (cfg.buttons || [{ label: "Далее ▶", cls: "btn-grass" }]).forEach((b, i) => {
      const btn = h("button", "btn " + (b.cls || ""), esc(b.label));
      btn.addEventListener("click", () => { closeModal(); if (b.onClick) b.onClick(); });
      if (i === 0) modalPrimary = btn;
      row.appendChild(btn);
    });
    box.appendChild(row); $("modal").classList.remove("hidden");
    if (modalPrimary) { try { modalPrimary.focus({ preventScroll: true }); } catch (e) { modalPrimary.focus(); } }
  }
  function closeModal() {
    $("modal").classList.add("hidden"); modalPrimary = null;
    const q = afterClose; afterClose = []; q.forEach(fn => fn());
  }
  document.addEventListener("keydown", e => {
    if (e.key === "Enter" && !$("modal").classList.contains("hidden") && modalPrimary) { e.preventDefault(); modalPrimary.click(); }
  });

  /* ---------- Онбординг ---------- */
  const NAME_RE = /^[A-Za-zА-Яа-яЁё0-9 _\-']+$/;
  const BAD_MSG = "Эндермены не понимают это слово, придумай другой ник! 😉";
  function validateField(str, isName) {
    const v = str.trim();
    if (!v) return isName ? { ok: false, msg: "Введи своё имя!" } : { ok: true };
    if (!NAME_RE.test(v)) return { ok: false, msg: BAD_MSG };
    const low = v.toLowerCase();
    for (const root of BAD_WORDS.en.concat(BAD_WORDS.ru)) if (low.includes(root)) return { ok: false, msg: BAD_MSG };
    return { ok: true };
  }
  let pickedAvatar = "steve";
  function renderOnboarding() {
    const wrap = $("ob-avatars"); wrap.innerHTML = "";
    AVATARS.forEach(a => {
      const b = h("button", a.id === pickedAvatar ? "sel" : "", `<span class="avatar m-idle">${avatarSVG(a.id)}</span>${esc(a.name)}`);
      b.type = "button";
      b.addEventListener("click", () => { pickedAvatar = a.id; renderOnboarding(); });
      wrap.appendChild(b);
    });
  }
  $("ob-start").addEventListener("click", () => {
    const nameEl = $("ob-name"), signEl = $("ob-sign"), err = $("ob-error");
    const vn = validateField(nameEl.value, true), vs = validateField(signEl.value, false);
    const bad = !vn.ok ? vn : (!vs.ok ? vs : null);
    if (bad) {
      err.textContent = bad.msg; err.classList.remove("hidden");
      if (!vn.ok) nameEl.value = ""; if (!vs.ok) signEl.value = "";
      setMood("sad"); return;
    }
    err.classList.add("hidden");
    S.profile = { name: nameEl.value.trim(), sign: signEl.value.trim(), avatarId: pickedAvatar, createdAt: Date.now() };
    S.hp = MAX_HP; save(); renderHelper(); enterHub();
  });

  /* ---------- Хаб ---------- */
  function enterHub() { showScreen("hub"); renderHub(); bubble(rnd(CHARACTER_MESSAGES.welcome)); }
  function renderHub() {
    const cat = $("catalog"); cat.innerHTML = "";
    MODULES.forEach(m => {
      const pr = S.progress[m.id];
      const badge = m.id === "test" ? "открыт" : (pr && pr.status === "done" ? (pr.bestScore || 0) + "%" : (pr && pr.status === "in_progress" ? "…" : "new"));
      const b = h("button", "mod-btn" + (m.id === "test" ? " test-mod" : ""),
        `<span class="ico">${m.icon}</span><span><span class="t">${esc(m.title)}</span><br><span class="d">${esc(m.desc)}</span></span><span class="pct">${badge}</span>`);
      b.addEventListener("click", () => m.id === "test" ? startTest() : startModule(m.id));
      cat.appendChild(b);
    });
    const res = $("btn-resume");
    if (sess() && sess().si < sess().steps.length) {
      const s = sess(), title = s.kind === "test" ? "Тест" : s.kind === "errors" ? "Работа над ошибками" : MOD_BY[s.moduleId].title;
      res.textContent = `▶ Продолжить: ${title} (${s.answers.length}/${s.queue.length})`;
      res.classList.remove("hidden");
    } else res.classList.add("hidden");
    renderLeaderboard();
    const n = unresolved().length;
    $("bank-hint").textContent = n ? `Нерешённых ошибок: ${n}. Каждые 3 исправленные ошибки возвращают +1 ❤️.` : "Пока пусто — и это отлично!";
  }
  function renderLeaderboard() {
    const lb = $("leaderboard");
    if (!S.history.length) { lb.innerHTML = `<p class="muted">Пока пусто. Пройди тест — и попади в таблицу! 🏆</p>`; return; }
    const top = S.history.slice().sort((a, b) => (b.diamonds - a.diamonds) || (b.masteryPct - a.masteryPct) || (b.takenAt - a.takenAt)).slice(0, 5);
    lb.innerHTML = top.map(r =>
      `<div class="lb-row"><span class="avatar m-idle">${avatarSVG(r.avatarId)}</span><span class="n">${esc(r.name)}${r.sign ? " · " + esc(r.sign) : ""}${r.diamonds > 0 ? " ⛏️" : ""}</span><span class="s">${r.masteryPct}% · 💎${r.diamonds}</span></div>`).join("");
  }
  $("btn-resume").addEventListener("click", resumeSession);
  $("btn-bank").addEventListener("click", () => { showScreen("bank"); renderBank(); });
  $("tb-home").addEventListener("click", () => { showScreen("profile"); renderProfile(); });

  /* ---------- Сессии ---------- */
  function diamondPool() { return shuffle(QUESTIONS_DATA.filter(q => q.isDiamond).map(q => q.id)); }
  function ruleQuestions(ruleId) {
    return QUESTIONS_DATA.filter(q => q.ruleId === ruleId && !q.isDiamond)
      .sort((a, b) => (TYPE_RANK[a.type] - TYPE_RANK[b.type]) || (DIFF_RANK[a.difficulty] - DIFF_RANK[b.difficulty]));
  }
  function pickQuestions(ruleIds, count) {
    const buckets = ruleIds.map(rid => ruleQuestions(rid));
    const out = []; let i = 0, guard = 0;
    while (out.length < count && buckets.some(b => b.length) && guard++ < 500) {
      const b = buckets[i % buckets.length];
      if (b.length) out.push(b.shift());
      i++;
    }
    return out.sort((a, b) => (TYPE_RANK[a.type] - TYPE_RANK[b.type]) || (DIFF_RANK[a.difficulty] - DIFF_RANK[b.difficulty]));
  }
  function buildModuleSteps(moduleId) {
    const steps = [], pool = diamondPool(); let n = 0;
    (STAGES[moduleId] || []).forEach((st, si) => {
      steps.push({ stage: si, icon: st.icon, title: st.title, rules: st.rules.filter(r => RBY[r]), count: st.count, total: STAGES[moduleId].length });
      pickQuestions(st.rules, st.count).forEach(q => {
        steps.push({ q: q.id }); n++;
        if (n % 7 === 0 && pool.length) steps.push({ q: pool.pop(), d: 1 });
      });
    });
    if (n > 0 && n < 7 && pool.length) steps.push({ q: pool.pop(), d: 1 });
    return steps;
  }
  function newSession(kind, moduleId, steps) {
    return { kind, moduleId, steps, queue: steps.filter(s => s.q).map(s => s.q), si: 0, correct: 0, xp: 0, dia: 0, streak: 0, fixed: 0, heartsGained: 0, errIds: [], answers: [], startedAt: Date.now() };
  }
  function startModule(id) {
    const steps = buildModuleSteps(id);
    if (!steps.some(s => s.q)) { bubble("Для этого модуля пока нет заданий. Загляни в другие блоки!"); return; }
    S.session = newSession(id === "full" ? "full" : "module", id, steps);
    S.progress[id] = Object.assign({}, S.progress[id], { status: "in_progress" });
    save(); showScreen("module"); renderModule(true);
  }
  function startTest() {
    const ids = shuffle(QUESTIONS_DATA.filter(q => !q.isDiamond).map(q => q.id)).slice(0, 10);
    const pool = diamondPool(), steps = [];
    ids.forEach((id, i) => { steps.push({ q: id }); if ((i + 1) % 7 === 0 && pool.length) steps.push({ q: pool.pop(), d: 1 }); });
    S.session = newSession("test", "test", steps); save(); showScreen("test"); renderTest();
  }
  function startFix(ids) {
    const list = (ids && ids.length ? ids : unresolved().map(e => e.questionId)).filter(id => QBY[id]);
    if (!list.length) { bubble("Ошибок нет — ты крафт из алмазов! 💎"); return; }
    S.session = newSession("errors", "errors", shuffle(list).map(id => ({ q: id })));
    save(); showScreen("errors"); renderFix();
  }
  function resumeSession() {
    const s = sess(); if (!s) return enterHub();
    if (s.kind === "test") { showScreen("test"); renderTest(); }
    else if (s.kind === "errors") { showScreen("errors"); renderFix(); }
    else { showScreen("module"); renderModule(false); }
  }

  /* ---------- Теория ---------- */
  function stageCard(st) {
    const c = h("div", "card stage-head",
      `<div class="k">${st.total > 1 ? `БЛОК ${st.stage + 1} ИЗ ${st.total}` : "ТЕОРИЯ И ПРАКТИКА"}</div>
       <h2 class="font-pixel">${st.icon} ${esc(st.title)}</h2>
       <p class="muted">Сначала читаем правила ниже, затем ${st.count} заданий по этой теме.</p>`);
    c.style.scrollMarginTop = "88px";
    return c;
  }
  function ruleCard(r, withButton) {
    let html = `<h3 class="font-pixel">${esc(r.title)}</h3><p class="rule-sub">${esc(r.subtitle)}</p>`;
    r.explanation.forEach(p => html += `<p>${hl(p)}</p>`);
    if (r.uses) r.uses.forEach(u => html += `<div class="ex"><b>${esc(u.name)}</b> — ${esc(u.description)}<div class="en">${hl(u.example)}</div><div class="ru">${esc(u.translation)}</div></div>`);
    if (r.formula) html += `<div class="formula">${r.formula.map(f => `<div class="frow"><span class="fl">${esc(f.label)}</span><span>${hl(f.pattern)}<br><b>${hl(f.example)}</b> <span class="muted">${esc(f.translation)}</span></span></div>`).join("")}</div>`;
    if (r.patterns) r.patterns.forEach(p => html += `<div class="ex"><b>${esc(p.rule)}</b><div class="en">${p.examples.map(hl).join(" · ")}</div></div>`);
    if (r.markers) {
      if (typeof r.markers[0] === "string") html += `<div class="chips">${r.markers.map(m => `<span class="chip">${esc(m)}</span>`).join("")}</div>`;
      else r.markers.forEach(m => html += `<div class="ex"><b>${esc(m.word)}</b> — ${esc(m.translation)}<div class="en">${hl(m.example)}</div><div class="ru">${esc(m.exampleTranslation)}</div></div>`);
    }
    if (r.markerExamples) r.markerExamples.forEach(m => html += `<div class="ex"><b>${esc(m.word)}</b> — ${esc(m.translation)}<div class="en">${hl(m.example)}</div><div class="ru">${esc(m.exampleTranslation)}</div></div>`);
    (r.highlight || []).forEach(x => html += `<div class="hl">⭐ ${hl(x)}</div>`);
    if (r.yStory) {
      html += `<div class="ex"><b>📖 ${esc(r.yStory.title)}</b>`;
      r.yStory.story.forEach(p => html += `<p>${hl(p)}</p>`);
      html += `<div class="hl">${hl(r.yStory.memoryRule)}</div><p class="muted">${esc(r.yStory.accuracyNote)}</p></div>`;
    }
    (r.commonMistakes || []).forEach(m => html += `<div class="mist">❌ <span class="w">${esc(m.wrong)}</span> → ✅ <span class="r">${hl(m.right)}</span><br><span class="muted">${esc(m.why)}</span></div>`);
    html += `<div class="helper-line">${esc(r.helperLine)}</div>`;
    const card = h("div", "card rule-card", html);
    if (withButton) {
      const go = h("button", "btn btn-grass", "Понятно, к практике ▼");
      go.type = "button"; go.style.marginTop = "12px";
      go.addEventListener("click", () => {
        const all = $("longread").querySelectorAll(".q-card");
        const target = all[all.length - 1];
        if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
      });
      card.appendChild(go);
    }
    return card;
  }
  function renderTheory(container, st) {
    container.appendChild(stageCard(st));
    st.rules.forEach((rid, i) => container.appendChild(ruleCard(RBY[rid], i === st.rules.length - 1)));
  }

  /* ---------- Вопросы ---------- */
  function buildQuestionCard(q, onCheck) {
    const card = h("div", "card q-card" + (q.isDiamond ? " diamond" : ""));
    let html = `<span class="q-type">${TYPE_LABEL[q.type]}</span>`;
    if (q.isDiamond) html += `<div class="d-banner">💎 АЛМАЗНАЯ ЖИЛА! Награда ×3: +30 XP и +3 алмаза</div>`;
    html += `<p class="q-prompt">${esc(q.prompt)}</p>`;
    card.innerHTML = html;
    let get;

    if (q.type === "fill" || (q.type === "translate" && !q.tiles)) {
      const inp = h("input", "q-input"); inp.placeholder = "Впиши ответ по-английски…"; inp.autocomplete = "off";
      inp.setAttribute("lang", "en"); inp.setAttribute("spellcheck", "false");
      card.appendChild(inp);
      inp.addEventListener("keydown", e => { if (e.key === "Enter") checkBtn.click(); });
      get = () => inp.value.trim() ? { value: inp.value.trim(), display: inp.value.trim() } : null;

    } else if (q.type === "choice") {
      const wrap = h("div", "opts"); let sel = null;
      shuffle(q.options).forEach(o => {
        const b = h("button", "btn opt", esc(o)); b.type = "button";
        b.addEventListener("click", () => { sel = o; wrap.querySelectorAll(".opt").forEach(x => x.classList.remove("sel")); b.classList.add("sel"); });
        wrap.appendChild(b);
      });
      card.appendChild(wrap);
      get = () => sel ? { value: sel, display: sel } : null;

    } else if (q.type === "order" || q.type === "translate") {
      const row = h("div", "answer-row"), bank = h("div", "bank");
      const correctJoin = q.tiles.join(" ");
      let order = shuffle(q.tiles);
      for (let i = 0; i < 6 && order.join(" ") === correctJoin; i++) order = shuffle(q.tiles);
      const used = new Set(), placed = [];
      function paint() {
        row.innerHTML = placed.length ? "" : `<span class="placeholder">Тапай по словам ниже — они встанут сюда 👇</span>`;
        placed.forEach((p, idx) => {
          const b = h("button", "tile", esc(p.t)); b.type = "button";
          b.addEventListener("click", () => { used.delete(p.i); placed.splice(idx, 1); paint(); });
          row.appendChild(b);
        });
        bank.innerHTML = "";
        order.forEach((t, i) => {
          if (used.has(i)) return;
          const b = h("button", "tile", esc(t)); b.type = "button";
          b.addEventListener("click", () => { used.add(i); placed.push({ t, i }); paint(); });
          bank.appendChild(b);
        });
      }
      paint(); card.appendChild(row); card.appendChild(bank);
      get = () => placed.length ? { value: placed.map(p => p.t).join(" "), display: placed.map(p => p.t).join(" ") } : null;

    } else if (q.type === "find-error") {
      const tokens = q.errorSentence.split(" ");
      const sent = h("div", "sentence");
      const marked = new Map();
      const fixWrap = h("div", "fix-fields");
      function paintFix() {
        fixWrap.innerHTML = "";
        if (!marked.size) { fixWrap.innerHTML = `<p class="muted">Отмеченных слов пока нет — тапни по слову с ошибкой выше.</p>`; return; }
        Array.from(marked.keys()).sort((a, b) => a - b).forEach(i => {
          const row = h("label", "fix-row", `<span class="fix-old">${esc(tokens[i])}</span><span class="fix-arrow">→</span>`);
          const inp = h("input", "q-input"); inp.placeholder = "правильное слово (пусто = убрать)";
          inp.value = marked.get(i); inp.autocomplete = "off"; inp.setAttribute("lang", "en");
          inp.addEventListener("input", () => marked.set(i, inp.value));
          inp.addEventListener("keydown", e => { if (e.key === "Enter") checkBtn.click(); });
          row.appendChild(inp); fixWrap.appendChild(row);
        });
      }
      tokens.forEach((w, i) => {
        const b = h("button", "chip-word", esc(w)); b.type = "button";
        b.addEventListener("click", () => {
          if (marked.has(i)) { marked.delete(i); b.classList.remove("marked"); }
          else { marked.set(i, ""); b.classList.add("marked"); }
          paintFix();
        });
        sent.appendChild(b);
      });
      card.appendChild(sent);
      card.appendChild(h("p", "q-hint", "1) Тапни по слову с ошибкой. 2) Впиши правильное слово. Если слово лишнее — оставь поле пустым."));
      card.appendChild(fixWrap); paintFix();
      get = () => {
        if (!marked.size) { bubble("Сначала тапни по слову с ошибкой! 🔍"); return null; }
        const words = Array.from(marked.keys()).map(i => tokens[i].toLowerCase());
        const rebuilt = tokens.map((w, i) => marked.has(i) ? marked.get(i).trim() : w).filter(x => x !== "").join(" ");
        return { value: { words, rebuilt }, display: `исправлено: ${rebuilt}` };
      };
    }

    const checkBtn = h("button", "btn btn-grass check-btn", "Проверить ✔");
    checkBtn.addEventListener("click", () => {
      if (card.dataset.done) return;
      const ans = get();
      if (!ans) {
        if (q.type !== "find-error") bubble(q.type === "choice" ? "Выбери вариант!" : (q.type === "order" || q.type === "translate") ? "Собери предложение из слов!" : "Сначала впиши ответ!");
        return;
      }
      const ok = checkAnswer(q, ans.value);
      card.dataset.done = "1"; card.classList.add("locked", ok ? "ok" : "bad");
      onCheck(q, ok, ans.display, card);
    });
    card.appendChild(checkBtn);
    return card;
  }
  function checkAnswer(q, val) {
    if (q.type === "choice") return val === q.correctAnswer;
    if (q.type === "fill" || (q.type === "translate" && !q.tiles)) {
      const n = norm(val);
      if (n === norm(q.correctAnswer)) return true;
      return (q.altAnswers || []).some(a => norm(a) === n);
    }
    if (q.type === "order" || q.type === "translate") return norm(val) === norm(q.correctAnswer);
    if (q.type === "find-error") {
      const want = (q.errorWords || []).map(w => w.toLowerCase()).sort().join("|");
      const got = val.words.slice().sort().join("|");
      return want === got && norm(val.rebuilt) === norm(q.correctAnswer);
    }
    return false;
  }

  /* ---------- Ответы ---------- */
  function upsertBank(q, ua) {
    const it = S.errorBank.find(e => e.questionId === q.id);
    if (it) { it.userAnswer = ua; it.addedAt = Date.now(); it.resolved = false; it.attempts = (it.attempts || 1) + 1; }
    else S.errorBank.push({ questionId: q.id, module: q.module, questionText: q.prompt, userAnswer: ua, correctAnswer: q.correctAnswer, explanation: q.explanation, addedAt: Date.now(), resolved: false, attempts: 1 });
    if (S.errorBank.length > 200) S.errorBank = S.errorBank.slice(-200);
  }
  function onCheck(q, ok, ua) {
    const s = sess(); if (!s) return;
    s.answers.push({ id: q.id, ok, ua });
    let rewardHtml = "", phrase;
    if (ok) {
      s.correct++; s.streak++;
      const gain = q.isDiamond ? XP_PER * (q.rewardMultiplier || 3) : XP_PER;
      S.xp += gain; s.xp += gain;
      rewardHtml = `<p class="modal-reward">+${gain} XP${q.isDiamond ? " · 💎 +3 алмаза!" : ""}</p>`;
      if (q.isDiamond) { S.diamonds += 3; s.dia += 3; }
      phrase = rnd(CHARACTER_MESSAGES.correct);
      if (s.kind === "errors") {
        const it = S.errorBank.find(e => e.questionId === q.id);
        if (it) it.resolved = true;
        s.fixed++;
        if (s.fixed % FIX_PER_HEART === 0) {
          if (S.hp < MAX_HP) {
            S.hp++; s.heartsGained++;
            rewardHtml += `<p class="modal-reward txt-red">+1 ❤️ за ${FIX_PER_HEART} исправленные ошибки!</p>`;
            afterClose.push(() => bubble(rnd(CHARACTER_MESSAGES.hpRestored)));
          } else rewardHtml += `<p class="modal-reward">Сердечки уже полные — закрепляем ошибки 💎</p>`;
        }
      }
      if (s.streak > 0 && s.streak % 3 === 0) afterClose.push(() => bubble(rnd(CHARACTER_MESSAGES.streak)));
      setMood("happy");
    } else {
      s.streak = 0; upsertBank(q, ua);
      if (!s.errIds.includes(q.id)) s.errIds.push(q.id);
      phrase = s.kind === "errors" ? rnd(CHARACTER_MESSAGES.repeatMistake) : rnd(CHARACTER_MESSAGES.incorrect);
      if (s.kind !== "errors") {
        S.hp = Math.max(0, S.hp - 1);
        $("tb-hearts").classList.add("shake"); setTimeout(() => $("tb-hearts").classList.remove("shake"), 500);
        rewardHtml = `<p class="modal-reward txt-red">−1 ❤️</p>`;
        if (S.hp === 0) afterClose.push(showRestModal);
        else if (S.hp <= 2) afterClose.push(() => bubble(rnd(CHARACTER_MESSAGES.lowHp)));
      }
      setMood("sad");
    }
    save(); updateTopbar(); updateFixMeter();
    showModal({
      tone: ok ? "good" : "bad",
      title: ok ? (q.isDiamond ? "💎 Алмаз добыт!" : "Верно!") : "Почти!",
      html: `<p class="modal-phrase">${esc(phrase)}</p>` +
        (ok ? "" : `<div class="modal-answer">Правильный ответ: <span class="ca">${esc(q.correctAnswer)}</span><br><span class="muted">${esc(q.explanation)}</span></div>`) +
        rewardHtml,
      buttons: [{ label: "Далее ▶", cls: ok ? "btn-grass" : "btn-dirt", onClick: advance }]
    });
  }
  function showRestModal() {
    const btns = [];
    if (unresolved().length) btns.push({ label: "В банк ошибок 💪", cls: "btn-grass", onClick: () => { showScreen("bank"); renderBank(); } });
    btns.push({ label: "Продолжить ▶", cls: "", onClick: () => bubble("Сердечки можно вернуть в работе над ошибками!") });
    showModal({
      tone: "rest", titleHtml: `<h3 class="rest-title font-pixel">ПЕРЕДЫШКА!</h3>`,
      html: `<p>Сердечки закончились, но это не конец приключения. Пройди работу над ошибками — каждые 3 исправленные ошибки возвращают +1 ❤️. Потерять HP навсегда невозможно!</p>`,
      buttons: btns
    });
  }
  function advance() {
    const s = sess(); if (!s) return;
    s.si++;
    if (s.kind === "module" || s.kind === "full") {
      const lr = $("longread"), before = lr.children.length;
      while (s.si < s.steps.length && !s.steps[s.si].q) { renderTheory(lr, s.steps[s.si]); s.si++; }
      if (s.si >= s.steps.length) { save(); finishModule(); return; }
      appendActive(lr, s.steps[s.si].q, { scroll: false, focus: true });
      updateModuleProgress();
      const firstNew = lr.children[before];
      if (firstNew) setTimeout(() => firstNew.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
    } else if (s.kind === "test") {
      if (s.si >= s.steps.length) { save(); finishTest(); return; }
      renderTest();
    } else {
      if (s.si >= s.steps.length) { save(); finishFix(); return; }
      renderFix();
    }
    save();
  }
  function appendActive(container, qid, opts) {
    opts = opts || {};
    const q = QBY[qid]; if (!q) return;
    const card = buildQuestionCard(q, onCheck);
    container.appendChild(card);
    if (q.isDiamond) bubble(rnd(CHARACTER_MESSAGES.diamondVein));
    if (sess() && sess().kind === "errors") bubble(rnd(CHARACTER_MESSAGES.repeatMistake));
    if (opts.scroll) setTimeout(() => card.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
    const inp = card.querySelector(".q-input");
    if (inp && opts.focus && window.innerWidth > 900) {
      try { inp.focus({ preventScroll: true }); } catch (e) { /* без автофокуса */ }
    }
  }
  function appendCompact(container, qid) {
    const s = sess(), a = s.answers.find(x => x.id === qid), q = QBY[qid];
    if (!a || !q) return;
    container.appendChild(h("div", "card q-mini " + (a.ok ? "ok" : "bad"),
      `<span class="mark">${a.ok ? "✔" : "✘"}</span><span>${esc(q.prompt)}${a.ok ? "" : `<br><span class="muted">Правильно: <b>${esc(q.correctAnswer)}</b></span>`}</span>`));
  }

  /* ---------- Экраны ---------- */
  function updateModuleProgress() {
    const s = sess(); if (!s) return;
    $("module-progress").textContent = `Вопрос ${Math.min(s.answers.length + 1, s.queue.length)} из ${s.queue.length}`;
  }
  function renderModule(atTop) {
    const s = sess(); if (!s) return enterHub();
    $("module-title").textContent = MOD_BY[s.moduleId].icon + " " + MOD_BY[s.moduleId].title;
    const lr = $("longread"); lr.innerHTML = "";
    for (let i = 0; i < s.si; i++) {
      const st = s.steps[i];
      if (st.q) appendCompact(lr, st.q); else renderTheory(lr, st);
    }
    while (s.si < s.steps.length && !s.steps[s.si].q) { renderTheory(lr, s.steps[s.si]); s.si++; }
    if (s.si < s.steps.length && s.steps[s.si].q) {
      appendActive(lr, s.steps[s.si].q, { scroll: false, focus: !atTop });
      updateModuleProgress(); save();
      if (atTop) { window.scrollTo(0, 0); setTimeout(() => window.scrollTo(0, 0), 0); }
      else {
        const cards = lr.querySelectorAll(".q-card"), last = cards[cards.length - 1];
        if (last) setTimeout(() => last.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
      }
    } else finishModule();
  }
  function renderTest() {
    const s = sess(); if (!s) return enterHub();
    if (s.si >= s.steps.length) { finishTest(); return; }
    $("test-count").textContent = `Вопрос ${Math.min(s.answers.length + 1, s.queue.length)} из ${s.queue.length}`;
    $("test-barfill").style.width = Math.round(s.answers.length / s.queue.length * 100) + "%";
    const c = $("test-card"); c.innerHTML = "";
    appendActive(c, s.steps[s.si].q, { scroll: false, focus: true });
    toTop();
  }
  function updateFixMeter() {
    const s = sess(); if (!s || s.kind !== "errors") return;
    let m = $("fix-meter");
    if (!m) { m = h("div", "card fix-meter"); m.id = "fix-meter"; const c = $("fix-card"); c.parentNode.insertBefore(m, c); }
    const rest = s.fixed % FIX_PER_HEART, need = FIX_PER_HEART - rest;
    const pips = Array.from({ length: FIX_PER_HEART }, (_, i) => `<span class="pip${i < rest ? " on" : ""}"></span>`).join("");
    const txt = S.hp >= MAX_HP
      ? `Сердечки уже полные (${S.hp}/${MAX_HP}) — просто закрепляем ошибки. Исправлено: ${s.fixed}.`
      : `Исправлено: ${s.fixed} · До +1 ❤️ осталось: ${need} · Сердечки: ${S.hp}/${MAX_HP}`;
    m.innerHTML = `<span class="pips">${pips}</span><span class="txt">${esc(txt)}</span>`;
  }
  function renderFix() {
    const s = sess(); if (!s) return enterHub();
    if (s.si >= s.steps.length) { finishFix(); return; }
    $("fix-count").textContent = `Ошибка ${Math.min(s.answers.length + 1, s.queue.length)} из ${s.queue.length}`;
    $("fix-barfill").style.width = Math.round(s.answers.length / s.queue.length * 100) + "%";
    const c = $("fix-card"); c.innerHTML = "";
    appendActive(c, s.steps[s.si].q, { scroll: false, focus: true });
    updateFixMeter(); toTop();
  }

  /* ---------- Завершения ---------- */
  function finishModule() {
    const s = sess(); if (!s) return enterHub();
    const total = s.queue.length || 1, pct = Math.round(s.correct / total * 100);
    S.progress[s.moduleId] = { status: "done", bestScore: Math.max(pct, (S.progress[s.moduleId] || {}).bestScore || 0), masteryPct: pct, completedAt: Date.now() };
    S.session = null; save(); updateTopbar();
    const errs = s.errIds.map(id => S.errorBank.find(e => e.questionId === id)).filter(e => e && !e.resolved);
    let html = `<p class="big font-pixel">Ты освоил тему на ${pct}%!</p>
      <div class="result-grid"><span class="stat">✔ ${s.correct}/${s.queue.length}<small>правильных</small></span><span class="stat">+${s.xp}<small>XP</small></span><span class="stat">💎 ${s.dia}<small>алмазов</small></span></div>`;
    html += errs.length
      ? `<h3 class="font-pixel h-small">Твои ошибки:</h3>` + errs.map(e => `<div class="err-item"><div class="q">${esc(e.questionText)}</div>➡️ <span class="a">${esc(e.correctAnswer)}</span></div>`).join("")
      : `<p>Ошибок нет — чистая алмазная жила! 💎</p>`;
    const card = h("div", "card summary", html), row = h("div", "btn-row");
    if (errs.length) { const b = h("button", "btn btn-grass", "Проработать ошибки 💪"); b.addEventListener("click", () => startFix(errs.map(e => e.questionId))); row.appendChild(b); }
    if (s.kind === "full") { const b = h("button", "btn btn-diamond", "К финальному тесту 💎"); b.addEventListener("click", startTest); row.appendChild(b); }
    else {
      const order = ["when-we-use", "sentence-forms", "endings", "test"], next = order[order.indexOf(s.moduleId) + 1];
      if (next) { const b = h("button", "btn btn-diamond", next === "test" ? "К тесту 💎" : "Следующий модуль ▶"); b.addEventListener("click", () => next === "test" ? startTest() : startModule(next)); row.appendChild(b); }
    }
    const again = h("button", "btn", "Пройти заново 🔁"); again.addEventListener("click", () => startModule(s.moduleId)); row.appendChild(again);
    const home = h("button", "btn", "В меню"); home.addEventListener("click", enterHub); row.appendChild(home);
    card.appendChild(row); $("longread").appendChild(card);
    $("module-progress").textContent = "Готово!";
    setTimeout(() => card.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
    setMood("happy"); bubble(pct >= 70 ? "Отличная работа, мастер блоков!" : "Хороший старт! Ошибки — это просто опыт.");
  }
  function finishTest() {
    const s = sess(); if (!s) return enterHub();
    const total = s.queue.length || 1, pct = Math.round(s.correct / total * 100);
    const rec = { testId: Date.now(), name: S.profile.name, sign: S.profile.sign, avatarId: S.profile.avatarId, score: s.correct, total: s.queue.length, masteryPct: pct, diamonds: s.dia, xp: s.xp, takenAt: Date.now() };
    S.history.unshift(rec); S.history = S.history.slice(0, 10);
    S.progress.test = { status: "done", bestScore: Math.max(pct, (S.progress.test || {}).bestScore || 0), masteryPct: pct, completedAt: Date.now() };
    if (S.progress.full && S.progress.full.status === "in_progress") S.progress.full = { status: "done", bestScore: pct, masteryPct: pct, completedAt: Date.now() };
    S.session = null; save(); showScreen("result"); renderResult(rec);
  }
  function renderResult(rec) {
    const tier = rec.masteryPct >= 90 ? "💎 Алмазный уровень!" : rec.masteryPct >= 70 ? "🪙 Железный уровень!" : rec.masteryPct >= 50 ? "🪨 Каменный уровень" : "🪵 Деревянный уровень — попробуй ещё!";
    const n = unresolved().length, body = $("result-body");
    body.innerHTML = `<div class="card summary">
      <h2 class="font-pixel h-small">Результат теста ${rec.diamonds > 0 ? "⛏️" : ""}</h2>
      <p class="result-score font-pixel">${rec.score} / ${rec.total}</p>
      <p class="big font-pixel">Ты освоил тему на ${rec.masteryPct}%!</p>
      <p>${tier}</p>
      <div class="result-grid"><span class="stat">+${rec.xp}<small>XP</small></span><span class="stat">💎 ${rec.diamonds}<small>алмазов за тест</small></span><span class="stat">Ур. ${Math.floor(S.xp / XP_LEVEL) + 1}<small>твой уровень</small></span></div>
      <p class="muted">Результат добавлен в локальную таблицу лидеров.</p></div>`;
    const row = h("div", "btn-row");
    if (n) { const b = h("button", "btn btn-grass", `Работа над ошибками (${n}) 💪`); b.addEventListener("click", () => startFix()); row.appendChild(b); }
    const again = h("button", "btn btn-diamond", "Пройти ещё раз 🔁"); again.addEventListener("click", startTest); row.appendChild(again);
    const home = h("button", "btn", "В каталог"); home.addEventListener("click", enterHub); row.appendChild(home);
    body.firstChild.appendChild(row); setMood("happy");
  }
  function finishFix() {
    const s = sess(); if (!s) return enterHub();
    const left = unresolved().length;
    S.session = null; save(); updateTopbar();
    const m = $("fix-meter"); if (m) m.remove();
    const c = $("fix-card"); c.innerHTML = "";
    const card = h("div", "card summary",
      `<p class="big font-pixel">Работа над ошибками завершена!</p>
       <div class="result-grid"><span class="stat">✔ ${s.fixed}<small>исправлено</small></span><span class="stat">+${s.heartsGained} ❤️<small>сердечек</small></span><span class="stat">${left}<small>осталось в банке</small></span></div>
       <p class="muted">+1 сердечко за каждые ${FIX_PER_HEART} исправленные ошибки. Максимум — ${MAX_HP}.${s.heartsGained === 0 && s.fixed > 0 ? " Сердечки уже были полными или исправлено меньше трёх." : ""}</p>`);
    const row = h("div", "btn-row");
    if (left) { const b = h("button", "btn btn-grass", "Ещё раз 💪"); b.addEventListener("click", () => startFix()); row.appendChild(b); }
    const home = h("button", "btn", "В меню"); home.addEventListener("click", enterHub); row.appendChild(home);
    card.appendChild(row); c.appendChild(card);
    $("fix-barfill").style.width = "100%"; toTop();
    setMood("happy"); bubble(s.heartsGained ? rnd(CHARACTER_MESSAGES.hpRestored) : "Ошибки превращаются в опыт!");
  }

  /* ---------- Банк ошибок ---------- */
  const BANK_MODS = { "when-we-use": "Когда используем", "sentence-forms": "Формы предложений", "s-es-ies": "Окончания", "to-be": "To be", "diamond-vein": "Алмазные" };
  function renderBank() {
    const sel = $("bank-filter");
    if (!sel.options.length) {
      sel.innerHTML = `<option value="">Все модули</option>` + Object.entries(BANK_MODS).map(([k, v]) => `<option value="${k}">${v}</option>`).join("");
      sel.addEventListener("change", renderBank);
    }
    const f = sel.value;
    const list = S.errorBank.filter(e => !f || e.module === f).sort((a, b) => b.addedAt - a.addedAt);
    const open = list.filter(e => !e.resolved), done = list.filter(e => e.resolved);
    const wrap = $("bank-list"); wrap.innerHTML = "";
    wrap.appendChild(h("div", "card", `<p class="muted">Каждые ${FIX_PER_HEART} правильно исправленные ошибки возвращают +1 ❤️ (максимум ${MAX_HP}). Сердечки сейчас: ${S.hp}/${MAX_HP}.</p>`));
    if (!list.length) wrap.appendChild(h("div", "card", `<p>Ошибок нет — ты крафт из алмазов! 💎 Пройди модуль или тест, и сюда попадут вопросы для повторения.</p>`));
    open.forEach(e => wrap.appendChild(h("div", "card err-item",
      `<div class="q">${esc(e.questionText)} <span class="chip">${BANK_MODS[e.module] || e.module}</span></div>
       <div>Твой ответ: <span class="u">${esc(e.userAnswer)}</span></div>
       <div>➡️ Правильно: <span class="a">${esc(e.correctAnswer)}</span></div>
       <div class="why">${esc(e.explanation)}</div>`)));
    if (done.length) wrap.appendChild(h("div", "card", `<details><summary><b>✅ Отработанные (${done.length})</b></summary>${done.map(e => `<div class="err-item"><div class="q">${esc(e.questionText)}</div>➡️ <span class="a">${esc(e.correctAnswer)}</span></div>`).join("")}</details>`));
    $("btn-fix-all").classList.toggle("hidden", !open.length);
  }
  $("btn-fix-all").addEventListener("click", () => {
    const f = $("bank-filter").value;
    startFix(unresolved().filter(e => !f || e.module === f).map(e => e.questionId));
  });

  /* ---------- Профиль ---------- */
  function renderProfile() {
    const p = S.profile, lvl = Math.floor(S.xp / XP_LEVEL) + 1, body = $("profile-body");
    body.innerHTML = `<div class="card"><div class="prof-head"><span class="avatar m-idle">${avatarSVG(p.avatarId)}</span>
      <div><h3 class="font-pixel h-small">${esc(p.name)}</h3>${p.sign ? `<p class="muted">${esc(p.sign)}</p>` : ""}<p class="muted">С нами с ${new Date(p.createdAt).toLocaleDateString("ru-RU")}</p></div></div>
      <div class="result-grid"><span class="stat">${S.xp}<small>XP</small></span><span class="stat">${lvl}<small>уровень</small></span><span class="stat">${S.hp}/${MAX_HP}<small>❤️</small></span><span class="stat">${S.diamonds}<small>💎</small></span></div></div>
      <div class="card"><h3 class="font-pixel h-small">История тестов</h3><div class="hist-wrap">${S.history.length ?
        `<table class="hist"><tr><th>Дата</th><th>Счёт</th><th>%</th><th>💎</th></tr>${S.history.map(r =>
          `<tr><td>${new Date(r.takenAt).toLocaleString("ru-RU", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</td><td>${r.score}/${r.total}${r.diamonds > 0 ? " ⛏️" : ""}</td><td>${r.masteryPct}%</td><td>${r.diamonds}</td></tr>`).join("")}</table>`
        : `<p class="muted">Пока нет результатов. Пройди тест!</p>`}</div></div>`;
    const reset = h("button", "btn btn-red", "Сбросить прогресс");
    reset.addEventListener("click", () => showModal({
      tone: "bad", title: "Сбросить всё?",
      html: "<p>Профиль, прогресс, алмазы и банк ошибок будут удалены. Это действие нельзя отменить.</p>",
      buttons: [{ label: "Да, сбросить", cls: "btn-red", onClick: () => { try { localStorage.removeItem(LS_KEY); } catch (e) { } location.reload(); } }, { label: "Отмена", cls: "" }]
    }));
    body.appendChild(reset);
  }

  /* ---------- Навигация ---------- */
  $("btn-module-back").addEventListener("click", enterHub);
  $("btn-test-back").addEventListener("click", enterHub);
  $("btn-bank-back").addEventListener("click", enterHub);
  $("btn-fix-back").addEventListener("click", enterHub);
  $("btn-profile-back").addEventListener("click", enterHub);

  /* ---------- Старт ---------- */
  if (S.session && S.session.moduleId && STAGES[S.session.moduleId] && !S.session.steps.some(s => s.stage !== undefined)) S.session = null;
  renderHelper();
  if (S.profile) { enterHub(); if (sess()) bubble("С возвращением! Продолжим с места остановки?"); }
  else { showScreen("onboarding"); renderOnboarding(); }
})();
