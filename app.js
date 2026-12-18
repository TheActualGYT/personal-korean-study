const SUN = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 3v2M12 19v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M3 12h2M19 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const MOON = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 14.5A8.5 8.5 0 1 1 9.5 3 7 7 0 0 0 21 14.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';
const PENCIL = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const TRASH = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V5h6v2M8 7l1 13h6l1-13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const PLUS = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const SPEAKER = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10v4h3l5 4V6L7 10H4zM16 9a4 4 0 0 1 0 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const FORVO = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 5h5v5M19 5l-7 7M11 5H6v13h13v-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const MIC = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" style="width:1.6rem;height:1.6rem"><path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const KEY = "gyeol-korean-study-v2";
const BACKUP = "gyeol-korean-study-backup";
const STABLE = "gyeol-notes-stable";
const OLD_KEY = "gyeol-korean-study-v1";
const THEME_KEY = "gyeol-theme";
const DAY = 86400000;
const QUOTA = 5;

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
  const link = native ? `<a class="quiet forvo" href="${forvoUrl(korean)}" target="_blank" rel="noreferrer" aria-label="Open on Forvo">${FORVO}</a>` : "";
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
    skills: { speaking: 0, writing: 0, meaning: 0, sentence: 0 },
    createdAt: now, lastStudiedAt: null, nextReviewAt: now, intervalDays: 0, reps: 0,
  };
}
function starter() {
  return {
    words: [],
    sets: [],
    theme: "dark",
    studiedDate: today(),
    studiedToday: 0,
    totalReviews: 0,
  };
}
function readBox(key) {
  try {
    const raw = JSON.parse(localStorage.getItem(key) || "null");
    if (!raw || !Array.isArray(raw.words)) return null;
    return raw;
  } catch {
    return null;
  }
}
function fullest(keys) {
  return keys
    .map(readBox)
    .filter((box) => box && Array.isArray(box.words) && box.words.length)
    .sort((a, b) => b.words.length - a.words.length)[0] || null;
}
function load() {
  const fresh = fullest([KEY, BACKUP, STABLE]);
  const data = fresh || fullest([OLD_KEY]) || readBox(KEY) || starter();
  data.words = Array.isArray(data.words) ? data.words.filter(Boolean) : [];
  data.sets = Array.isArray(data.sets) ? data.sets : [];
  if (data.studiedDate !== today()) {
    data.studiedDate = today();
    data.studiedToday = 0;
  }
  data.words.forEach((item) => {
    if (!Array.isArray(item.tags)) item.tags = [];
    try { ensureSkills(item); } catch { /* keep the word */ }
  });
  if (fresh && (!readBox(KEY) || readBox(KEY).words.length < fresh.words.length)) {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* keep the stable copy */ }
  }
  return data;
}
function save(fromUser) {
  try {
    const json = JSON.stringify(state);
    const stable = readBox(STABLE);
    const stableCount = stable ? stable.words.length : 0;
    localStorage.setItem(KEY, json);
    if (state.words.length > 0 && (fromUser || state.words.length >= stableCount)) {
      localStorage.setItem(BACKUP, json);
      localStorage.setItem(STABLE, json);
    }
    localStorage.setItem(THEME_KEY, state.theme);
  } catch {
    notice("This browser blocked saving. Allow site data, then add the word again.");
    return false;
  }
  document.documentElement.classList.toggle("light", state.theme === "light");
  const themeBtn = $("#themeBtn");
  if (themeBtn) {
    const dark = state.theme !== "light";
    themeBtn.innerHTML = dark ? SUN : MOON;
    themeBtn.setAttribute("aria-label", dark ? "Switch to light" : "Switch to dark");
  }
  return true;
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
function stripHtml(html) {
  const amp = String.fromCharCode(38);
  return String(html || "")
    .replace(/<[^>]+>/g, "")
    .replaceAll(amp + "nbsp;", " ")
    .replaceAll(amp + "amp;", amp)
    .replaceAll(amp + "quot;", '"')
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/\s+/g, " ")
    .trim();
}
async function lookupKorean(raw) {
  const korean = String(raw || "").trim();
  if (!korean) throw new Error("Type a Korean word first.");
  try {
    const response = await fetch("https://en.wiktionary.org/api/rest_v1/page/definition/" + encodeURIComponent(korean));
    if (response.ok) {
      const data = await response.json();
      const senses = data.ko || Object.values(data)[0] || [];
      const rank = ["Interjection", "Phrase", "Particle", "Verb", "Adjective", "Adverb", "Determiner", "Noun"];
      senses.sort((a, b) => ((rank.indexOf(a.partOfSpeech) + 1) || 99) - ((rank.indexOf(b.partOfSpeech) + 1) || 99));
      const glosses = [];
      let example = "";
      let translation = "";
      const blob = [];
      senses.forEach((sense) => {
        (sense.definitions || []).forEach((item) => {
          const gloss = stripHtml(item.definition);
          if (gloss && !glosses.includes(gloss) && glosses.length < 2) glosses.push(gloss);
          blob.push(gloss, sense.partOfSpeech || "");
          const sample = item.parsedExamples && item.parsedExamples[0];
          if (!example && sample && sample.example) {
            example = stripHtml(sample.example);
            translation = stripHtml(sample.translation || "");
          }
        });
      });
      if (glosses.length) {
        const text = blob.join(" ").toLowerCase();
        const tags = [];
        if (/\bslang\b/.test(text)) tags.push("Slang");
        if (/\b(informal|casual|colloquial)\b/.test(text)) tags.push("Casual");
        if (/\b(formal|polite|honorific)\b/.test(text)) tags.push("Polite");
        const english = glosses[0].split(/[;,(]/)[0].trim().split(/\s+/).slice(0, 6).join(" ");
        const sample = example ? (translation || example) : "";
        const notes = sample ? sample.slice(0, 80) : "";
        return { english, notes, tags: tags.slice(0, 2) };
      }
    }
  } catch { /* try translator */ }
  const translated = await fetch("https://translate.googleapis.com/translate_a/single?client=gtx&sl=ko&tl=en&dt=t&q=" + encodeURIComponent(korean));
  if (translated.ok) {
    const data = await translated.json();
    const english = data?.[0]?.[0]?.[0]?.trim();
    if (english) {
      return { english, notes: "Automatic translation. Add whether this is casual or polite, and an example sentence.", tags: [] };
    }
  }
  throw new Error("No definition found. Type the English yourself.");
}
function matches(expected, given, korean) {
  const g = norm(given);
  if (!g) return false;
  const whole = norm(expected);
  if (korean) return whole.replace(/\s/g, "") === g.replace(/\s/g, "");
  const loose = (value) => value.replace(/[/|]/g, " ").replace(/\s+/g, " ").trim();
  if (whole === g || loose(whole) === loose(g)) return true;
  return expected.split(/[/|,;]/).map(norm).filter(Boolean).some((part) => part === g || loose(part) === loose(g));
}
function hangulKey(value) {
  return String(value).normalize("NFC").replace(/[\s.?!,~'"’“”]/g, "").toLowerCase();
}
function editDistance(a, b) {
  const rows = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));
  for (let i = 0; i <= a.length; i += 1) rows[i][0] = i;
  for (let j = 0; j <= b.length; j += 1) rows[0][j] = j;
  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + cost);
    }
  }
  return rows[a.length][b.length];
}
function phraseMatch(korean, given) {
  const target = hangulKey(korean);
  const said = hangulKey(given);
  if (!target || !said || !said.includes(target)) return false;
  return said.length > target.length;
}
function jamo(value) {
  const cho = [..."ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ"];
  const jung = [..."ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ"];
  const jong = ["", ..."ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ"];
  let out = "";
  for (const ch of hangulKey(value)) {
    const code = ch.codePointAt(0);
    if (code >= 0xac00 && code <= 0xd7a3) {
      const n = code - 0xac00;
      out += cho[Math.floor(n / 588)] + jung[Math.floor((n % 588) / 28)] + jong[n % 28];
    }
  }
  return out;
}
function spokenMatch(expected, heard) {
  if (!/[가-힣]/.test(heard || "")) return false;
  const target = hangulKey(expected);
  const said = hangulKey(heard);
  if (!target || !said) return false;
  if (target === said || said.includes(target) || target.includes(said)) return true;
  const a = jamo(expected);
  const b = jamo(heard);
  if (!a || !b) return false;
  if (a === b || b.includes(a)) return true;
  const limit = a.length <= 6 ? 1 : Math.max(2, Math.floor(a.length * 0.28));
  return editDistance(a, b) <= limit;
}
const MIC_PREF = "gyeol-mic-device";
let micLabel = "";
let micCapture = null;
let micRec = null;
let transcriberPromise = null;
function releaseMic() {
  const cap = micCapture;
  micCapture = null;
  if (quiz) quiz.listening = false;
  if (!cap) return;
  try { cap.processor.disconnect(); } catch { /* already stopped */ }
  try { cap.source.disconnect(); } catch { /* already stopped */ }
  try { cap.stream.getTracks().forEach((track) => track.stop()); } catch { /* already stopped */ }
  try { cap.ctx.close(); } catch { /* already stopped */ }
}
function stopMic() {
  if (micRec) {
    try { micRec.onend = null; micRec.abort(); } catch { /* already stopped */ }
    micRec = null;
  }
  releaseMic();
}
function concatFloat(chunks) {
  const length = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const out = new Float32Array(length);
  let offset = 0;
  chunks.forEach((chunk) => { out.set(chunk, offset); offset += chunk.length; });
  return out;
}
function rmsOf(buffer) {
  if (!buffer.length) return 0;
  let sum = 0;
  for (let i = 0; i < buffer.length; i += 1) sum += buffer[i] * buffer[i];
  return Math.sqrt(sum / buffer.length);
}
function trimSilence(buffer) {
  const win = 480;
  const loud = 0.012;
  let start = 0;
  let end = buffer.length;
  while (start + win < end && rmsOf(buffer.subarray(start, start + win)) < loud) start += win;
  while (end - win > start && rmsOf(buffer.subarray(end - win, end)) < loud) end -= win;
  if (end - start < 1600) return buffer;
  const pad = 1600;
  return buffer.subarray(Math.max(0, start - pad), Math.min(buffer.length, end + pad));
}
function cleanHeard(text) {
  let heard = String(text || "").replace(/\s+/g, " ").trim();
  heard = heard.replace(/[([（【][^)\]）】]*[)\]）】]/g, " ");
  heard = heard.replace(/\s+/g, " ").replace(/^[.,!?~\s]+|[.,!?~\s]+$/g, "");
  if (!heard || !/[가-힣]/.test(heard)) return "";
  if (/자막|구독|시청|mbc|뉴스|thank you for watching/i.test(heard)) return "";
  return heard;
}
function chooseHeard(target, options) {
  const lines = options.map((item) => cleanHeard(item)).filter(Boolean);
  return lines.find((item) => spokenMatch(target, item)) || lines[0] || "";
}
function peakNormalize(buffer) {
  let peak = 0;
  for (let i = 0; i < buffer.length; i += 1) peak = Math.max(peak, Math.abs(buffer[i]));
  if (peak < 0.0008) return buffer;
  const gain = Math.min(8, 0.9 / peak);
  const out = new Float32Array(buffer.length);
  for (let i = 0; i < buffer.length; i += 1) out[i] = Math.max(-1, Math.min(1, buffer[i] * gain));
  return out;
}
function wavUrl(samples, rate) {
  const n = samples.length;
  const buffer = new ArrayBuffer(44 + n * 2);
  const view = new DataView(buffer);
  const write = (offset, text) => { for (let i = 0; i < text.length; i += 1) view.setUint8(offset + i, text.charCodeAt(i)); };
  write(0, "RIFF");
  view.setUint32(4, 36 + n * 2, true);
  write(8, "WAVE");
  write(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  write(36, "data");
  view.setUint32(40, n * 2, true);
  let offset = 44;
  for (let i = 0; i < n; i += 1) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }
  return URL.createObjectURL(new Blob([buffer], { type: "audio/wav" }));
}
function downsample(buffer, fromRate) {
  if (fromRate === 16000) return buffer;
  const ratio = fromRate / 16000;
  const length = Math.max(1, Math.round(buffer.length / ratio));
  const out = new Float32Array(length);
  for (let i = 0; i < length; i += 1) {
    const start = Math.floor(i * ratio);
    const end = Math.min(buffer.length, Math.floor((i + 1) * ratio));
    let sum = 0;
    for (let j = start; j < end; j += 1) sum += buffer[j];
    out[i] = sum / Math.max(1, end - start);
  }
  return out;
}
function getTranscriber() {
  if (!transcriberPromise) {
    transcriberPromise = import("https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2").then(({ pipeline, env }) => {
      env.allowLocalModels = false;
      env.useBrowserCache = true;
      return pipeline("automatic-speech-recognition", "Xenova/whisper-small");
    }).catch((error) => {
      transcriberPromise = null;
      throw error;
    });
  }
  return transcriberPromise;
}
function micErrorText(error) {
  const name = error?.name || "";
  if (name === "NotAllowedError" || name === "PermissionDeniedError") return "Microphone blocked. Click the lock icon in the address bar, set Microphone to Allow, then tap again.";
  if (name === "NotFoundError" || name === "OverconstrainedError") return "That microphone is not available. Pick another one.";
  if (name === "NotReadableError") return "That microphone is busy in another app.";
  return "Couldn't open the microphone.";
}
async function claimMic(deviceId) {
  if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error("no-device"), { name: "NotFoundError" });
  const audio = { echoCancellation: true, noiseSuppression: true, autoGainControl: true };
  if (deviceId) audio.deviceId = { exact: deviceId };
  const stream = await navigator.mediaDevices.getUserMedia({ audio });
  const track = stream.getAudioTracks()[0];
  const label = track?.label || "Microphone";
  const chosen = track?.getSettings?.().deviceId || deviceId || "";
  stream.getTracks().forEach((item) => item.stop());
  if (chosen) localStorage.setItem(MIC_PREF, chosen);
  micLabel = label;
  return chosen;
}
async function listMics(selected) {
  const select = $("#micDevice");
  if (!select || !navigator.mediaDevices?.enumerateDevices) return;
  const devices = (await navigator.mediaDevices.enumerateDevices()).filter((item) => item.kind === "audioinput");
  const current = selected || localStorage.getItem(MIC_PREF) || "";
  select.innerHTML = devices.length
    ? devices.map((item, index) => `<option value="${esc(item.deviceId)}" ${item.deviceId === current ? "selected" : ""}>${esc(item.label || `Microphone ${index + 1}`)}</option>`).join("")
    : `<option value="">Default microphone</option>`;
}
function coreDone(skills) {
  return skills.speaking >= QUOTA && skills.writing >= QUOTA && skills.meaning >= QUOTA;
}
function coreReady(item) {
  ensureSkills(item);
  return coreDone(item.skills);
}
function ensureSkills(item) {
  const skills = item.skills || {};
  const count = (value) => Math.max(0, Math.min(QUOTA, value | 0));
  item.skills = {
    speaking: count(skills.speaking),
    writing: count(skills.writing),
    meaning: count(skills.meaning),
    sentence: count(skills.sentence),
  };
  const total = item.skills.speaking + item.skills.writing + item.skills.meaning + item.skills.sentence;
  item.reps = total;
  item.status = coreDone(item.skills) && item.skills.sentence >= QUOTA
    ? "mastered"
    : total > 0 ? "reviewing" : "learning";
}
function practiceSkill(skill) {
  if (skill === "speaking") return "speaking";
  if (skill === "writing") return "writing";
  if (skill === "sentence") return "sentence";
  return "meaning";
}
function applyAnswer(item, correct, skill) {
  const now = Date.now();
  ensureSkills(item);
  const key = practiceSkill(skill);
  item.skills[key] = correct ? Math.min(QUOTA, item.skills[key] + 1) : Math.max(0, item.skills[key] - 1);
  ensureSkills(item);
  item.lastStudiedAt = now;
  state.studiedToday += 1;
  state.totalReviews += 1;
  item.intervalDays = item.status === "mastered" ? 7 : item.status === "reviewing" ? 1 : 0;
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
  const lede = document.querySelector(".lede");
  if (lede) {
    const count = state.words.length;
    lede.textContent = count
      ? count + (count === 1 ? " word saved in this browser." : " words saved in this browser.")
      : "Saved in this browser. Updating the site will not erase them.";
  }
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
      save(true);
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
    <div class="tools">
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
    <label class="field">Korean<div class="actions"><input class="control" name="korean" lang="ko" required value="${esc(existing?.korean || "")}" placeholder="단어"><button class="ghost" type="button" id="fillWord">Fill in</button></div></label>
    <p id="lookupErr" class="bad-text hidden"></p>
    <label class="field">English<input class="control" name="english" value="${esc(existing?.english || "")}" placeholder="Filled in when you submit"></label>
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
  overlay.querySelector("#wordForm").onsubmit = async (event) => {
    event.preventDefault();
    const form = event.target;
    const data = new FormData(form);
    let english = String(data.get("english")).trim();
    let notes = String(data.get("notes")).trim();
    let tags = tagsOf(String(data.get("tags")));
    const korean = String(data.get("korean")).trim();
    const err = overlay.querySelector("#lookupErr");
    const submit = form.querySelector("[type=submit]");
    if (!english) {
      submit.disabled = true;
      submit.textContent = "Looking…";
      try {
        const found = await lookupKorean(korean);
        english = found.english;
        if (!notes) notes = found.notes;
        if (!tags.length) tags = found.tags;
        form.english.value = english;
        if (!form.notes.value) form.notes.value = notes;
        if (!form.tags.value) form.tags.value = tags.join(", ");
      } catch (error) {
        err.textContent = error.message || "Couldn't look that up.";
        err.classList.remove("hidden");
        submit.disabled = false;
        submit.textContent = "Save";
        return;
      }
    }
    const payload = { korean, english, notes, tags, status: String(data.get("status")) };
    if (existing) Object.assign(existing, payload);
    else state.words.unshift(word(payload.korean, payload.english, payload.notes, payload.tags));
    if (!existing) state.words[0].status = payload.status;
    const kept = save(true);
    close();
    renderWords();
    if (kept) notice("Saved on this device.");
  };
  overlay.querySelector("#fillWord").onclick = async () => {
    const form = overlay.querySelector("#wordForm");
    const err = overlay.querySelector("#lookupErr");
    const button = overlay.querySelector("#fillWord");
    button.disabled = true;
    button.textContent = "Looking…";
    err.classList.add("hidden");
    try {
      const found = await lookupKorean(form.korean.value);
      form.english.value = found.english;
      form.notes.value = found.notes;
      if (!form.tags.value) form.tags.value = found.tags.join(", ");
    } catch (error) {
      err.textContent = error.message || "Couldn't look that up.";
      err.classList.remove("hidden");
    } finally {
      button.disabled = false;
      button.textContent = "Fill in";
    }
  };
}

