const SUN = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 3v2M12 19v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M3 12h2M19 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const MOON = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 14.5A8.5 8.5 0 1 1 9.5 3 7 7 0 0 0 21 14.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';
const PENCIL = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const TRASH = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V5h6v2M8 7l1 13h6l1-13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const PLUS = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const SPEAKER = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10v4h3l5 4V6L7 10H4zM16 9a4 4 0 0 1 0 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const KEY = "gyeol-korean-study-v1";
const THEME_KEY = "gyeol-theme";
const DAY = 86400000;

const $ = (sel) => document.querySelector(sel);
const main = $("#main");
let state = load();
let tab = "words";
let preset = null;
let quiz = null;
let cards = null;

function speakKorean(text) {
  const synth = window.speechSynthesis;
  const line = String(text || "").trim();
  if (!synth || !line) return;
  synth.cancel();
  const utter = new SpeechSynthesisUtterance(line);
  utter.lang = "ko-KR";
  utter.rate = 0.9;
  const voice = synth.getVoices().find((item) => item.lang.toLowerCase().replace("_", "-").startsWith("ko"));
  if (voice) utter.voice = voice;
  synth.speak(utter);
}
function forvoUrl(korean) {
  return "https://forvo.com/search/" + encodeURIComponent(String(korean).trim()) + "/ko/";
}
function hear(korean, native) {
  const safe = esc(korean);
  const link = native ? `<a class="quiet forvo" href="${forvoUrl(korean)}" target="_blank" rel="noreferrer">Forvo</a>` : "";
  return `<button class="quiet" type="button" data-speak="${safe}" aria-label="Play pronunciation">${SPEAKER}</button>${link}`;
}
function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function uid() {
  return crypto.randomUUID();
}
function word(korean, english, notes, tags) {
  const now = Date.now();
  return {
    id: uid(), korean, english, notes, tags, status: "learning",
    createdAt: now, lastStudiedAt: null, nextReviewAt: now, intervalDays: 0, reps: 0,
  };
}
function starter() {
  const rows = [
    ["안녕하세요", "hello", "Polite. Use with strangers, staff, and anyone older.", ["Duolingo", "Polite"]],
    ["안녕", "hi", "Casual hello or bye between friends.", ["Casual"]],
    ["감사합니다", "thank you", "Formal thanks. 고마워 is the casual version.", ["Duolingo", "Polite"]],
    ["고마워", "thanks", "Casual thanks. Add 요 to soften it: 고마워요.", ["Casual"]],
    ["네", "yes", "Also a polite listening sound, like mm-hmm.", ["Duolingo", "Polite"]],
    ["아니요", "no", "Polite no. Casual is 아니.", ["Duolingo", "Polite"]],
    ["물", "water", "물 주세요 = water, please.", ["Duolingo", "Food"]],
    ["커피", "coffee", "아이스 커피 is iced coffee.", ["Duolingo", "Food", "Unit 6"]],
    ["밥", "rice / a meal", "밥 먹었어? is a casual have-you-eaten.", ["Food", "Unit 6"]],
    ["맛있어요", "it's delicious", "Polite. Casual: 맛있어.", ["Food", "Polite", "Unit 6"]],
    ["얼마예요?", "how much is it?", "Shop question. Answers often end in 원.", ["Duolingo", "Polite"]],
    ["어디예요?", "where is it?", "Polite. Casual: 어디야?", ["Duolingo", "Polite"]],
    ["이거 뭐예요?", "what is this?", "이거 = this thing. 저거 is that thing over there.", ["Duolingo", "Polite"]],
    ["좋아요", "I like it / it's good", "Polite. Casual: 좋아.", ["Duolingo", "Polite"]],
    ["주세요", "please give me", "Attach after the thing: 커피 주세요.", ["Duolingo", "Polite", "Food"]],
    ["배고파", "I'm hungry", "Casual. Polite: 배고파요.", ["Casual", "Food"]],
    ["뭐 해?", "what are you doing?", "Casual texting staple. Polite: 뭐 해요?", ["Casual"]],
    ["괜찮아", "it's okay", "Casual. Can mean I'm fine or no worries.", ["Casual"]],
    ["잠깐만", "wait a second", "Casual. 잠깐만요 is more polite.", ["Casual"]],
    ["진짜?", "really?", "Casual reaction. Stretch it: 진~짜?", ["Slang", "Casual"]],
    ["대박", "awesome / no way", "Reaction to good news or something impressive.", ["Slang"]],
    ["헐", "whoa / oh my god", "Shock or disbelief. Very casual.", ["Slang"]],
  ];
  const words = rows.map((row) => word(row[0], row[1], row[2], row[3]));
  const casual = words.filter((item) => item.tags.includes("Slang") || item.tags.includes("Casual")).slice(0, 8);
  return {
    words,
    sets: [{ id: uid(), name: "Casual reactions", wordIds: casual.map((item) => item.id), createdAt: Date.now() }],
    theme: "dark",
    studiedDate: today(),
    studiedToday: 0,
    totalReviews: 0,
  };
}
function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "null");
    const data = raw && Array.isArray(raw.words) ? raw : starter();
    if (data.studiedDate !== today()) {
      data.studiedDate = today();
      data.studiedToday = 0;
    }
    data.sets = data.sets || [];
    return data;
  } catch {
    return starter();
  }
}
function save() {
  localStorage.setItem(KEY, JSON.stringify(state));
  localStorage.setItem(THEME_KEY, state.theme);
  document.documentElement.classList.toggle("light", state.theme === "light");
  const themeBtn = $("#themeBtn");
  const dark = state.theme !== "light";
  themeBtn.innerHTML = dark ? SUN : MOON;
  themeBtn.setAttribute("aria-label", dark ? "Switch to light" : "Switch to dark");
}
function esc(value) {
  const amp = String.fromCharCode(38);
  return String(value)
    .replaceAll(amp, amp + "amp;")
    .replaceAll("<", amp + "lt;")
    .replaceAll(">", amp + "gt;")
    .replaceAll('"', amp + "quot;");
}
function tagsOf(raw) {
  const seen = new Set();
  return raw.split(",").map((part) => part.trim()).filter((part) => {
    const key = part.toLowerCase();
    if (!part || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
function allTags() {
  const seen = new Set();
  const tags = [];
  state.words.forEach((item) => item.tags.forEach((tag) => {
    const key = tag.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      tags.push(tag);
    }
  }));
  return tags.sort((a, b) => a.localeCompare(b));
}
function shuffle(list) {
  const next = [...list];
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}
function norm(value) {
  return value.trim().toLowerCase().replace(/[?.!,~']/g, "").replace(/\s+/g, " ");
}
function matches(expected, given, korean) {
  const g = norm(given);
  if (!g) return false;
  if (korean) return norm(expected).replace(/\s/g, "") === g.replace(/\s/g, "");
  return expected.split(/[/|,;]/).map(norm).filter(Boolean).some((part) => part === g);
}
function applyAnswer(item, correct) {
  const now = Date.now();
  item.lastStudiedAt = now;
  state.studiedToday += 1;
  state.totalReviews += 1;
  if (!correct) {
    item.status = "learning";
    item.reps = 0;
    item.intervalDays = 0;
    item.nextReviewAt = now;
    return;
  }
  item.reps += 1;
  if (item.status === "learning") {
    item.status = "reviewing";
    item.intervalDays = 1;
  } else if (item.status === "reviewing") {
    if (item.reps >= 3) {
      item.status = "mastered";
      item.intervalDays = 7;
    } else item.intervalDays = 3;
  } else item.intervalDays = Math.min(21, Math.max(7, item.intervalDays * 2));
  item.nextReviewAt = now + item.intervalDays * DAY;
}
function notice(text) {
  const node = $("#notice");
  node.textContent = text;
  node.classList.toggle("hidden", !text);
}
function setTab(next) {
  tab = next;
  document.querySelectorAll(".tab").forEach((button) => {
    button.classList.toggle("active", button.dataset.tab === next);
  });
  render();
}

function render() {
  if (tab === "words") renderWords();
  else if (tab === "quiz") renderQuiz();
  else if (tab === "sets") renderSets();
  else renderProgress();
}

function renderWords() {
  const q = ($("#q")?.value || "").trim().toLowerCase();
  const tag = $("#tag")?.value || "";
  const status = $("#status")?.value || "";
  const visible = state.words.filter((item) => {
    if (tag && !item.tags.some((entry) => entry.toLowerCase() === tag.toLowerCase())) return false;
    if (status && item.status !== status) return false;
    if (!q) return true;
    return [item.korean, item.english, item.notes, item.tags.join(" ")].join(" ").toLowerCase().includes(q);
  });
  const listHtml = visible.length
    ? `<ul class="list">${visible.map(card).join("")}</ul>`
    : `<div class="empty"><p>${state.words.length ? "Nothing matches" : "No words yet"}</p><p class="muted">Add a phrase from Duolingo, a video, or a conversation.</p></div>`;
  if (!$("#wordList")) {
    const tagOptions = allTags().map((entry) => `<option value="${esc(entry)}" ${entry === tag ? "selected" : ""}>${esc(entry)}</option>`).join("");
    main.innerHTML = `
      <div class="searchbar">
        <input id="q" class="control" placeholder="Search Korean, English, notes, tags" value="${esc(q)}" aria-label="Search words">
        <select id="tag" aria-label="Filter by tag"><option value="">All tags</option>${tagOptions}</select>
        <select id="status" aria-label="Filter by status">
          <option value="">All statuses</option>
          ${["learning", "reviewing", "mastered"].map((entry) => `<option value="${entry}" ${entry === status ? "selected" : ""}>${entry[0].toUpperCase()}${entry.slice(1)}</option>`).join("")}
        </select>
        <button class="solid" id="add" type="button">${PLUS} Add word</button>
      </div>
      <div id="wordList">${listHtml}</div>`;
    $("#q").addEventListener("input", renderWords);
    $("#tag").addEventListener("change", () => { $("#wordList")?.remove(); renderWords(); });
    $("#status").addEventListener("change", () => { $("#wordList")?.remove(); renderWords(); });
    $("#add").onclick = () => openWord();
  } else {
    $("#wordList").innerHTML = listHtml;
  }
  main.querySelectorAll("[data-edit]").forEach((button) => {
    button.onclick = () => openWord(state.words.find((item) => item.id === button.dataset.edit));
  });
  main.querySelectorAll("[data-del]").forEach((button) => {
    button.onclick = () => {
      if (button.dataset.armed !== "1") {
        button.dataset.armed = "1";
        button.textContent = "Delete";
        return;
      }
      state.words = state.words.filter((item) => item.id !== button.dataset.del);
      state.sets.forEach((set) => { set.wordIds = set.wordIds.filter((id) => id !== button.dataset.del); });
      save();
      $("#wordList")?.remove();
      renderWords();
    };
  });
  main.querySelectorAll("[data-tag]").forEach((button) => {
    button.onclick = () => {
      $("#tag").value = button.dataset.tag;
      $("#wordList")?.remove();
      renderWords();
    };
  });
}
function card(item) {
  return `<li class="card"><div class="card-top"><div>
    <p class="ko" lang="ko">${esc(item.korean)}</p>
    <p class="en">${esc(item.english)}</p>
    ${item.notes ? `<p class="notes">${esc(item.notes)}</p>` : ""}
    <div class="chips"><span class="pill ${item.status}">${item.status}</span>
      ${item.tags.map((tag) => `<button class="chip" type="button" data-tag="${esc(tag)}">${esc(tag)}</button>`).join("")}
    </div></div>
    <div class="actions">
      ${hear(item.korean, true)}
      <button class="quiet" type="button" data-edit="${item.id}" aria-label="Edit word">${PENCIL}</button>
      <button class="quiet" type="button" data-del="${item.id}" aria-label="Delete word">${TRASH}</button>
    </div></div></li>`;
}
function openWord(existing) {
  const overlay = document.createElement("div");
  overlay.className = "modal";
  overlay.innerHTML = `<form class="sheet" id="wordForm">
    <div class="card-top"><h2>${existing ? "Edit word" : "Add word"}</h2><button class="quiet" type="button" id="closeWord">Close</button></div>
    <label class="field">Korean<input class="control" name="korean" lang="ko" required value="${esc(existing?.korean || "")}"></label>
    <label class="field">English<input class="control" name="english" required value="${esc(existing?.english || "")}"></label>
    <label class="field">Notes<textarea class="control" name="notes" placeholder="Casual vs polite, example sentence…">${esc(existing?.notes || "")}</textarea></label>
    <label class="field">Tags<input class="control" name="tags" placeholder="Duolingo, Slang, Unit 6" value="${esc(existing?.tags.join(", ") || "")}"></label>
    <label class="field">Status<select class="control" name="status">
      ${["learning", "reviewing", "mastered"].map((entry) => `<option ${existing?.status === entry ? "selected" : ""}>${entry}</option>`).join("")}
    </select></label>
    <div class="actions" style="justify-content:flex-end"><button class="ghost" type="button" id="cancelWord">Cancel</button><button class="solid" type="submit">Save</button></div>
  </form>`;
  document.body.append(overlay);
  const close = () => overlay.remove();
  overlay.querySelector("#closeWord").onclick = close;
  overlay.querySelector("#cancelWord").onclick = close;
  overlay.querySelector("#wordForm").onsubmit = (event) => {
    event.preventDefault();
    const data = new FormData(event.target);
    const payload = {
      korean: String(data.get("korean")).trim(),
      english: String(data.get("english")).trim(),
      notes: String(data.get("notes")).trim(),
      tags: tagsOf(String(data.get("tags"))),
      status: String(data.get("status")),
    };
    if (existing) Object.assign(existing, payload);
    else state.words.unshift(word(payload.korean, payload.english, payload.notes, payload.tags));
    if (!existing) state.words[0].status = payload.status;
    save();
    close();
    renderWords();
  };
}

function renderQuiz() {
  if (!quiz) {
    const pool = preset ? state.words.filter((item) => preset.wordIds.includes(item.id)) : state.words;
    main.innerHTML = `<section class="panel">
      <h2>${esc(preset ? preset.name : "Quiz")}</h2>
      <p class="muted">${preset ? `${pool.length} words in this set.` : "Practice your own list. Notes show after each answer."}</p>
      <label class="field">Direction<select class="control" id="dir"><option value="ko-en">Korean → English</option><option value="en-ko">English → Korean</option></select></label>
      <label class="field">Mode<select class="control" id="mode"><option value="mc">Multiple choice</option><option value="type">Typing</option></select></label>
      <label class="field">Questions<input class="control" id="count" type="number" min="1" max="50" value="8"></label>
      ${preset ? "" : `<label class="field">Only these tags<input class="control" id="only" placeholder="Slang, Unit 6"></label>`}
      <p id="quizErr" class="bad-text hidden"></p>
      <div class="actions"><button class="solid" id="start" type="button">Start</button>${preset ? `<button class="ghost" id="clearPreset" type="button">Clear set</button>` : ""}</div>
    </section>`;
    $("#start").onclick = () => beginQuiz(pool);
    if ($("#clearPreset")) $("#clearPreset").onclick = () => { preset = null; renderQuiz(); };
    return;
  }
  if (quiz.done) {
    main.innerHTML = `<section class="panel" style="text-align:center">
      <p class="muted">Score</p>
      <p class="prompt">${quiz.correct} <span class="muted">/ ${quiz.questions.length}</span></p>
      <div class="actions" style="justify-content:center"><button class="solid" id="again" type="button">New quiz</button>
      ${quiz.misses.length ? `<button class="ghost" id="misses" type="button">Retry misses</button>` : ""}</div>
    </section>`;
    $("#again").onclick = () => { quiz = null; renderQuiz(); };
    if ($("#misses")) $("#misses").onclick = () => beginQuiz(state.words.filter((item) => quiz.misses.includes(item.id)), true);
    return;
  }
  const q = quiz.questions[quiz.index];
  const width = ((quiz.index + (quiz.grade ? 1 : 0)) / quiz.questions.length) * 100;
  main.innerHTML = `<section>
    <p class="muted">${quiz.index + 1} / ${quiz.questions.length}</p>
    <div class="bar"><span style="width:${width}%"></span></div>
    <div class="panel" style="margin-top:0.8rem">
      <p class="muted">${quiz.dir === "ko-en" ? "What does this mean?" : "How do you say this?"}</p>
      <p class="prompt" lang="${quiz.dir === "ko-en" ? "ko" : "en"}">${esc(q.prompt)}</p>
      ${quiz.dir === "ko-en" ? hear(q.prompt, false) : ""}
      ${quiz.mode === "mc" ? `<div class="options">${q.options.map((option, i) => {
        let cls = "option";
        if (quiz.grade && option === q.answer) cls += " good";
        else if (quiz.grade && quiz.grade.given === option && !quiz.grade.correct) cls += " bad";
        return `<button class="${cls}" type="button" data-i="${i}" ${quiz.grade ? "disabled" : ""} lang="${quiz.dir === "en-ko" ? "ko" : "en"}">${esc(option)}</button>`;
      }).join("")}</div>` : `<form id="typeForm" class="searchbar" style="margin-top:1rem"><input class="control" id="typed" lang="${quiz.dir === "en-ko" ? "ko" : "en"}" placeholder="${quiz.dir === "en-ko" ? "한국어" : "English"}" ${quiz.grade ? "disabled" : ""}><button class="solid" ${quiz.grade ? "disabled" : ""}>Check</button></form>`}
      ${quiz.grade ? `<div class="feedback"><p class="${quiz.grade.correct ? "good-text" : "bad-text"}">${quiz.grade.correct ? "Correct" : "Not quite"}</p><p class="actions">${hear(q.word.korean, false)} <span lang="ko">${esc(q.word.korean)}</span> <span class="muted">— ${esc(q.word.english)}</span></p>${q.word.notes ? `<p class="notes muted">${esc(q.word.notes)}</p>` : ""}<button class="solid" id="next" type="button" style="margin-top:0.6rem">${quiz.index + 1 >= quiz.questions.length ? "See score" : "Next"}</button></div>` : ""}
    </div>
  </section>`;
  main.querySelectorAll("[data-i]").forEach((button) => {
    button.onclick = () => grade(q.options[Number(button.dataset.i)]);
  });
  const form = $("#typeForm");
  if (form) form.onsubmit = (event) => { event.preventDefault(); grade($("#typed").value); };
  if ($("#next")) $("#next").onclick = () => {
    if (quiz.index + 1 >= quiz.questions.length) quiz.done = true;
    else { quiz.index += 1; quiz.grade = null; }
    renderQuiz();
  };
  if ($("#typed")) $("#typed").focus();
}
function beginQuiz(pool, keep) {
  const dir = keep ? quiz.dir : ($("#dir")?.value || "ko-en");
  const mode = keep ? quiz.mode : ($("#mode")?.value || "mc");
  const count = keep ? pool.length : Math.max(1, Number($("#count")?.value) || 8);
  let source = pool;
  if (!keep && !preset) {
    const wanted = ($("#only")?.value || "").split(",").map((tag) => tag.trim().toLowerCase()).filter(Boolean);
    if (wanted.length) source = source.filter((item) => item.tags.some((tag) => wanted.includes(tag.toLowerCase())));
  }
  if (!source.length) {
    const err = $("#quizErr");
    if (err) { err.textContent = "No words match that filter."; err.classList.remove("hidden"); }
    return;
  }
  const picked = shuffle(source).slice(0, Math.min(count, source.length));
  quiz = {
    dir, mode, index: 0, grade: null, done: false, correct: 0, misses: [],
    questions: picked.map((item) => {
      const prompt = dir === "ko-en" ? item.korean : item.english;
      const answer = dir === "ko-en" ? item.english : item.korean;
      const field = dir === "ko-en" ? "english" : "korean";
      const options = shuffle([answer, ...shuffle(source.filter((other) => other.id !== item.id && other[field] !== answer).map((other) => other[field])).filter((value, i, arr) => arr.indexOf(value) === i).slice(0, 3)]);
      return { word: item, prompt, answer, options: mode === "mc" ? options : [] };
    }),
  };
  renderQuiz();
}
function grade(given) {
  if (!quiz || quiz.grade) return;
  const q = quiz.questions[quiz.index];
  const correct = matches(q.answer, given, quiz.dir === "en-ko");
  quiz.grade = { correct, given };
  if (correct) quiz.correct += 1;
  else quiz.misses.push(q.word.id);
  applyAnswer(q.word, correct);
  save();
  renderQuiz();
}

function wordsIn(set) {
  return set.wordIds.map((id) => state.words.find((item) => item.id === id)).filter(Boolean);
}
function renderSets() {
  if (cards) {
    const cardItem = cards.list[cards.index];
    main.innerHTML = `<section>
      <div class="card-top"><span class="muted">${cards.index + 1} / ${cards.list.length}</span><span class="actions">${hear(cardItem.korean, false)}<button class="quiet" id="exitCards" type="button">Exit</button></span></div>
      <button class="flip" id="flip" type="button">
        <p class="prompt" lang="ko">${esc(cardItem.korean)}</p>
        ${cards.flipped ? `<p>${esc(cardItem.english)}</p>${cardItem.notes ? `<p class="notes muted">${esc(cardItem.notes)}</p>` : ""}` : `<p class="muted">Tap to reveal</p>`}
      </button>
      <form id="cardForm" class="searchbar" style="margin-top:0.6rem"><input class="control" id="cardType" placeholder="Type the English, optional"><button class="solid" type="submit">Check</button></form>
      <p id="cardNote" class="muted">${esc(cards.note || "")}</p>
      ${cards.flipped ? `<div class="actions"><button class="ghost" id="againCard" type="button">Again</button><button class="solid" id="gotCard" type="button">Got it</button></div>` : ""}
    </section>`;
    $("#exitCards").onclick = () => { cards = null; renderSets(); };
    $("#flip").onclick = () => { cards.flipped = true; renderSets(); };
    $("#cardForm").onsubmit = (event) => {
      event.preventDefault();
      const ok = matches(cardItem.english, $("#cardType").value, false);
      cards.note = ok ? "That matches." : `Answer: ${cardItem.english}`;
      cards.flipped = true;
      renderSets();
    };
    const advance = (correct) => {
      applyAnswer(cardItem, correct);
      save();
      if (cards.index + 1 >= cards.list.length) cards = null;
      else { cards.index += 1; cards.flipped = false; cards.note = ""; }
      renderSets();
    };
    if ($("#againCard")) $("#againCard").onclick = () => advance(false);
    if ($("#gotCard")) $("#gotCard").onclick = () => advance(true);
    return;
  }
  main.innerHTML = `<div class="actions" style="justify-content:flex-end;margin-bottom:0.7rem"><button class="solid" id="newSet" type="button">New set</button></div>
    ${state.sets.length ? `<ul class="list">${state.sets.map((set) => {
      const count = wordsIn(set).length;
      return `<li class="card"><div class="card-top"><div><p>${esc(set.name)}</p><p class="muted">${count} words</p></div>
        <div class="actions">
          <button class="solid" data-cards="${set.id}" type="button" ${count ? "" : "disabled"}>Flashcards</button>
          <button class="ghost" data-quizset="${set.id}" type="button" ${count ? "" : "disabled"}>Quiz</button>
          <button class="ghost" data-editset="${set.id}" type="button">Edit</button>
          <button class="quiet" data-delset="${set.id}" type="button">Delete</button>
        </div></div></li>`;
    }).join("")}</ul>` : `<div class="empty"><p>No sets yet</p><p class="muted">Group words into a short lesson, then flip or quiz them.</p></div>`}`;
  $("#newSet").onclick = () => openSet();
  main.querySelectorAll("[data-editset]").forEach((button) => {
    button.onclick = () => openSet(state.sets.find((set) => set.id === button.dataset.editset));
  });
  main.querySelectorAll("[data-delset]").forEach((button) => {
    button.onclick = () => {
      state.sets = state.sets.filter((set) => set.id !== button.dataset.delset);
      save();
      renderSets();
    };
  });
  main.querySelectorAll("[data-cards]").forEach((button) => {
    button.onclick = () => {
      const set = state.sets.find((item) => item.id === button.dataset.cards);
      cards = { list: shuffle(wordsIn(set)), index: 0, flipped: false, note: "" };
      renderSets();
    };
  });
  main.querySelectorAll("[data-quizset]").forEach((button) => {
    button.onclick = () => {
      const set = state.sets.find((item) => item.id === button.dataset.quizset);
      preset = { name: set.name, wordIds: set.wordIds };
      quiz = null;
      setTab("quiz");
    };
  });
}
function openSet(existing) {
  const overlay = document.createElement("div");
  overlay.className = "modal";
  const picked = new Set(existing?.wordIds || []);
  const draw = (filter = "") => {
    const q = filter.trim().toLowerCase();
    return state.words.filter((item) => !q || item.korean.toLowerCase().includes(q) || item.english.toLowerCase().includes(q))
      .map((item) => `<label><input type="checkbox" value="${item.id}" ${picked.has(item.id) ? "checked" : ""}><span lang="ko">${esc(item.korean)}</span><span class="muted">${esc(item.english)}</span></label>`).join("");
  };
  overlay.innerHTML = `<form class="sheet" id="setForm">
    <div class="card-top"><h2>${existing ? "Edit set" : "New set"}</h2><button class="quiet" id="closeSet" type="button">Close</button></div>
    <label class="field">Name<input class="control" name="name" required value="${esc(existing?.name || "")}" placeholder="Casual reactions"></label>
    <label class="field">Words<input class="control" id="setFilter" placeholder="Filter the list"></label>
    <div class="picker" id="picker">${draw()}</div>
    <div class="actions" style="justify-content:flex-end;margin-top:0.8rem"><button class="ghost" id="cancelSet" type="button">Cancel</button><button class="solid" type="submit">Save set</button></div>
  </form>`;
  document.body.append(overlay);
  const close = () => overlay.remove();
  overlay.querySelector("#closeSet").onclick = close;
  overlay.querySelector("#cancelSet").onclick = close;
  overlay.querySelector("#setFilter").oninput = (event) => {
    overlay.querySelector("#picker").innerHTML = draw(event.target.value);
    bindChecks();
  };
  function bindChecks() {
    overlay.querySelectorAll("input[type=checkbox]").forEach((box) => {
      box.onchange = () => { if (box.checked) picked.add(box.value); else picked.delete(box.value); };
    });
  }
  bindChecks();
  overlay.querySelector("#setForm").onsubmit = (event) => {
    event.preventDefault();
    const name = new FormData(event.target).get("name").toString().trim();
    if (existing) { existing.name = name; existing.wordIds = [...picked]; }
    else state.sets.unshift({ id: uid(), name, wordIds: [...picked], createdAt: Date.now() });
    save();
    close();
    renderSets();
  };
}

function renderProgress() {
  const counts = { learning: 0, reviewing: 0, mastered: 0 };
  state.words.forEach((item) => { counts[item.status] += 1; });
  const due = state.words.filter((item) => item.nextReviewAt <= Date.now());
  main.innerHTML = `<div class="stats">
    ${stat("Total words", state.words.length)}
    ${stat("Studied today", state.studiedToday)}
    ${stat("Reviews logged", state.totalReviews)}
    ${stat("Learning", counts.learning)}
    ${stat("Reviewing", counts.reviewing)}
    ${stat("Mastered", counts.mastered)}
  </div>
  <div class="card-top" style="margin-top:1.2rem"><h2>Due for review</h2><button class="solid" id="quizDue" type="button" ${due.length ? "" : "disabled"}>Quiz due</button></div>
  ${due.length ? `<ul class="list" style="margin-top:0.6rem">${due.slice(0, 12).map((item) => `<li class="card card-top"><div><p class="ko" lang="ko">${esc(item.korean)}</p><p class="muted">${esc(item.english)}</p></div><span class="pill ${item.status}">${item.status}</span></li>`).join("")}</ul>` : `<p class="muted">Nothing is due. New words show up here until you review them.</p>`}
  <p class="muted">A correct answer moves a word from learning to reviewing, then to mastered after a few hits. A miss sends it back to learning.</p>`;
  $("#quizDue").onclick = () => {
    preset = { name: "Due review", wordIds: due.map((item) => item.id) };
    quiz = null;
    setTab("quiz");
  };
}
function stat(label, value) {
  return `<div class="card stat"><strong>${value}</strong><span class="muted">${label}</span></div>`;
}

document.querySelectorAll(".tab").forEach((button) => {
  button.onclick = () => setTab(button.dataset.tab);
});
document.addEventListener("click", (event) => {
  const button = event.target.closest("[data-speak]");
  if (!button) return;
  event.preventDefault();
  speakKorean(button.dataset.speak);
});
$("#themeBtn").onclick = () => {
  state.theme = state.theme === "dark" ? "light" : "dark";
  save();
};
$("#exportBtn").onclick = () => {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "gyeol-notes.json";
  link.click();
  URL.revokeObjectURL(url);
};
$("#importBtn").onclick = () => $("#importFile").click();
$("#importFile").onchange = async (event) => {
  const file = event.target.files?.[0];
  event.target.value = "";
  if (!file) return;
  try {
    const raw = JSON.parse(await file.text());
    if (!raw || !Array.isArray(raw.words)) throw new Error("bad");
    state = raw;
    if (state.studiedDate !== today()) { state.studiedDate = today(); state.studiedToday = 0; }
    state.sets = state.sets || [];
    save();
    notice(`Imported ${state.words.length} words.`);
    render();
  } catch {
    notice("Couldn’t read that JSON file.");
  }
};
try {
  if (localStorage.getItem(THEME_KEY) === "light") state.theme = "light";
} catch { /* ignore */ }
save();
render();