const SKILL_LABEL = { meaning: "Meaning", writing: "Writing", listening: "Listening", speaking: "Speaking", sentence: "Phrase" };
function choiceList(answer, field, item, pool) {
  const unique = [];
  shuffle(pool.filter((other) => other.id !== item.id && other[field] !== answer).map((other) => other[field])).forEach((value) => {
    if (!unique.includes(value)) unique.push(value);
  });
  return shuffle([answer, ...unique.slice(0, 3)]);
}
function directedQuestion(item, dir, mode, pool) {
  const koreanPrompt = dir === "ko-en";
  const answer = koreanPrompt ? item.english : item.korean;
  return {
    word: item,
    skill: koreanPrompt ? "meaning" : "writing",
    prompt: koreanPrompt ? item.korean : item.english,
    answer,
    options: mode === "mc" ? choiceList(answer, koreanPrompt ? "english" : "korean", item, pool) : [],
    promptLang: koreanPrompt ? "ko" : "en",
    answerKorean: !koreanPrompt,
    spoken: false,
    listenOnly: false,
  };
}
function skillQuestion(item, skill, pool) {
  if (skill === "writing") return { word: item, skill, prompt: item.english, answer: item.korean, options: [], promptLang: "en", answerKorean: true, spoken: false, listenOnly: false };
  if (skill === "listening") return { word: item, skill, prompt: "", answer: item.english, options: choiceList(item.english, "english", item, pool), promptLang: "ko", answerKorean: false, spoken: false, listenOnly: true };
  if (skill === "speaking") return { word: item, skill, prompt: item.korean, answer: item.korean, options: [], promptLang: "ko", answerKorean: true, spoken: true, listenOnly: false };
  if (skill === "sentence") return { word: item, skill, prompt: item.korean, answer: item.korean, options: [], promptLang: "ko", answerKorean: true, spoken: false, listenOnly: false };
  return { word: item, skill: "meaning", prompt: item.korean, answer: item.english, options: choiceList(item.english, "english", item, pool), promptLang: "ko", answerKorean: false, spoken: false, listenOnly: false };
}
function renderQuiz() {
  if (!quiz) {
    const pool = preset ? state.words.filter((item) => preset.wordIds.includes(item.id)) : state.words;
    const micOk = Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
    main.innerHTML = `<section class="panel">
      <h2>${esc(preset ? preset.name : "Quiz")}</h2>
      <p class="muted">${preset ? `${pool.length} words in this set.` : "Mix meaning, writing, listening, and speaking."}</p>
      <label class="field">Mode<select class="control" id="mode">
        <option value="all">All-around</option>
        <option value="phrase">Phrase</option>
        <option value="speak">Pronunciation</option>
        <option value="mc">Multiple choice</option>
        <option value="type">Typing</option>
      </select></label>
      <label class="field" id="dirField">Direction<select class="control" id="dir"><option value="ko-en">Korean → English</option><option value="en-ko">English → Korean</option></select></label>
      <label class="field">Questions<input class="control" id="count" type="number" min="1" max="50" value="8"></label>
      ${preset ? "" : `<label class="field">Only these tags<input class="control" id="only" placeholder="Slang, Unit 6"></label>`}
      <p id="micNote" class="muted">${micOk ? "Pronunciation uses Korean speech recognition in this browser. Chrome or Edge hears Korean best." : "This browser can't hear Korean. You can type those answers. Chrome or Edge can use the mic."}</p>
      <p id="quizErr" class="bad-text hidden"></p>
      <div class="actions"><button class="solid" id="start" type="button">Start</button>${preset ? `<button class="ghost" id="clearPreset" type="button">Clear set</button>` : ""}</div>
    </section>`;
    const syncMode = () => {
      const mixed = $("#mode").value === "all" || $("#mode").value === "speak" || $("#mode").value === "phrase";
      $("#dirField").classList.toggle("hidden", mixed);
      $("#micNote").classList.toggle("hidden", !mixed);
    };
    $("#mode").onchange = syncMode;
    syncMode();
    $("#start").onclick = () => beginQuiz(pool);
    if ($("#clearPreset")) $("#clearPreset").onclick = () => { preset = null; renderQuiz(); };
    return;
  }
  if (quiz.done) {
    const rows = Object.keys(SKILL_LABEL).filter((skill) => quiz.breakdown[skill].total > 0);
    main.innerHTML = `<section class="panel" style="text-align:center">
      <p class="muted">Score</p>
      <p class="prompt">${quiz.correct} <span class="muted">/ ${quiz.questions.length}</span></p>
      ${rows.length > 1 ? `<ul class="list" style="margin-top:1rem;text-align:left">${rows.map((skill) => `<li class="card-top"><span>${SKILL_LABEL[skill]}</span><span class="muted">${quiz.breakdown[skill].correct} / ${quiz.breakdown[skill].total}</span></li>`).join("")}</ul>` : ""}
      <div class="actions" style="justify-content:center"><button class="solid" id="again" type="button">New quiz</button>
      ${quiz.misses.length ? `<button class="ghost" id="misses" type="button">Retry misses</button>` : ""}</div>
    </section>`;
    $("#again").onclick = () => { stopMic(); quiz = null; renderQuiz(); };
    if ($("#misses")) $("#misses").onclick = () => beginQuiz(state.words.filter((item) => quiz.misses.includes(item.id)), true);
    return;
  }
  const q = quiz.questions[quiz.index];
  const width = ((quiz.index + (quiz.grade ? 1 : 0)) / quiz.questions.length) * 100;
  const line = q.skill === "sentence" ? "Answer with a Korean phrase or sentence" : q.listenOnly ? "What did you hear?" : q.spoken ? "Say this out loud" : q.skill === "writing" ? "How do you write this?" : q.promptLang === "ko" ? "What does this mean?" : "How do you say this?";
  const showChoices = q.options.length > 0 && !q.spoken;
  const showType = (!q.spoken && !q.options.length) || (q.spoken && quiz.typeInstead);
  const showMic = q.spoken && !quiz.typeInstead;
  main.innerHTML = `<section>
    <p class="muted">${quiz.index + 1} / ${quiz.questions.length} <span style="letter-spacing:0.06em;text-transform:uppercase">${SKILL_LABEL[q.skill]}</span></p>
    <div class="bar"><span style="width:${width}%"></span></div>
    <div class="panel" style="margin-top:0.8rem">
      <p class="muted">${line}</p>
      ${q.listenOnly ? `<div class="actions" style="margin-top:0.8rem"><button class="ghost" id="replay" type="button">Play again</button></div>` : `<div class="prompt-row" style="margin-top:0.6rem"><p class="prompt" lang="${q.promptLang}">${esc(q.prompt)}</p>${q.promptLang === "ko" ? hear(q.prompt, false) : ""}</div>`}
      ${q.spoken || q.skill === "sentence" ? `<p class="muted">${esc(q.word.english)}</p>` : ""}
      ${showChoices ? `<div class="options">${q.options.map((option, i) => {
        let cls = "option";
        if (quiz.grade && option === q.answer) cls += " good";
        else if (quiz.grade && quiz.grade.given === option && !quiz.grade.correct) cls += " bad";
        return `<button class="${cls}" type="button" data-i="${i}" ${quiz.grade ? "disabled" : ""} lang="${q.answerKorean ? "ko" : "en"}">${esc(option)}</button>`;
      }).join("")}</div>` : ""}
      ${showType ? `<form id="typeForm" class="searchbar" style="margin-top:1rem"><input class="control" id="typed" lang="${q.answerKorean ? "ko" : "en"}" placeholder="${q.skill === "sentence" ? "문장으로 답하세요" : q.answerKorean ? "한국어" : "English"}" ${quiz.grade ? "disabled" : ""}><button class="solid" ${quiz.grade ? "disabled" : ""}>Check</button></form>` : ""}
      ${showMic ? `<div class="mic-wrap"><button class="mic${quiz.listening ? " live" : ""}" id="micBtn" type="button" aria-label="${quiz.listening ? "Stop and check" : "Start microphone"}">${MIC}</button><div class="level"><span id="micLevel"></span></div><p class="muted" id="micStatus">${quiz.listening ? "Listening… say the word, then tap the mic" : "Tap the mic, say the Korean word, then tap again."}</p><p id="heard" lang="ko">${quiz.heard ? `Heard: ${esc(quiz.heard)}` : ""}</p>${quiz.micError ? `<p class="bad-text">${esc(quiz.micError)}</p>` : ""}<button class="linkish" id="typeInstead" type="button">Type it instead</button></div>` : ""}
      ${quiz.grade ? `<div class="feedback"><p class="${quiz.grade.correct ? "good-text" : "bad-text"}">${quiz.grade.correct ? "Correct" : "Not quite"}</p>${q.spoken && quiz.grade.given ? `<p class="muted" lang="ko">Heard: ${esc(quiz.grade.given)}</p>` : ""}<p class="prompt-row"><span class="ko" lang="ko">${esc(q.word.korean)}</span>${hear(q.word.korean, false)}<span class="muted">— ${esc(q.word.english)}</span></p>${q.word.notes ? `<p class="notes muted">${esc(q.word.notes)}</p>` : ""}<button class="solid" id="next" type="button" style="margin-top:0.6rem">${quiz.index + 1 >= quiz.questions.length ? "See score" : "Next"}</button></div>` : ""}
    </div>
  </section>`;
  main.querySelectorAll("[data-i]").forEach((button) => {
    button.onclick = () => grade(q.options[Number(button.dataset.i)]);
  });
  const form = $("#typeForm");
  if (form) form.onsubmit = (event) => { event.preventDefault(); grade($("#typed").value); };
  if ($("#replay")) $("#replay").onclick = () => speakKorean(q.word.korean);
  if ($("#micBtn")) $("#micBtn").onclick = () => beginMic(q);
  if ($("#typeInstead")) $("#typeInstead").onclick = () => { stopMic(); quiz.typeInstead = true; quiz.micError = ""; renderQuiz(); };
  if ($("#next")) $("#next").onclick = () => {
    stopMic();
    quiz.heard = "";
    quiz.micError = "";
    quiz.typeInstead = false;
    quiz.played = false;
    if (quiz.index + 1 >= quiz.questions.length) quiz.done = true;
    else { quiz.index += 1; quiz.grade = null; }
    renderQuiz();
  };
  if ($("#typed")) $("#typed").focus();
  if (q.listenOnly && !quiz.grade && !quiz.played) {
    quiz.played = true;
    setTimeout(() => speakKorean(q.word.korean), 250);
  }
}
function beginQuiz(pool, keep) {
  const dir = keep ? quiz.dir : ($("#dir")?.value || "ko-en");
  const mode = keep ? quiz.mode : ($("#mode")?.value || "all");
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
  const skills = ["meaning", "writing", "listening", "speaking"];
  const picked = shuffle(source).slice(0, Math.min(count, source.length));
  const questions = mode === "phrase"
    ? picked.map((item) => skillQuestion(item, "sentence", source))
    : mode === "all"
    ? shuffle(picked.map((item, i) => skillQuestion(item, coreReady(item) ? "sentence" : skills[i % 4], source)))
    : picked.map((item) => (mode === "speak" ? skillQuestion(item, "speaking", source) : directedQuestion(item, dir, mode, source)));
  stopMic();
  quiz = {
    dir, mode, index: 0, grade: null, done: false, correct: 0, misses: [],
    heard: "", listening: false, micError: "", typeInstead: false, played: false,
    breakdown: { meaning: { correct: 0, total: 0 }, writing: { correct: 0, total: 0 }, listening: { correct: 0, total: 0 }, speaking: { correct: 0, total: 0 }, sentence: { correct: 0, total: 0 } },
    questions,
  };
  renderQuiz();
}
function grade(given, spoken) {
  if (!quiz || quiz.grade) return;
  const q = quiz.questions[quiz.index];
  const lines = String(given).split("|").filter(Boolean);
  const correct = q.skill === "sentence"
    ? phraseMatch(q.word.korean, given)
    : spoken
      ? lines.some((line) => spokenMatch(q.answer, line))
      : matches(q.answer, given, q.answerKorean);
  quiz.grade = { correct, given: lines[0] || given };
  if (correct) quiz.correct += 1;
  else quiz.misses.push(q.word.id);
  const bucket = quiz.breakdown[q.skill];
  if (bucket) {
    bucket.total += 1;
    if (correct) bucket.correct += 1;
  }
  applyAnswer(q.word, correct, q.skill);
  save(true);
  stopMic();
  renderQuiz();
}
function finishSpeech(heard) {
  if (!quiz || quiz.grade || quiz.micSettled) return;
  const line = cleanHeard(heard);
  if (!line) {
    quiz.micSettled = true;
    quiz.listening = false;
    quiz.heard = "";
    quiz.micError = "I didn’t catch the word. Say it once, clearly, then tap the mic again.";
    renderQuiz();
    return;
  }
  quiz.heard = line;
  grade(line, true);
}
function hearKorean(q) {
  const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Ctor) return;
  try { micRec?.abort(); } catch { /* none yet */ }
  const rec = new Ctor();
  micRec = rec;
  rec.lang = "ko-KR";
  rec.continuous = true;
  rec.interimResults = true;
  rec.maxAlternatives = 5;
  quiz.alts = [];
  rec.onresult = (event) => {
    if (!quiz?.listening || quiz.grade) return;
    const result = event.results[event.results.length - 1];
    const alts = [];
    for (let i = 0; i < result.length; i += 1) alts.push(result[i]?.transcript || "");
    quiz.alts = alts;
    const shown = cleanHeard(alts[0]);
    if (shown) {
      quiz.heard = shown;
      const node = $("#heard");
      if (node) node.textContent = `Heard: ${shown}`;
    }
    const hit = alts.find((item) => spokenMatch(q.answer, item));
    if (hit && result.isFinal) finishSpeech(hit);
  };
  rec.onerror = () => {};
  rec.onend = () => {
    if (quiz?.listening && !quiz.grade && micRec === rec) {
      try { rec.start(); } catch { /* mic is busy with the recorder */ }
    }
  };
  try { rec.start(); } catch { micRec = null; }
}
function beginMic(q) {
  if (quiz.micBusy || quiz.grade) return;
  if (quiz.listening && !micCapture) return;
  if (quiz.listening && micCapture) {
    quiz.micBusy = true;
    const cap = micCapture;
    const samples = cap.samples.slice();
    const rate = cap.ctx.sampleRate || 48000;
    const cloud = (quiz.alts || []).slice();
    quiz.listening = false;
    if (micRec) {
      try { micRec.onend = null; micRec.stop(); } catch { /* already stopped */ }
      micRec = null;
    }
    releaseMic();
    const status = $("#micStatus");
    const button = $("#micBtn");
    if (button) button.classList.remove("live");
    const early = chooseHeard(q.answer, cloud);
    if (early && spokenMatch(q.answer, early)) {
      finishSpeech(early);
      quiz.micBusy = false;
      return;
    }
    const raw = concatFloat(samples);
    if (rmsOf(raw) < 0.006 && !early) {
      quiz.micSettled = true;
      quiz.micError = "No sound from " + (micLabel || "that microphone") + ". Speak while the bar moves, then tap again.";
      renderQuiz();
      quiz.micBusy = false;
      return;
    }
    if (early && rmsOf(raw) < 0.006) {
      finishSpeech(early);
      quiz.micBusy = false;
      return;
    }
    if (status) status.textContent = "Checking your Korean…";
    getTranscriber().then(async (transcriber) => {
      const once = peakNormalize(downsample(trimSilence(raw), rate));
      const gap = new Float32Array(1600);
      const url = wavUrl(concatFloat([once, gap, once]), 16000);
      try {
        const result = await transcriber(url, { language: "korean", task: "transcribe", return_timestamps: false });
        finishSpeech(chooseHeard(q.answer, [result?.text, ...cloud]));
      } finally {
        URL.revokeObjectURL(url);
      }
    }).catch((error) => {
      const fallback = chooseHeard(q.answer, cloud);
      if (fallback) finishSpeech(fallback);
      else {
        quiz.micSettled = true;
        quiz.micError = error?.message || "Couldn't check that. Type it instead.";
        renderQuiz();
      }
    }).finally(() => { quiz.micBusy = false; });
    return;
  }
  const deviceId = $("#micDevice")?.value || localStorage.getItem(MIC_PREF) || "";
  quiz.micSettled = false;
  quiz.micError = "";
  quiz.heard = "";
  quiz.alts = [];
  quiz.listening = true;
  const live = $("#micBtn");
  if (live) live.classList.add("live");
  const status = $("#micStatus");
  if (status) status.textContent = "Listening for Korean…";
  hearKorean(q);
  getTranscriber().catch(() => {});
  const audio = { echoCancellation: true, noiseSuppression: true, autoGainControl: true };
  if (deviceId) audio.deviceId = { exact: deviceId };
  navigator.mediaDevices.getUserMedia({ audio }).then(async (stream) => {
    if (!quiz?.listening) {
      stream.getTracks().forEach((track) => track.stop());
      return;
    }
    const ctx = new AudioContext();
    await ctx.resume();
    const source = ctx.createMediaStreamSource(stream);
    const processor = ctx.createScriptProcessor(4096, 1, 1);
    const mute = ctx.createGain();
    mute.gain.value = 0;
    const samples = [];
    processor.onaudioprocess = (event) => {
      const data = event.inputBuffer.getChannelData(0);
      samples.push(new Float32Array(data));
      let sum = 0;
      for (let i = 0; i < data.length; i += 1) sum += data[i] * data[i];
      const bar = $("#micLevel");
      if (bar) bar.style.width = `${Math.min(100, Math.round(Math.sqrt(sum / data.length) * 600))}%`;
    };
    source.connect(processor);
    processor.connect(mute);
    mute.connect(ctx.destination);
    const track = stream.getAudioTracks()[0];
    micLabel = track?.label || "Microphone";
    const chosen = track?.getSettings?.().deviceId || deviceId;
    if (chosen) localStorage.setItem(MIC_PREF, chosen);
    micCapture = { stream, ctx, source, processor, samples };
    if (status) status.textContent = "Say the word. It checks when it hears Korean.";
    listMics(chosen);
  }).catch((error) => {
    if (!micRec) {
      quiz.listening = false;
      quiz.micError = micErrorText(error);
      renderQuiz();
    }
  });
}

function wordsIn(set) {
  return set.wordIds.map((id) => state.words.find((item) => item.id === id)).filter(Boolean);
}
function renderSets() {
  if (cards) {
    const cardItem = cards.list[cards.index];
    main.innerHTML = `<section>
      <div class="card-top"><span class="muted">${cards.index + 1} / ${cards.list.length}</span><button class="quiet" id="exitCards" type="button">Exit</button></div>
      <div class="prompt-row">
        <button class="flip" id="flip" type="button" style="flex:1">
          <p class="prompt" lang="ko">${esc(cardItem.korean)}</p>
          ${cards.flipped ? `<p>${esc(cardItem.english)}</p>${cardItem.notes ? `<p class="notes muted">${esc(cardItem.notes)}</p>` : ""}` : `<p class="muted">Tap to reveal</p>`}
        </button>
        ${hear(cardItem.korean, false)}
      </div>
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
      applyAnswer(cardItem, correct, "meaning");
      save(true);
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
      save(true);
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
    save(true);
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
  <p class="muted">A word is mastered after 5 correct answers each in pronunciation, typing, and understanding, and then 5 correct answers in a phrase or sentence.</p>`;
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
const micSelect = $("#micDevice");
if (micSelect) {
  micSelect.onchange = async (event) => {
    stopMic();
    try {
      await claimMic(event.target.value);
      await listMics();
      if (quiz) {
        quiz.micPrimed = true;
        quiz.micError = "";
        quiz.micSettled = false;
      }
      notice(`Microphone set to ${micLabel}.`);
    } catch (error) {
      notice(micErrorText(error));
    }
  };
  listMics();
}
document.addEventListener("click", (event) => {
  const button = event.target.closest("[data-speak]");
  if (!button) return;
  event.preventDefault();
  speakKorean(button.dataset.speak);
});
$("#themeBtn").onclick = () => {
  state.theme = state.theme === "dark" ? "light" : "dark";
  save(true);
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
    save(true);
    notice(`Imported ${state.words.length} words.`);
    render();
  } catch {
    notice("Couldn’t read that JSON file.");
  }
};
try {
  if (localStorage.getItem(THEME_KEY) === "light") state.theme = "light";
} catch { /* ignore */ }
document.documentElement.classList.toggle("light", state.theme === "light");
render();
