/* =========================================================
   CUSTOMIZE ME — everything a person would want to edit
   (the Hindi word bank lives in words.js)
   ========================================================= */
/* the private bits (his number, the calendar key, the letter, the love-note verses) are NOT in this file —
   they live encrypted in vault.json and open only with the code Ojas gave her (see "the vault" below) */
let OJAS_PHONE = "";
const SEND_LABEL = 'SEND TO OJAS 💌';
const SEND_DONE_LABEL = 'SENT 💌 ✓';
const LOCK_LABEL = 'पक्का · LOCK IT IN';

/* auto-books straight onto Ojas’s real Google Calendar and checks for conflicts —
   backed by a Google Apps Script web app tied to his account, so no credentials
   ever reach this page or her browser. The same backend also answers "when’s our
   next date?" (the countdown) and emails Ojas when she finishes a Hindi round.
   Its address and key come out of the vault. */
let CAL_BACKEND_URL = "";
let CAL_SECRET = "";
const TOD_START_HOUR = { morning: 10, afternoon: 14, evening: 18, night: 20 };
const EVENT_DURATION_HOURS = 2;

/* Hindi class — words per round */
const DATE_ROUND_SIZE = 5;     // the short version inside the date path
const DAILY_ROUND_SIZE = 5;    // today's word + 4 more
const LEARN_ROUND_SIZE = 10;   // "I'm just here to learn Hindi"
const POINTS_PER_WORD = 10;
const SEASON_SHARE = 0.4;      // share of each round given to the current season's words
const REVIEW_STEPS = [1, 3, 7];  // a missed word returns after 1 day, then 3, then 7 more days of getting it right
const REVIEW_SHARE = 0.4;      // at most this share of a round is "review" (words she missed before)
const PHRASE_UNLOCK_WORDS = 20;  // phrases join the Hindi-only rounds once she has learned this many words
const LEARN_PHRASES = 2;       // phrases per Hindi-only round

/* the app starts completely fresh every time it's opened. If she leaves it open in the
   background and comes back after this long, it resets too (as if she'd closed it). */
const RESET_AFTER_HIDDEN_MS = 2 * 60 * 1000;

/* Voice notes from Ojas, unlocked at milestones. A note only appears once its recording
   exists at notes/<id>.m4a AND its id is listed in NOTES_READY. */
const NOTES = [
  { id:'first',    title:'Your first lesson',  need:{ rounds:1 } },
  { id:'streak3',  title:'3 days in a row',    need:{ streak:3 } },
  { id:'streak7',  title:'A whole week',       need:{ streak:7 } },
  { id:'words25',  title:'25 words',           need:{ words:25 } },
  { id:'words50',  title:'50 words',           need:{ words:50 } },
  { id:'streak30', title:'30 days in a row',   need:{ streak:30 } },
  { id:'allwords', title:'Every single word',  need:{ words:'all' } }
];
const NOTES_READY = [];

/* THE SECRET LETTER — its text lives in the vault (letter.lines: a plain string in `t` is a joining word;
   [‘shown text’, ‘word id’] is a word she has to learn). LETTER stays null until the vault opens. */
let LETTER = null;
let LETTER_VOICE = [];   /* ids of lines Ojas recorded; the audio is khat/<id>.enc, also in the vault */
const LETTER_WORDS_PER_ROUND = 2;   // how many not-yet-learned letter words each round brings in (3 in the long round)

/* Looks. index.html picks the theme by date (see the top of that file). */
const THEMES = {
  bollywood: { mqHi:'एक नई कहानी',   mqRm:'ek nayi kahani',                  tag:'EK NAYI KAHANI',      foot:'from Ojas, with love',     dateEmoji:'💌', season:'' },
  xmas:      { mqHi:'मेरी क्रिसमस',   mqRm:'merry christmas · ek nayi kahani', tag:'CHRISTMAS EDITION',   foot:'Merry Christmas, Choti',   dateEmoji:'🎁', season:'xmas' },
  newyear:   { mqHi:'नया साल मुबारक', mqRm:'naya saal mubarak · happy new year', tag:'NEW YEAR EDITION',  foot:'Happy New Year, Choti',    dateEmoji:'🥂', season:'' },
  valentine: { mqHi:'मेरी वैलेंटाइन',  mqRm:'meri valentine · my valentine',   tag:'VALENTINE’S EDITION', foot:'Happy Valentine’s, Choti', dateEmoji:'💌', season:'' }
};
const THEME = THEMES[document.documentElement.getAttribute('data-theme')] ? document.documentElement.getAttribute('data-theme') : 'bollywood';
const T = THEMES[THEME];
const SEASON = T.season;

/* the activities she can pick for the date. Each one has a line of the love note, but those lines are in the vault (love.verses) */
const CONFIG = {
  activities: [
    { id:"cook", em:"🍳", en:"Cooking together", hi:"खाना", rm:"khaana", text:"Cooking together" },
    { id:"cuddle", em:"🎬", en:"Cuddle & movie", hi:"फ़िल्म", rm:"film", text:"Cuddle & movie" },
    { id:"study", em:"📚", en:"Study date", hi:"किताब", rm:"kitaab", text:"Study date" },
    { id:"boulder", em:"🧗", en:"Bouldering", hi:"पहाड़", rm:"pahaad", text:"Bouldering" },
    { id:"football", em:"⚽", en:"Football", hi:"खेल", rm:"khel", text:"Football" },
    { id:"escape", em:"🔐", en:"Escape room", hi:"ताला", rm:"taala", text:"Escape room" }
  ]
};

/* screens */
const L = { MENU:0, ASK:1, CLASS:2, DATE:3, PLAN:4, FIN:5, RESULT:6, STREAK:7, NOTES:8, LETTER:9, DOORS:10, REPLY:11, SAY:12 };

/* ---------------- pixel pig (her favourite animal), dressed for the season ---------------- */
function drawPixels(svgEl, rows, palette){
  const w = rows[0].length, h = rows.length;
  svgEl.setAttribute('viewBox', `0 0 ${w} ${h}`);
  svgEl.innerHTML = '';
  const ns = 'http://www.w3.org/2000/svg';
  for(let y=0;y<h;y++){
    for(let x=0;x<w;x++){
      const c = rows[y][x];
      if(c === '.') continue;
      const rect = document.createElementNS(ns,'rect');
      rect.setAttribute('x', x); rect.setAttribute('y', y);
      rect.setAttribute('width', 1); rect.setAttribute('height', 1);
      rect.setAttribute('fill', palette[c]);
      svgEl.appendChild(rect);
    }
  }
}
const PAL = { k:'#24101a', d:'#b4435f', p:'#f7b1c1', r:'#d42a3c', w:'#ffffff', g:'#e6c260', y:'#a8862e', h:'#e8537a' };
const PIG_BODY = [
".kpppppkkkkkpppppk.",
".kpppppppppppppppk.",
".kppkkppppppkkpppk.",
".kppkkppppppkkpppk.",
".kppppkkkkkkkppppk.",
".kppppkpppppkppppk.",
".kppppkpdpdpkppppk.",
".kppppkkkkkkkppppk.",
"..kppppppppppppk...",
"...kkppppppppkk....",
"....kk.kkkk.kk.....",
"....kk......kk....."
];
const PIG_TOPS = {
  bollywood: [                       // plain ears
    ".kkkkk.......kkkkk.",
    "kppppk.......kppppk",
    "kppppkk.....kkppppk",
    "kpppppkk...kkpppppk" ],
  xmas: [                            // Santa hat
    "...........ww......",
    ".........rrww......",
    ".kkkkk..rrr..kkkkk.",
    "kppppk.rrrrr.kppppk",
    "kppppkrrrrrrrkppppk",
    "kpppppwwwwwwwpppppk" ],
  newyear: [                         // party hat
    ".........w.........",
    "........ggg........",
    ".kkkkk..gyg..kkkkk.",
    "kppppk.gygyg.kppppk",
    "kppppkgygygygkppppk",
    "kpppppyyyyyyypppppk" ],
  valentine: [                       // a heart above its head
    ".......hh.hh.......",
    ".......hhhhh.......",
    ".kkkkk..hhh..kkkkk.",
    "kppppk...h...kppppk",
    "kppppkk.....kkppppk",
    "kpppppkk...kkpppppk" ]
};
const PIG = PIG_TOPS[THEME].concat(PIG_BODY);

/* ---------------- elements + state ---------------- */
const $ = id => document.getElementById(id);
const yesBtn = $('yesBtn'), noBtn = $('noBtn'), evadeCounter = $('evadeCounter');
const askLevel = document.querySelector(`[data-level="${L.ASK}"]`);
const quizNext = $('quizNext');
const dateInput = $('dateInput'), dateNext = $('dateNext'), lockIn = $('lockIn');
const backBtn = $('backBtn'), nextBtn = $('nextBtn');

let mode = 'date';      // 'date' = the full story · 'daily' = today's word · 'learn' = just the Hindi class
let evadeCount = 0;
let selectedTod = null;
let selectedActs = new Set();
let customActivity = '';
let soundOn = false;
let achievementShown = false;
let calendarBooked = false;
let sayRecorder = null;   // the live recorder on the “say it” screen
let quiz = [];          // [{ id, opts:[ids], picked:null|index }]
let quizIndex = 0;
let knownAtStart = new Set();   // what she knew when this round began (to spot words that newly light up)
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* nothing about a single visit is saved. What IS kept: which words she's met, her streak,
   her progress, and which voice notes she's unlocked. Clear out older keys. */
try{ ['kahani_state_v2', 'kahani_state_v1', 'lovequest_state_v1'].forEach(k => localStorage.removeItem(k)); }catch(e){}

let toastTimer;
function showToast(text, ms=2600){
  const toast = $('toast');
  toast.textContent = text;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(()=> toast.classList.remove('show'), ms);
}

/* ---------------- small storage helpers ---------------- */
function readJSON(key, fallback){
  try{ const v = JSON.parse(localStorage.getItem(key)); return v == null ? fallback : v; }catch(e){ return fallback; }
}
function writeJSON(key, value){
  try{ localStorage.setItem(key, JSON.stringify(value)); }catch(e){}
}

/* ---------------- dates ---------------- */
const pad2 = n => String(n).padStart(2, '0');
function dayKey(d){ return `${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())}`; }
function today0(){ const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); }
function shiftDay(d, n){ return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
function dayNumber(d){ return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000); }
const HINDI_DAYS = ['रवि','सोम','मंगल','बुध','गुरु','शुक्र','शनि'];   // Sun … Sat

/* ---------------- the word bank ---------------- */
WORDS.forEach(w => { w.id = w.rm; w.kind = 'word'; });
const WORD_BY_ID = Object.fromEntries(WORDS.map(w => [w.rm, w]));
/* phrases (phrases.js) only contain entries that have a recording in phrases/<id>.m4a */
const PHRASES_ALL = (typeof PHRASES !== 'undefined' ? PHRASES : []).map(p => Object.assign({ kind:'phrase' }, p));
const PHRASE_BY_ID = Object.fromEntries(PHRASES_ALL.map(p => [p.id, p]));
const ITEM_BY_ID = Object.assign({}, WORD_BY_ID, PHRASE_BY_ID);
function itemAudio(it){ return it.kind === 'phrase' ? `phrases/${it.id}.m4a` : `audio/${it.rm}.m4a`; }
const SEEN_KEY = 'kahani_seen_v1';        // words met in the current cycle (resets when she's seen them all)

function shuffle(a){
  for(let i = a.length - 1; i > 0; i--){
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function seededOrder(list, seed){
  const a = list.slice();
  let s = seed >>> 0;
  const rnd = () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for(let i = a.length - 1; i > 0; i--){
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function loadSeen(){ return readJSON(SEEN_KEY, []).filter(id => WORD_BY_ID[id]); }
function saveSeen(list){ writeJSON(SEEN_KEY, list); }
function markSeen(id){ saveSeen([...new Set(loadSeen().concat(id))]); }

/* ---------------- progress (kept forever) ---------------- */
const STATS_KEY = 'kahani_stats_v1';
const stats = Object.assign({ rounds:0, learned:[], unlocked:[], heard:[], review:{} }, readJSON(STATS_KEY, {}));
if(!stats.review || typeof stats.review !== 'object') stats.review = {};
if(!stats.learned.length) stats.learned = loadSeen();          // carry over what she already knew
function saveStats(){ writeJSON(STATS_KEY, stats); }
function learnedCount(){ return stats.learned.filter(id => WORD_BY_ID[id]).length; }
function markLearned(id){ if(!stats.learned.includes(id)){ stats.learned.push(id); saveStats(); } }
function phrasesLearnedCount(){ return stats.learned.filter(id => PHRASE_BY_ID[id]).length; }

/* A missed word is due again tomorrow; each time she then gets it right it waits longer (3 days, 7 days),
   and after that it's considered learned for good. Missing it again starts over. */
function noteResult(id, right){
  const n = dayNumber(today0());
  const r = stats.review[id];
  if(!right){
    stats.review[id] = { due: n + REVIEW_STEPS[0], step: 0 };
  } else if(r){
    const step = r.step + 1;
    if(step >= REVIEW_STEPS.length) delete stats.review[id];
    else stats.review[id] = { due: n + REVIEW_STEPS[step], step };
  }
  saveStats();
}
function dueReviews(){
  const n = dayNumber(today0());
  return Object.entries(stats.review)
    .filter(([id, r]) => ITEM_BY_ID[id] && r && r.due <= n)
    .sort((a, b) => a[1].due - b[1].due)
    .map(([id]) => ITEM_BY_ID[id]);
}

/* ---------------- streak ---------------- */
const STREAK_KEY = 'kahani_streak_v1';
function loadStreak(){ return Object.assign({ days:[], best:0 }, readJSON(STREAK_KEY, {})); }
function streakInfo(){
  const s = loadStreak();
  const set = new Set(s.days);
  const t = today0();
  const doneToday = set.has(dayKey(t));
  let cur = doneToday ? t : shiftDay(t, -1);       // an unfinished today doesn't break it yet
  let count = 0;
  while(set.has(dayKey(cur))){ count++; cur = shiftDay(cur, -1); }
  return { count, doneToday, best: Math.max(s.best || 0, count), set };
}
function markToday(){
  const s = loadStreak();
  const k = dayKey(today0());
  if(!s.days.includes(k)) s.days.push(k);
  s.days = s.days.slice(-400);
  writeJSON(STREAK_KEY, s);
  const info = streakInfo();
  s.best = Math.max(s.best || 0, info.count);
  writeJSON(STREAK_KEY, s);
  return info;
}

/* ---------------- today's word ---------------- */
const GENERAL_ORDER = seededOrder(WORDS.filter(w => !w.season), 2026);
function todaysWord(){
  const n = dayNumber(today0());
  const seasonal = SEASON ? WORDS.filter(w => w.season === SEASON) : [];
  if(seasonal.length && n % 2 === 0){
    const order = seededOrder(seasonal, 7);
    return order[(n / 2) % order.length];
  }
  return GENERAL_ORDER[n % GENERAL_ORDER.length];
}

/* ---------------- rounds ---------------- */
/* A round = (optional) today's word, then words she missed before that are due for review, then (in the
   Hindi-only path, once unlocked) a couple of phrases, then new words she hasn't got right yet.
   Once she's been through the whole bank it starts over. */
function newRound(size, firstId){
  const exclude = new Set(firstId ? [firstId] : []);
  const due = dueReviews()
    .filter(it => it.id !== firstId && (mode === 'learn' || it.kind === 'word'))
    .slice(0, Math.floor(size * REVIEW_SHARE));
  due.forEach(it => exclude.add(it.id));

  let phrases = [];
  if(mode === 'learn' && PHRASES_ALL.length >= 6 && learnedCount() >= PHRASE_UNLOCK_WORDS){
    const left = PHRASES_ALL.filter(p => !exclude.has(p.id));
    const fresh = left.filter(p => !stats.learned.includes(p.id));
    const want = Math.max(0, LEARN_PHRASES - due.filter(it => it.kind === 'phrase').length);
    phrases = shuffle(fresh.length >= want ? fresh : left).slice(0, want);
    phrases.forEach(p => exclude.add(p.id));
  }

  let need = size - (firstId ? 1 : 0) - due.length - phrases.length;
  /* a couple of words from the secret letter, top line first (missed ones wait for their review day) */
  const letterPicks = letterWordIds()
    .filter(id => !stats.learned.includes(id) && !stats.review[id] && !exclude.has(id))
    .slice(0, Math.max(0, Math.min(size >= 10 ? LETTER_WORDS_PER_ROUND + 1 : LETTER_WORDS_PER_ROUND, need)));
  letterPicks.forEach(id => exclude.add(id));
  need -= letterPicks.length;
  knownAtStart = new Set(stats.learned);
  const pool = WORDS.filter(w => !exclude.has(w.rm));
  const seen = loadSeen();
  const fresh = pool.filter(w => !seen.includes(w.rm));
  let picked;
  if(fresh.length >= need){
    const seasonal = SEASON
      ? shuffle(fresh.filter(w => w.season === SEASON)).slice(0, Math.ceil(need * SEASON_SHARE))
      : [];
    const rest = shuffle(fresh.filter(w => !seasonal.includes(w))).slice(0, need - seasonal.length);
    picked = shuffle(seasonal.concat(rest));
  } else {
    const filler = shuffle(pool.filter(w => !fresh.includes(w))).slice(0, need - fresh.length);
    picked = shuffle(fresh.concat(filler));
    saveSeen([]);                       // new cycle begins
  }
  const dueIds = new Set(due.map(it => it.id));
  const items = shuffle(picked.concat(due, phrases, letterPicks.map(id => WORD_BY_ID[id])));
  if(firstId && WORD_BY_ID[firstId]) items.unshift(WORD_BY_ID[firstId]);
  quiz = items.map(it => {
    const sameKind = it.kind === 'phrase' ? PHRASES_ALL : WORDS;
    const others = shuffle(sameKind.filter(o => o.id !== it.id && o.en !== it.en)).slice(0, 2);
    return { id: it.id, kind: it.kind, review: dueIds.has(it.id), opts: shuffle([it, ...others]).map(o => o.id), picked: null };
  });
  quizIndex = 0;
  warmAudio();
}
function isRight(q){ return q.picked !== null && q.opts[q.picked] === q.id; }
function quizScore(){
  return quiz.reduce((s, q) => s + (isRight(q) ? POINTS_PER_WORD : 0), 0);
}

/* ---------------- audio: a real recording for every word (audio/<rm>.m4a) ---------------- */
let currentAudio = null;
function warmAudio(){
  quiz.forEach(q => { fetch(itemAudio(ITEM_BY_ID[q.id])).catch(()=>{}); });
}
function speakFallback(w, note){
  /* last resort only — the recordings are the real thing */
  if('speechSynthesis' in window){
    const u = new SpeechSynthesisUtterance(w.hi);
    u.lang = 'hi-IN'; u.rate = 0.75;
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
  } else if(note){
    note.textContent = 'couldn’t play audio — try again';
  }
}
function playSrc(src, btn, onFail){
  if(currentAudio){ currentAudio.pause(); currentAudio = null; }
  const a = new Audio(src);
  currentAudio = a;
  if(btn) btn.classList.add('playing');
  const done = () => { if(btn) btn.classList.remove('playing'); };
  a.addEventListener('ended', done);
  a.addEventListener('error', () => { done(); if(onFail) onFail(); });
  const p = a.play();
  if(p && p.catch) p.catch(() => { done(); if(onFail) onFail(); });
}
function playWord(w, btn, note){
  if(note) note.textContent = '';
  playSrc(itemAudio(w), btn, () => speakFallback(w, note));
}
$('qListen').addEventListener('click', () => {
  if(quiz[quizIndex]) playWord(ITEM_BY_ID[quiz[quizIndex].id], $('qListen'), $('qListenNote'));
});

/* sound effects: tiny synthesized blips, no external files */
let actx;
function blip(freq=660, dur=0.08, type='triangle'){
  if(!soundOn) return;
  actx = actx || new (window.AudioContext || window.webkitAudioContext)();
  const o = actx.createOscillator(), g = actx.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.value = 0.06;
  o.connect(g); g.connect(actx.destination);
  o.start();
  g.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + dur);
  o.stop(actx.currentTime + dur);
}

/* ---------------- navigation ---------------- */
function activeLevel(){ return Number(document.querySelector('.level.active').dataset.level); }

function canForward(n){
  if(n === L.ASK) return true;
  if(n === L.CLASS) return !quizNext.disabled;
  if(n === L.DATE) return !dateNext.disabled;
  if(n === L.PLAN) return !lockIn.disabled;
  return false;
}
function backTarget(n){
  if(n === L.ASK) return L.MENU;
  if(n === L.CLASS) return mode === 'date' ? L.ASK : L.MENU;
  if(n === L.DATE) return L.CLASS;
  if(n === L.PLAN) return L.DATE;
  if(n === L.RESULT || n === L.STREAK || n === L.NOTES || n === L.LETTER || n === L.DOORS || n === L.REPLY || n === L.SAY) return L.MENU;
  return null;                          // start screen and the finale have no "back"
}
function refreshRemote(){
  const n = activeLevel();
  backBtn.disabled = backTarget(n) === null;
  nextBtn.disabled = !canForward(n);
}
const CLASS_TAGS = { date:'ACT II — HINDI CLASS', learn:'HINDI CLASS', daily:'TODAY’S WORD + 4 MORE' };
function setLevel(n){
  if(n !== L.SAY) stopSayRecording();
  if(currentAudio){ currentAudio.pause(); currentAudio = null; }
  document.querySelectorAll('.level').forEach(el=>{
    el.classList.toggle('active', Number(el.dataset.level) === n);
  });
  /* progress pips only make sense on the date path (acts I–V) */
  const showPips = mode === 'date' && n >= L.ASK && n <= L.FIN;
  $('pips').classList.toggle('off', !showPips);
  document.querySelectorAll('.pip').forEach(p=>{
    p.classList.toggle('done', showPips && Number(p.dataset.pip) <= n - 1);
  });
  $('classTag').textContent = CLASS_TAGS[mode];
  if(n === L.MENU) refreshStart();
  refreshRemote();
  if(n === L.ASK) placeNo();
  if(window.__fitPoster) window.__fitPoster();
}
function goForward(){
  const n = activeLevel();
  if(!canForward(n)){ blip(180, 0.08, 'sawtooth'); return; }
  if(n === L.ASK) yesBtn.click();
  else if(n === L.CLASS) quizNext.click();
  else if(n === L.DATE) dateNext.click();
  else if(n === L.PLAN) lockIn.click();
}
function goBack(){
  const t = backTarget(activeLevel());
  if(t === null){ blip(180, 0.08, 'sawtooth'); return; }
  blip(320, 0.06);
  setLevel(t);
}
backBtn.addEventListener('click', goBack);
nextBtn.addEventListener('click', goForward);
document.addEventListener('keydown', (e)=>{
  const t = e.target;
  if(t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
  if(e.key === 'ArrowRight') goForward();
  else if(e.key === 'ArrowLeft') goBack();
});

/* ---------------- start screen ---------------- */
drawPixels($('pigSprite'), PIG, PAL);
drawPixels($('pigSprite2'), PIG, PAL);
$('mqHi').textContent = T.mqHi;
$('mqRm').textContent = T.mqRm;
$('startTag').textContent = T.tag;
$('footFestive').textContent = T.foot;
$('dateEmoji').textContent = T.dateEmoji;

function refreshStart(){
  const s = streakInfo();
  $('chipCount').textContent = s.count;
  $('chipText').textContent = s.count === 0 ? 'start a streak' : (s.count === 1 ? 'day streak' : 'day streak');
  $('streakChip').classList.toggle('lit', s.doneToday);
  const mini = $('weekMini');
  mini.innerHTML = '';
  for(let i = 6; i >= 0; i--){
    const d = shiftDay(today0(), -i);
    const dot = document.createElement('i');
    if(s.set.has(dayKey(d))) dot.classList.add('on');
    if(i === 0) dot.classList.add('today');
    mini.appendChild(dot);
  }
  const badge = $('dailyBadge');
  badge.classList.toggle('done', s.doneToday);
  badge.textContent = s.doneToday ? '✓ done' : (s.count > 0 ? 'keep 🔥' : 'start');
  refreshNotesLink();
  refreshLetterButton();
  refreshExtras();
}

function startDaily(){
  mode = 'daily';
  newRound(DAILY_ROUND_SIZE, todaysWord().rm);
  setLevel(L.CLASS);
  renderQuiz({ autoplay:true });
}
function startLearn(){
  mode = 'learn';
  newRound(LEARN_ROUND_SIZE);
  setLevel(L.CLASS);
  renderQuiz({ autoplay:true });
}
$('optDate').addEventListener('click', ()=>{
  blip(880, 0.12);
  mode = 'date';
  newRound(DATE_ROUND_SIZE);
  renderQuiz();
  setLevel(L.ASK);
});
$('optDaily').addEventListener('click', ()=>{
  blip(880, 0.12);
  if(streakInfo().doneToday){ mode = 'daily'; showStreak({}); setLevel(L.STREAK); }
  else startDaily();
});
$('optLearn').addEventListener('click', ()=>{ blip(880, 0.12); startLearn(); });
$('streakChip').addEventListener('click', ()=>{ blip(660, 0.08); showStreak({}); setLevel(L.STREAK); });

/* ---------------- countdown to the next date (read from Ojas's calendar) ---------------- */
function loadCountdown(){
  if(!window.fetch || !CAL_BACKEND_URL) return;
  const ctl = window.AbortController ? new AbortController() : null;
  const timer = ctl && setTimeout(() => ctl.abort(), 7000);
  const params = new URLSearchParams({ key: CAL_SECRET, action: 'next' });
  fetch(`${CAL_BACKEND_URL}?${params.toString()}`, { signal: ctl ? ctl.signal : undefined })
    .then(r => r.json())
    .then(j => {
      if(timer) clearTimeout(timer);
      if(!j || j.status !== 'ok' || !j.next) return;
      const start = new Date(j.next);
      if(isNaN(start)) return;
      const day0 = new Date(start.getFullYear(), start.getMonth(), start.getDate());
      const diff = Math.round((day0 - today0()) / 86400000);
      const time = start.toLocaleTimeString('en-US', { hour:'numeric', minute:'2-digit' }).replace(':00', '');
      const el = $('countdown');
      el.innerHTML = '';
      const hi = document.createElement('span'); hi.lang = 'hi'; hi.textContent = 'अगली डेट';
      const b = document.createElement('b');
      b.textContent = diff <= 0 ? `today, ${time}` : diff === 1 ? `tomorrow, ${time}` : `in ${diff} days`;
      el.append(hi, document.createTextNode(' · next date '), b, document.createTextNode(diff <= 0 ? ' 💕' : ''));
      el.hidden = false;
      if(window.__fitPoster) window.__fitPoster();
    })
    .catch(()=>{});
}

/* ---------------- Act I: the ask ---------------- */
function rectsOverlap(a, b, pad){
  return !(a.right + pad < b.left || a.left - pad > b.right || a.bottom + pad < b.top || a.top - pad > b.bottom);
}
function dodge(){
  if(reduceMotion) return;
  const hostRect = askLevel.getBoundingClientRect();
  const noW = noBtn.offsetWidth, noH = noBtn.offsetHeight;
  const padX = 14, safeBottom = 34;
  const toLocal = (r) => ({
    left: r.left - hostRect.left, right: r.right - hostRect.left,
    top: r.top - hostRect.top, bottom: r.bottom - hostRect.top
  });
  const yesLocal = toLocal(yesBtn.getBoundingClientRect());
  const headlineLocal = toLocal($('question').getBoundingClientRect());
  const askLocal = toLocal(askLevel.querySelector('.ask-row').getBoundingClientRect());
  const minY = Math.max(askLocal.top - 26, headlineLocal.bottom + 40);
  const maxX = Math.max(hostRect.width - noW - padX*2, 20);
  const maxY = Math.max(hostRect.height - noH - safeBottom - minY, 20);
  let x, y, tries = 0;
  do{
    x = padX + Math.random() * maxX;
    y = minY + Math.random() * maxY;
    tries++;
  } while(
    (rectsOverlap({left:x, right:x+noW, top:y, bottom:y+noH}, yesLocal, 14) ||
     rectsOverlap({left:x, right:x+noW, top:y, bottom:y+noH}, headlineLocal, 10))
    && tries < 40
  );
  noBtn.style.left = (x - askLocal.left) + 'px';
  noBtn.style.top = (y - askLocal.top) + 'px';
  evadeCount++;
  blip(300 + Math.random()*200, 0.06, 'triangle');
  evadeCounter.textContent = evadeCounterText(evadeCount);
  if(evadeCount === 15 && !achievementShown){
    achievementShown = true;
    showToast('🏆 SHABAASH — UNCATCHABLE');
    blip(1200, 0.15, 'square');
  }
}
function evadeCounterText(n){
  if(n < 3) return 'haan = yes · nahi = no';
  if(n < 10) return `“nahi” has dodged ${n} times`;
  if(n < 15) return `okay this is getting ridiculous (${n})`;
  return `“nahi” remains undefeated (${n} dodges)`;
}
noBtn.addEventListener('pointerenter', dodge);
noBtn.addEventListener('pointerdown', (e)=>{ e.preventDefault(); dodge(); });
noBtn.addEventListener('click', (e)=>{ e.preventDefault(); dodge(); });

function placeNo(){
  if(evadeCount > 0) return;
  const row = askLevel.querySelector('.ask-row');
  const rowRect = row.getBoundingClientRect();
  const yesRect = yesBtn.getBoundingClientRect();
  const noW = noBtn.offsetWidth || 56, noH = noBtn.offsetHeight || 44;
  const desiredLeft = yesRect.right - rowRect.left + 12;
  const maxLeft = rowRect.width - noW - 6;
  noBtn.style.left = Math.min(desiredLeft, Math.max(maxLeft, 6)) + 'px';
  noBtn.style.top = (yesRect.top - rowRect.top + (yesRect.height - noH) / 2) + 'px';
}
window.addEventListener('load', placeNo);
if(document.fonts && document.fonts.ready) document.fonts.ready.then(placeNo);

yesBtn.addEventListener('click', ()=>{
  blip(880, 0.12);
  setLevel(L.CLASS);
  renderQuiz({ autoplay:true });
});

/* ---------------- Hindi class ---------------- */
const qOpts = $('qOpts'), qFeedback = $('qFeedback');
const LISTEN_KEY = 'kahani_listen_v1';
let listenMode = readJSON(LISTEN_KEY, false) === true;

function pointsText(){
  return `PYAAR POINTS ♥ ${quizScore()} / ${quiz.length * POINTS_PER_WORD}`;
}
function setListenMode(on){
  listenMode = on;
  writeJSON(LISTEN_KEY, on);
  $('modeRead').classList.toggle('on', !on);  $('modeRead').setAttribute('aria-pressed', String(!on));
  $('modeListen').classList.toggle('on', on); $('modeListen').setAttribute('aria-pressed', String(on));
}
$('modeRead').addEventListener('click', ()=>{ blip(500, 0.05); setListenMode(false); renderQuiz(); });
$('modeListen').addEventListener('click', ()=>{ blip(500, 0.05); setListenMode(true); renderQuiz({ autoplay:true }); });

/* listening mode hides the word until she answers; the recording does the teaching */
function showWord(w, hidden){
  $('qWord').textContent = hidden ? '?' : w.hi;
  $('qWord').classList.toggle('hidden-word', hidden);
  $('qWord').classList.toggle('phrase', w.kind === 'phrase' && !hidden);
  $('qRoman').textContent = hidden ? 'listen, then pick' : w.rm;
}
function renderQuiz(opts){
  opts = opts || {};
  const q = quiz[quizIndex];
  const w = ITEM_BY_ID[q.id];
  if(currentAudio){ currentAudio.pause(); currentAudio = null; }
  $('qListen').classList.remove('playing');
  $('qListen').classList.toggle('big', listenMode);
  $('qListen').textContent = listenMode ? '🔊 play again' : '🔊 listen';
  $('qListenNote').textContent = '';
  const first = mode === 'daily' && quizIndex === 0;
  const kindLabel = q.kind === 'phrase' ? 'PHRASE' : 'WORD';
  $('qStep').innerHTML = '';
  $('qStep').append(document.createTextNode(`${kindLabel} ${quizIndex + 1} / ${quiz.length}`));
  if(first){
    const tag = document.createElement('span'); tag.lang = 'hi'; tag.textContent = ' · आज का शब्द';
    $('qStep').append(tag);
  }
  if(isNewLetterWord(q.id)){
    const lt = document.createElement('span'); lt.className = 'rev'; lt.textContent = ' · 💌 IN YOUR LETTER';
    $('qStep').append(lt);
  }
  if(q.review){
    const rv = document.createElement('span'); rv.className = 'rev'; rv.textContent = ' · ↻ REVIEW';
    $('qStep').append(rv);
  }
  showWord(w, listenMode && q.picked === null);
  qOpts.classList.toggle('phrase', q.kind === 'phrase');
  qOpts.innerHTML = '';
  q.opts.forEach((id, i)=>{
    const o = ITEM_BY_ID[id];
    const b = document.createElement('button');
    b.className = 'opt';
    b.dataset.i = i;
    const em = document.createElement('span');
    em.className = 'em'; em.setAttribute('aria-hidden', 'true'); em.textContent = o.e;
    const tx = document.createElement('span');
    tx.textContent = o.en;
    b.append(em, tx);
    qOpts.appendChild(b);
  });
  qFeedback.innerHTML = '';
  const last = quizIndex === quiz.length - 1;
  quizNext.textContent = !last ? (q.kind === 'phrase' || (quiz[quizIndex + 1] && quiz[quizIndex + 1].kind === 'phrase') ? 'अगला · NEXT →' : 'अगला शब्द · NEXT WORD →')
    : mode === 'learn' ? 'नतीजा · SEE HOW I DID →'
    : mode === 'daily' ? 'पूरा · FINISH 🔥'
    : 'आगे चलें · CONTINUE →';
  if(q.picked !== null) revealAnswer(q.picked);
  else quizNext.disabled = true;
  $('qPoints').textContent = pointsText();
  refreshRemote();
  if(opts.autoplay && listenMode && q.picked === null) playWord(w, $('qListen'), $('qListenNote'));
}
function revealAnswer(pickedIndex){
  const q = quiz[quizIndex];
  const w = ITEM_BY_ID[q.id];
  const answerIndex = q.opts.indexOf(q.id);
  const right = pickedIndex === answerIndex;
  showWord(w, false);
  qOpts.querySelectorAll('.opt').forEach((b, i)=>{
    b.disabled = true;
    if(i === answerIndex) b.classList.add('right');
    else if(i === pickedIndex) b.classList.add('wrong');
  });
  qFeedback.innerHTML = '';
  const hi = document.createElement('span');
  hi.className = 'hi'; hi.lang = 'hi';
  hi.textContent = right ? 'शाबाश!' : 'कोई बात नहीं';
  const line = document.createElement('span');
  const back = right ? '' : (q.kind === 'phrase' ? ' We\'ll try it again soon.' : ' It\'ll come back soon.');
  line.textContent = (right ? 'Shabaash, Choti — ' : 'Koi baat nahi (no worries) — ')
    + `${w.rm} means “${w.en}”.` + (w.after ? ' ' + w.after : '') + back
    + (right && isNewLetterWord(q.id) ? ' It just lit up in your letter 💌' : '');
  qFeedback.append(hi, line);
  quizNext.disabled = false;
}
qOpts.addEventListener('click', (e)=>{
  const btn = e.target.closest('.opt');
  const q = quiz[quizIndex];
  if(!btn || btn.disabled || q.picked !== null) return;
  const i = Number(btn.dataset.i);
  q.picked = i;
  const right = q.opts[i] === q.id;
  if(right){ if(WORD_BY_ID[q.id]) markSeen(q.id); markLearned(q.id); }
  noteResult(q.id, right);              // missed items come back tomorrow, then in 3 and 7 days
  blip(right ? 880 : 240, right ? 0.14 : 0.12, right ? 'triangle' : 'sawtooth');
  revealAnswer(i);
  $('qPoints').textContent = pointsText();
  refreshRemote();
});
quizNext.addEventListener('click', ()=>{
  blip(700, 0.08);
  if(quizIndex < quiz.length - 1){
    quizIndex++;
    renderQuiz({ autoplay:true });
    if(window.__fitPoster) window.__fitPoster();
  } else {
    finishRound();
  }
});

/* a round is done: count it toward the streak, check for voice notes, tell Ojas */
function finishRound(){
  const before = streakInfo();
  stats.rounds++;
  saveStats();
  const after = markToday();
  const fresh = checkNotes();
  reportRound(mode, after.count);
  const firstToday = !before.doneToday;

  if(mode === 'date'){
    setLevel(L.DATE);
    if(fresh.length) showToast('🎁 new voice note from Ojas');
    else if(firstToday) showToast(`🔥 ${after.count}-day streak`);
  } else if(mode === 'learn'){
    showResults(fresh.length > 0);
    setLevel(L.RESULT);
    if(firstToday) showToast(`🔥 ${after.count}-day streak`);
  } else {
    showStreak({ gift: fresh.length > 0, celebrate: firstToday });
    setLevel(L.STREAK);
    if(firstToday) launchConfetti();
  }
}
function reportRound(m, streak){
  if(!CAL_BACKEND_URL) return;
  const right = [], missed = [];
  quiz.forEach(q => {
    const w = ITEM_BY_ID[q.id];
    (isRight(q) ? right : missed).push(`${w.rm} (${w.en})`);
  });
  const params = new URLSearchParams({
    key: CAL_SECRET, action: 'progress', mode: m,
    score: String(quizScore() / POINTS_PER_WORD), total: String(quiz.length),
    streak: String(streak), learned: String(learnedCount()), bank: String(WORDS.length),
    right: right.join(' | '), missed: missed.join(' | ')
  });
  fetch(`${CAL_BACKEND_URL}?${params.toString()}`).catch(()=>{});
}

/* ---------------- learn-only path: results ---------------- */
function showResults(gift){
  const total = quiz.length * POINTS_PER_WORD;
  $('resScore').textContent = `${quizScore()} / ${total} pyaar points ♥`;
  $('resGift').hidden = !gift;
  setLetterNudge($('resLetter'));
  const list = $('resWords');
  list.innerHTML = '';
  quiz.forEach(q => {
    const w = ITEM_BY_ID[q.id];
    const li = document.createElement('li');
    li.className = (isRight(q) ? 'ok' : '') + (q.kind === 'phrase' ? ' phrase' : '');
    const hi = document.createElement('span'); hi.className = 'rh'; hi.lang = 'hi'; hi.textContent = w.hi;
    const rr = document.createElement('span'); rr.className = 'rr';
    rr.textContent = `${w.rm} · ${w.en}${isRight(q) ? ' ✓' : ''}`;
    li.append(hi, rr);
    list.appendChild(li);
  });
  $('resMet').textContent = `WORDS LEARNED · ${learnedCount()} / ${WORDS.length}` + (PHRASES_ALL.length ? ` · PHRASES ${phrasesLearnedCount()} / ${PHRASES_ALL.length}` : '');
}
$('learnAgain').addEventListener('click', ()=>{ blip(880, 0.12); startLearn(); });
$('learnHome').addEventListener('click', ()=>{ blip(320, 0.06); setLevel(L.MENU); });

/* ---------------- streak screen ---------------- */
function showStreak(o){
  o = o || {};
  const s = streakInfo();
  $('stCount').textContent = s.count;
  $('flameBig').classList.toggle('lit', s.doneToday);
  $('stLine').innerHTML = '';
  if(s.count === 0){
    $('stLine').textContent = 'no streak yet — today’s word starts one';
  } else {
    const hi = document.createElement('span'); hi.lang = 'hi'; hi.textContent = `लगातार ${s.count} दिन`;
    $('stLine').append(hi, document.createTextNode(` · ${s.count} day${s.count === 1 ? '' : 's'} in a row`));
  }
  const row = $('weekRow');
  row.innerHTML = '';
  for(let i = 6; i >= 0; i--){
    const d = shiftDay(today0(), -i);
    const li = document.createElement('li');
    if(s.set.has(dayKey(d))) li.classList.add('on');
    if(i === 0) li.classList.add('today');
    const dl = document.createElement('span'); dl.className = 'dl'; dl.lang = 'hi'; dl.textContent = HINDI_DAYS[d.getDay()];
    const dd = document.createElement('span'); dd.className = 'dd'; dd.textContent = '✓';
    li.append(dl, dd);
    row.appendChild(li);
  }
  const w = todaysWord();
  $('twHi').textContent = w.hi;
  $('twRm').textContent = s.doneToday ? `${w.rm} · ${w.en}` : w.rm;
  $('stGift').hidden = !o.gift;
  setLetterNudge($('stLetter'));
  $('stAction').innerHTML = '';
  const hi = document.createElement('span'); hi.lang = 'hi';
  hi.textContent = s.doneToday ? 'और सीखें' : 'आज का शब्द';
  $('stAction').append(hi, document.createTextNode(s.doneToday ? ' · ANOTHER ROUND' : ' · DO TODAY’S WORD'));
  $('stFine').textContent = s.doneToday
    ? (o.celebrate ? 'शाबाश! see you tomorrow to keep it going 🔥' : 'done for today — come back tomorrow 🔥')
    : (s.count > 0 ? 'do today’s word to keep your streak' : '');
  $('stFine').hidden = !$('stFine').textContent;
}
$('stAction').addEventListener('click', ()=>{
  blip(880, 0.12);
  if(streakInfo().doneToday) startLearn(); else startDaily();
});
$('twListen').addEventListener('click', ()=> playWord(todaysWord(), $('twListen'), null));
$('stHome').addEventListener('click', ()=>{ blip(320, 0.06); setLevel(L.MENU); });

/* ---------------- the secret letter ---------------- */
function letterWordIds(){
  if(!LETTER) return [];
  return [...new Set(LETTER.lines.flatMap(l => l.t.filter(Array.isArray).map(k => k[1])))].filter(id => WORD_BY_ID[id]);
}
function letterProgress(){
  if(!LETTER) return { have:0, total:0, done:false };
  const ids = letterWordIds();
  const have = ids.filter(id => stats.learned.includes(id)).length;
  return { have, total: ids.length, done: have === ids.length };
}
function lineOpen(line){ return !!LETTER && line.t.filter(Array.isArray).every(k => stats.learned.includes(k[1])); }
function isNewLetterWord(id){ return !knownAtStart.has(id) && letterWordIds().includes(id); }
function litThisRound(){ return quiz.filter(q => isNewLetterWord(q.id) && stats.learned.includes(q.id)).length; }
/* the "your letter changed" button shown after a round */
function setLetterNudge(btn){
  const n = litThisRound();
  btn.hidden = n === 0;
  btn.textContent = letterProgress().done
    ? '💌 your letter is ready — read it'
    : `💌 ${n} new word${n === 1 ? '' : 's'} lit up in your letter`;
}
function refreshLetterButton(){
  const p = letterProgress();
  const badge = $('letterBadge');
  if(!LETTER){
    badge.textContent = '🔒'; badge.classList.remove('done');
    $('letterSub').textContent = 'locked · tap to open it';
    $('optLetter').classList.remove('fresh');
    return;
  }
  badge.textContent = p.done ? 'open ♥' : `${p.have}/${p.total}`;
  badge.classList.toggle('done', p.done);
  $('letterSub').textContent = p.done ? 'you can read all of it now' : 'can you read it yet?';
  $('optLetter').classList.toggle('fresh', !stats.letterOpened);
}
function el(tag, cls, text){
  const n = document.createElement(tag);
  if(cls) n.className = cls;
  if(text !== undefined) n.textContent = text;
  return n;
}
function tapLetterWord(id, shown, btn){
  const w = WORD_BY_ID[id];
  $('letterHint').textContent = shown === w.hi ? `${w.hi} · ${w.rm} · ${w.en}` : `${shown} comes from ${w.hi} · ${w.rm} · ${w.en}`;
  playWord(w, btn, null);
}
function showLetter(){
  if(!LETTER){ openUnlock(); return; }
  const p = letterProgress();
  const seen = new Set(stats.letterSeen || []);
  const body = $('letterBody');
  body.innerHTML = '';
  const greet = el('p', 'k-greet', LETTER.greeting); greet.lang = 'hi';
  body.appendChild(greet);
  let reveals = 0;
  LETTER.lines.forEach(line => {
    const open = lineOpen(line);
    const box = el('div', 'k-line' + (open ? ' open' : ''));
    const hi = el('p', 'k-hi'); hi.lang = 'hi';
    line.t.forEach((tok, i) => {
      if(i) hi.appendChild(document.createTextNode(' '));
      if(Array.isArray(tok)){
        const [shown, id] = tok;
        const lit = stats.learned.includes(id);
        const b = el('button', 'k-word ' + (lit ? 'lit' : 'locked'), shown);
        b.type = 'button';
        if(lit) b.addEventListener('click', () => tapLetterWord(id, shown, b));
        else {
          b.setAttribute('aria-label', 'a word you have not learned yet');
          b.addEventListener('click', () => { blip(220, 0.08); $('letterHint').textContent = '🔒 you haven’t learned this one yet — it’s coming up in class'; });
        }
        hi.appendChild(b);
      } else {
        /* joining words stay blurred until the whole line opens */
        const s = el('span', open ? '' : 'k-veil', tok);
        if(!open) s.setAttribute('aria-hidden', 'true');
        hi.appendChild(s);
      }
    });
    box.appendChild(hi);
    if(open){
      box.append(el('p', 'k-rm', line.rm), el('p', 'k-en', line.en));
      if(LETTER_VOICE.includes(line.id)){
        const v = el('button', 'k-voice', '▶ hear Ojas say it');
        v.type = 'button';
        v.addEventListener('click', () => playLetterVoice(line.id, v));
        box.appendChild(v);
      }
      if(!seen.has(line.id)){ box.classList.add('reveal'); box.style.animationDelay = (0.35 + reveals * 0.45) + 's'; reveals++; seen.add(line.id); }
    }
    body.appendChild(box);
  });
  const firstFinish = p.done && !seen.has(LETTER.ps.id);
  if(p.done){
    const box = el('div', 'k-line open k-ps');
    const hi = el('p', 'k-hi', LETTER.ps.hi); hi.lang = 'hi';
    box.append(hi, el('p', 'k-rm', LETTER.ps.rm), el('p', 'k-en', LETTER.ps.en));
    if(LETTER_VOICE.includes(LETTER.ps.id)){
      const v = el('button', 'k-voice', '▶ hear Ojas say it');
      v.type = 'button';
      v.addEventListener('click', () => playLetterVoice(LETTER.ps.id, v));
      box.appendChild(v);
    }
    const sign = el('p', 'signoff', LETTER.signoff); sign.lang = 'hi';
    box.appendChild(sign);
    seen.add(LETTER.ps.id);
    body.appendChild(box);
  }
  $('letterCount').textContent = p.done ? 'all yours now ♥' : `${p.have} of ${p.total} words lit`;
  $('letterBar').style.width = Math.round(100 * p.have / p.total) + '%';
  $('letterHint').textContent = p.done ? 'tap any word to hear it'
    : p.have ? 'tap a glowing word to hear it' : 'every word you learn in class lights up here';
  $('letterLearn').hidden = p.done;
  $('letterReply').hidden = !p.done;
  $('letterReply').href = `sms:${OJAS_PHONE}&body=${encodeURIComponent(LETTER.textBack)}`;
  prefetchLetterVoice();
  stats.letterSeen = [...seen];
  stats.letterOpened = true;
  saveStats();
  body.scrollTop = 0;
  setLevel(L.LETTER);
  if(firstFinish){ launchConfetti(); showToast('💌 शाबाश, छोटी!', 3200); }
}
['optLetter', 'resLetter', 'stLetter'].forEach(id => $(id).addEventListener('click', () => { blip(880, 0.12); showLetter(); }));
$('letterLearn').addEventListener('click', ()=>{ blip(880, 0.12); startLearn(); });
$('letterHome').addEventListener('click', ()=>{ blip(320, 0.06); setLevel(L.MENU); });

/* ---------------- the vault: everything private, encrypted ----------------
   vault.json holds his number, the calendar key, the letter and the love-note verses; khat/<id>.enc holds his
   voice for the letter. Both are AES-GCM, with a key made from the code he gave her (PBKDF2). She types it once;
   the derived key is then kept on her phone. Anyone without the code sees only the Hindi class. */
let LOVE = null;   // { opening, closing, signoff, verses:{ activityId:{hi,rm,en} } }
let DOORS = [];    // the Christmas doors: [{ d, hi, rm, en }], one per December day
const VAULT_STORE = 'kahani_vault_key_v1';
const VAULT_SKIP = 'kahani_vault_skip';
const APPV = (document.querySelector('meta[name="app-version"]') || {}).content || '';
const vaultUrl = p => `${p}?v=${encodeURIComponent(APPV)}`;
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
let vaultKey = null, vaultBox = null;

function fetchVaultBox(){
  if(vaultBox) return Promise.resolve(vaultBox);
  return fetch(vaultUrl('vault.json')).then(r => { if(!r.ok) throw new Error('no vault'); return r.json(); }).then(b => (vaultBox = b));
}
function decryptVault(key, box){
  return crypto.subtle.decrypt({ name:'AES-GCM', iv: unb64(box.iv) }, key, unb64(box.data))
    .then(pt => JSON.parse(new TextDecoder().decode(pt)));
}
function applyVault(d, key){
  vaultKey = key;
  OJAS_PHONE = d.phone; CAL_BACKEND_URL = d.backend.url; CAL_SECRET = d.backend.secret;
  LETTER = d.letter; LETTER_VOICE = d.voice || []; LOVE = d.love; DOORS = d.doors || [];
  document.body.classList.remove('vault-pending', 'vault-locked');
  refreshStart();
  if(activeLevel() === L.MENU){ newRound(DATE_ROUND_SIZE); renderQuiz(); }   // so the letter's words can join the round
  loadCountdown();
  prefetchLetterVoice();
  if(window.__fitPoster) window.__fitPoster();
}
function lockedUI(offerSheet){
  document.body.classList.remove('vault-pending');
  document.body.classList.add('vault-locked');
  refreshStart();
  if(window.__fitPoster) window.__fitPoster();
  let skipped = false; try{ skipped = !!sessionStorage.getItem(VAULT_SKIP); }catch(e){}
  if(offerSheet && !skipped) openUnlock();
}
function bootVault(){
  document.body.classList.add('vault-pending');
  if(!(window.crypto && crypto.subtle && window.fetch)) return lockedUI(false);
  let jwk = null; try{ jwk = JSON.parse(localStorage.getItem(VAULT_STORE)); }catch(e){}
  if(!jwk) return lockedUI(true);
  fetchVaultBox()
    .then(box => crypto.subtle.importKey('jwk', jwk, { name:'AES-GCM' }, false, ['decrypt'])
      .then(key => decryptVault(key, box).then(d => applyVault(d, key)))
      .catch(() => { try{ localStorage.removeItem(VAULT_STORE); }catch(e){} lockedUI(true); }))   // the code changed: ask again
    .catch(() => lockedUI(false));   // offline: keep the saved key for next time
}
function unlockWithCode(code){
  return fetchVaultBox().then(box =>
    crypto.subtle.importKey('raw', new TextEncoder().encode(code.trim()), 'PBKDF2', false, ['deriveKey'])
      .then(base => crypto.subtle.deriveKey({ name:'PBKDF2', salt: unb64(box.salt), iterations: box.iter, hash:'SHA-256' },
                                            base, { name:'AES-GCM', length:256 }, true, ['decrypt']))
      .then(key => decryptVault(key, box).then(d => crypto.subtle.exportKey('jwk', key).then(jwk => {
        try{ localStorage.setItem(VAULT_STORE, JSON.stringify(jwk)); }catch(e){}
        applyVault(d, key);
      }))));
}

/* the "enter the code" card */
function openUnlock(){
  const sheet = $('vaultSheet');
  sheet.hidden = false;
  $('vaultErr').textContent = '';
  $('vaultCode').value = '';
  setTimeout(() => { try{ $('vaultCode').focus(); }catch(e){} }, 60);
}
function closeUnlock(){ $('vaultSheet').hidden = true; }
$('vaultForm').addEventListener('submit', e => {
  e.preventDefault();
  const code = $('vaultCode').value;
  if(!code.trim()) return;
  const go = $('vaultGo');
  go.disabled = true; go.textContent = 'opening…'; $('vaultErr').textContent = '';
  unlockWithCode(code)
    .then(() => { closeUnlock(); showToast('🔓 unlocked, Choti ♥', 3000); })
    .catch(err => {
      $('vaultErr').textContent = err && err.name === 'OperationError' ? 'that’s not it — try again' : 'couldn’t open it — check your connection';
      const card = $('vaultForm'); card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake');
      $('vaultCode').select();
    })
    .then(() => { go.disabled = false; go.textContent = 'UNLOCK'; });
});
$('vaultLater').addEventListener('click', () => {
  try{ sessionStorage.setItem(VAULT_SKIP, '1'); }catch(e){}
  closeUnlock();
});

/* his voice for the letter. Decrypted ahead of time so the tap can start playing at once (iPhones only
   let audio start straight from a tap). */
const letterVoiceUrls = {};
function decryptVoice(id){
  if(letterVoiceUrls[id]) return Promise.resolve(letterVoiceUrls[id]);
  return fetch(vaultUrl(`khat/${id}.enc`))
    .then(r => { if(!r.ok) throw new Error('missing'); return r.arrayBuffer(); })
    .then(buf => { const b = new Uint8Array(buf); return crypto.subtle.decrypt({ name:'AES-GCM', iv: b.slice(0, 12) }, vaultKey, b.slice(12)); })
    .then(pt => (letterVoiceUrls[id] = URL.createObjectURL(new Blob([pt], { type:'audio/mp4' }))));
}
function prefetchLetterVoice(){ if(vaultKey) LETTER_VOICE.forEach(id => decryptVoice(id).catch(() => {})); }
function playLetterVoice(id, btn){
  const fail = () => showToast('couldn’t play it — try again');
  if(letterVoiceUrls[id]) return playSrc(letterVoiceUrls[id], btn, fail);
  decryptVoice(id).then(u => playSrc(u, btn, fail)).catch(fail);
}

/* ---------------- the Christmas doors ----------------
   One door a day from 16 to 25 December, each a short note from him (the text is in the vault).
   Missed days stay openable. The doors leave the menu after the 27th, with the Christmas theme. */
function doorDay(){ const n = new Date(); return n.getMonth() === 11 ? n.getDate() : 0; }
function doorsInSeason(){ const d = doorDay(); return DOORS.length > 0 && d >= 16 && d <= 27; }
function openedDoors(){
  const y = new Date().getFullYear();
  if(!stats.doors || stats.doors.y !== y) stats.doors = { y, opened:[] };
  return stats.doors.opened;
}
function refreshExtras(){
  $('optDoors').hidden = !doorsInSeason();
  $('doorDot').hidden = !(doorsInSeason() && DOORS.some(x => x.d <= doorDay() && !openedDoors().includes(x.d)));
}
function renderDoorGrid(current){
  const grid = $('doorGrid');
  grid.innerHTML = '';
  DOORS.forEach(door => {
    const ready = door.d <= doorDay(), done = openedDoors().includes(door.d);
    const b = el('button', 'door ' + (done ? 'done' : ready ? 'ready' : 'shut') + (door.d === current ? ' current' : ''));
    b.type = 'button';
    b.append(el('b', '', String(door.d)), el('span', '', done ? '♥' : ready ? '🎁' : '🔒'));
    b.setAttribute('aria-label', `December ${door.d}` + (ready ? '' : ', not yet'));
    b.addEventListener('click', () => openDoor(door));
    grid.appendChild(b);
  });
}
function openDoor(door){
  const wait = door.d - doorDay();
  if(wait > 0){
    blip(220, 0.08);
    $('doorHint').textContent = wait === 1 ? 'that one opens tomorrow' : `that one opens in ${wait} days`;
    return;
  }
  const first = !openedDoors().includes(door.d);
  if(first){ openedDoors().push(door.d); saveStats(); }
  blip(880, 0.12);
  const card = $('doorCard');
  card.innerHTML = '';
  const hi = el('p', 'door-hi', door.hi); hi.lang = 'hi';
  card.append(hi, el('p', 'k-rm', door.rm), el('p', 'k-en', door.en));
  if(LETTER_VOICE.includes('door' + door.d)){
    const v = el('button', 'k-voice', '▶ hear Ojas say it');
    v.type = 'button';
    v.addEventListener('click', () => playLetterVoice('door' + door.d, v));
    card.appendChild(v);
  }
  card.hidden = false;
  $('doorHint').textContent = '';
  renderDoorGrid(door.d);
  if(first && door.d === 25) launchConfetti();
  if(window.__fitPoster) window.__fitPoster();
}
function showDoors(){
  $('doorCard').hidden = true;
  $('doorHint').textContent = 'a new one opens every day';
  renderDoorGrid();
  setLevel(L.DOORS);
}

/* ---------------- write to Ojas ----------------
   She builds a line from joining words plus every word she has learned, then texts it to him. */
const GLUE = [['मैं','main'], ['तुम','tum'], ['मुझे','mujhe'], ['तुम्हें','tumhe'], ['मेरा','mera'], ['मेरी','meri'],
  ['तुम्हारा','tumhaara'], ['तुम्हारी','tumhaari'], ['है','hai'], ['हूँ','hoon'], ['हो','ho'], ['बहुत','bahut'], ['भी','bhi'],
  ['और','aur'], ['के साथ','ke saath'], ['याद','yaad'], ['आती','aati'], ['पसंद','pasand'], ['चाहिए','chahiye'], ['कब','kab'], ['क्या','kya']]
  .map(([hi, rm]) => ({ hi, rm }));
const PATTERNS = [
  ['I miss you', ['मुझे','तुम्हारी','याद','आती','है']],
  ['I want …',   ['मुझे', null, 'चाहिए']],
  ['I like …',   ['मुझे', null, 'पसंद','है']],
  ['you are …',  ['तुम', null, 'हो']],
  ['I am …',     ['मैं', null, 'हूँ']]
];
let rpTokens = [];   // { hi, rm } or null for a gap still to fill
function renderReply(){
  const line = $('rpLine');
  line.innerHTML = '';
  if(!rpTokens.length) line.appendChild(el('span', 'rp-empty', 'tap words to write'));
  rpTokens.forEach((t, i) => {
    const b = el('button', 'rp-word' + (t ? '' : ' gap'), t ? t.hi : '___');
    b.type = 'button';
    b.setAttribute('aria-label', t ? `remove ${t.rm}` : 'gap: pick a word');
    b.addEventListener('click', () => { rpTokens.splice(i, 1); blip(320, 0.05); renderReply(); });
    line.appendChild(b);
  });
  const ready = rpTokens.length > 0 && rpTokens.every(Boolean);
  const hi = rpTokens.map(t => t ? t.hi : '___').join(' ');
  const rm = rpTokens.map(t => t ? t.rm : '___').join(' ');
  $('rpRm').textContent = rpTokens.length ? rm : '';
  const send = $('rpSend');
  send.classList.toggle('off', !ready);
  send.setAttribute('aria-disabled', String(!ready));
  send.href = ready ? `sms:${OJAS_PHONE}&body=${encodeURIComponent(`${hi}\n(${rm})`)}` : '#';
  if(window.__fitPoster) window.__fitPoster();
}
function addToken(t){
  const gap = rpTokens.indexOf(null);
  if(gap >= 0) rpTokens[gap] = t;
  else if(rpTokens.length < 14) rpTokens.push(t);
  blip(660, 0.05);
  renderReply();
}
function showReply(){
  rpTokens = [];
  const pats = $('rpPatterns');
  pats.innerHTML = '';
  PATTERNS.forEach(([label, parts]) => {
    const b = el('button', 'rp-pat', label);
    b.type = 'button';
    b.addEventListener('click', () => {
      rpTokens = parts.map(p => p && GLUE.find(g => g.hi === p));
      blip(880, 0.08);
      renderReply();
    });
    pats.appendChild(b);
  });
  const bank = $('rpBank');
  bank.innerHTML = '';
  const have = new Set(GLUE.map(g => g.hi));
  const mine = stats.learned.map(id => WORD_BY_ID[id]).filter(w => w && !have.has(w.hi));
  const tile = (t, cls) => {
    const b = el('button', 'rp-tile ' + cls, t.hi);
    b.type = 'button';
    b.title = t.rm;
    b.appendChild(el('small', '', t.rm));
    b.addEventListener('click', () => addToken({ hi: t.hi, rm: t.rm }));
    bank.appendChild(b);
  };
  mine.forEach(w => tile(w, 'mine'));
  GLUE.forEach(g => tile(g, 'glue'));
  renderReply();
  setLevel(L.REPLY);
}
$('rpSend').addEventListener('click', e => {
  if(e.currentTarget.classList.contains('off')){ e.preventDefault(); blip(180, 0.08, 'sawtooth'); showToast(rpTokens.length ? 'fill the gap first' : 'write something first'); }
});
$('rpClear').addEventListener('click', () => { rpTokens = []; blip(320, 0.05); renderReply(); });

/* ---------------- say it like Ojas ----------------
   She records herself and plays it next to his recording. The recording is only held in memory:
   it is never saved or sent anywhere. */
let sayWords = [], sayIndex = 0, sayUrl = null, sayTimer = null, sayStarting = false;
const SAY_MAX_MS = 4000;
function sayWord(){ return sayWords[sayIndex]; }
function dropTake(){
  if(sayUrl){ URL.revokeObjectURL(sayUrl); sayUrl = null; }
  $('sayPlay').disabled = true;
}
function renderSay(){
  const w = sayWord();
  $('sayHi').textContent = w.hi;
  $('sayRm').textContent = w.rm;
  $('sayEn').textContent = w.en;
  $('sayNote').textContent = 'listen, then record yourself';
  dropTake();
}
function showSay(){
  const learned = stats.learned.map(id => WORD_BY_ID[id]).filter(Boolean);
  const base = learned.length >= 5 ? learned : [...new Set(learned.concat(WORDS.slice(0, 10)))];
  sayWords = shuffle(base.slice());
  sayIndex = 0;
  setLevel(L.SAY);
  renderSay();
}
function stopSayRecording(){
  if(sayRecorder && sayRecorder.state === 'recording'){ sayRecorder.discard = true; sayRecorder.stop(); }
}
function toggleSayRecording(){
  if(sayRecorder && sayRecorder.state === 'recording'){ sayRecorder.stop(); return; }
  if(sayStarting) return;
  const note = $('sayNote');
  if(!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder)){ note.textContent = 'this phone can’t record here'; return; }
  if(currentAudio){ currentAudio.pause(); currentAudio = null; }
  sayStarting = true;
  const word = sayWord();
  navigator.mediaDevices.getUserMedia({ audio:true }).then(stream => {
    const release = () => stream.getTracks().forEach(t => t.stop());
    if(activeLevel() !== L.SAY || sayWord() !== word){ release(); return; }
    const rec = new MediaRecorder(stream), chunks = [];
    rec.ondataavailable = e => { if(e.data.size) chunks.push(e.data); };
    rec.onstop = () => {
      release();
      clearTimeout(sayTimer);
      $('sayRec').textContent = '🎙️ record me';
      $('sayRec').classList.remove('live');
      if(rec.discard) return;
      dropTake();
      sayUrl = URL.createObjectURL(new Blob(chunks, { type: rec.mimeType }));
      $('sayPlay').disabled = false;
      note.textContent = 'now compare: hear Ojas, then play yourself';
    };
    sayRecorder = rec;
    rec.start();
    $('sayRec').textContent = '⏹ stop';
    $('sayRec').classList.add('live');
    note.textContent = 'recording… say it now';
    sayTimer = setTimeout(() => { if(rec.state === 'recording') rec.stop(); }, SAY_MAX_MS);
  }).catch(() => { note.textContent = 'couldn’t use the microphone — allow it and try again'; })
    .then(() => { sayStarting = false; });
}
$('sayHear').addEventListener('click', () => { stopSayRecording(); playWord(sayWord(), $('sayHear'), $('sayNote')); });
$('sayRec').addEventListener('click', toggleSayRecording);
$('sayPlay').addEventListener('click', () => { if(sayUrl) playSrc(sayUrl, $('sayPlay'), () => showToast('couldn’t play it — record again')); });
$('sayNext').addEventListener('click', () => { blip(660, 0.06); stopSayRecording(); sayIndex = (sayIndex + 1) % sayWords.length; renderSay(); });

[['optDoors', showDoors], ['optReply', showReply], ['optSay', showSay]].forEach(([id, go]) => $(id).addEventListener('click', () => { blip(880, 0.12); go(); }));
['doorHome', 'rpHome', 'sayHome'].forEach(id => $(id).addEventListener('click', () => { blip(320, 0.06); setLevel(L.MENU); }));

/* ---------------- voice notes from Ojas ---------------- */
function readyNotes(){ return NOTES.filter(n => NOTES_READY.includes(n.id)); }
function noteProgress(n, s){
  if(n.need.rounds) return { have: stats.rounds, need: n.need.rounds, unit: 'lesson' };
  if(n.need.streak) return { have: s.best, need: n.need.streak, unit: 'day streak' };
  const need = n.need.words === 'all' ? WORDS.length : n.need.words;
  return { have: learnedCount(), need, unit: 'words' };
}
/* unlock anything newly earned; returns the notes that just unlocked */
function checkNotes(){
  const s = streakInfo();
  const fresh = [];
  readyNotes().forEach(n => {
    const p = noteProgress(n, s);
    if(!stats.unlocked.includes(n.id) && p.have >= p.need){ stats.unlocked.push(n.id); fresh.push(n); }
  });
  if(fresh.length) saveStats();
  return fresh;
}
function refreshNotesLink(){
  const ready = readyNotes();
  const link = $('notesLink');
  link.hidden = ready.length === 0;
  const unheard = stats.unlocked.filter(id => NOTES_READY.includes(id) && !stats.heard.includes(id)).length;
  link.classList.toggle('new', unheard > 0);
  link.textContent = unheard > 0 ? `🎧 notes from Ojas · ${unheard} new` : '🎧 notes from Ojas';
}
function renderNotes(){
  const s = streakInfo();
  const list = $('notesList');
  list.innerHTML = '';
  readyNotes().forEach(n => {
    const open = stats.unlocked.includes(n.id);
    const p = noteProgress(n, s);
    const li = document.createElement('li');
    if(!open) li.classList.add('locked');
    const text = document.createElement('div'); text.className = 'nt';
    const b = document.createElement('b'); b.textContent = n.title;
    const small = document.createElement('small');
    if(open){
      small.textContent = stats.heard.includes(n.id) ? 'heard ✓ — play it again any time' : 'new — tap to listen';
      text.append(b, small);
      const btn = document.createElement('button');
      btn.className = 'note-play'; btn.setAttribute('aria-label', `Play: ${n.title}`); btn.textContent = '▶';
      btn.addEventListener('click', () => {
        playSrc(`notes/${n.id}.m4a`, null, () => showToast('couldn’t play that one'));
        if(!stats.heard.includes(n.id)){ stats.heard.push(n.id); saveStats(); }
        small.textContent = 'heard ✓ — play it again any time';
      });
      li.append(btn, text);
    } else {
      small.textContent = `${Math.min(p.have, p.need)} / ${p.need} ${p.unit}`;
      const bar = document.createElement('div'); bar.className = 'bar';
      const fill = document.createElement('i'); fill.style.width = Math.min(100, p.have / p.need * 100) + '%';
      bar.appendChild(fill);
      text.append(b, small, bar);
      const lock = document.createElement('span'); lock.className = 'note-lock'; lock.textContent = '🔒';
      li.append(lock, text);
    }
    list.appendChild(li);
  });
}
function openNotes(){ blip(880, 0.12); renderNotes(); setLevel(L.NOTES); }
$('notesLink').addEventListener('click', openNotes);
$('resGift').addEventListener('click', openNotes);
$('stGift').addEventListener('click', openNotes);
$('notesHome').addEventListener('click', ()=>{ blip(320, 0.06); setLevel(L.MENU); });

/* ---------------- Act III: the date ---------------- */
const today = new Date();
dateInput.min = `${today.getFullYear()}-${pad2(today.getMonth()+1)}-${pad2(today.getDate())}`;

function refreshDateNext(){
  dateNext.disabled = !(dateInput.value && selectedTod);
  refreshRemote();
}
dateInput.addEventListener('change', refreshDateNext);
$('todChips').addEventListener('click', (e)=>{
  const chip = e.target.closest('.chip');
  if(!chip) return;
  document.querySelectorAll('#todChips .chip').forEach(c=>c.classList.remove('sel'));
  chip.classList.add('sel');
  selectedTod = chip.dataset.tod;
  blip(500, 0.05);
  refreshDateNext();
});
dateNext.addEventListener('click', ()=>{
  blip(700, 0.08);
  setLevel(L.PLAN);
});

/* ---------------- Act IV: the plan ---------------- */
const grid = $('activityGrid');
CONFIG.activities.forEach(act=>{
  const btn = document.createElement('button');
  btn.className = 'pill';
  btn.dataset.id = act.id;
  const em = document.createElement('span');
  em.className = 'em'; em.setAttribute('aria-hidden', 'true'); em.textContent = act.em;
  const en = document.createElement('span');
  en.className = 'en'; en.textContent = act.en;
  const tag = document.createElement('span');
  tag.className = 'tag'; tag.textContent = `${act.hi} · ${act.rm}`;
  btn.append(em, en, tag);
  grid.appendChild(btn);
});
function refreshLockIn(){
  lockIn.disabled = selectedActs.size === 0 && customActivity.trim() === '';
  refreshRemote();
}
grid.addEventListener('click', (e)=>{
  const pill = e.target.closest('.pill');
  if(!pill) return;
  pill.classList.toggle('sel');
  const id = pill.dataset.id;
  selectedActs.has(id) ? selectedActs.delete(id) : selectedActs.add(id);
  blip(selectedActs.has(id) ? 620 : 260, 0.05);
  refreshLockIn();
});
$('customActivity').addEventListener('input', (e)=>{
  customActivity = e.target.value;
  refreshLockIn();
});
lockIn.addEventListener('click', ()=>{
  blip(988, 0.15);
  lockIn.disabled = true;
  lockIn.textContent = 'CHECKING OJAS’S CALENDAR…';
  bookOnOjasCalendar()
    .then(res => {
      lockIn.textContent = LOCK_LABEL;
      refreshLockIn();
      if (res.status === 'conflict') {
        showConflictModal(res.conflicts);
        return;
      }
      calendarBooked = (res.status === 'ok');
      buildNote();
      setLevel(L.FIN);
      launchConfetti();
    })
    .catch(() => {
      lockIn.textContent = LOCK_LABEL;
      refreshLockIn();
      calendarBooked = false;
      buildNote();
      setLevel(L.FIN);
      launchConfetti();
    });
});

function showConflictModal(conflicts){
  blip(220, 0.2, 'sawtooth');
  const names = (conflicts && conflicts.length) ? conflicts.join(', ') : 'something else';
  $('conflictMsg').textContent =
    `Ojas already has "${names}" booked around then. Pick a different time?`;
  $('conflictModal').classList.add('show');
}
$('conflictBack').addEventListener('click', ()=>{
  $('conflictModal').classList.remove('show');
  setLevel(L.DATE);
});

/* ---------------- Act V: the note ---------------- */
function makeVerse(v){
  const wrap = document.createElement('div');
  wrap.className = 'verse';
  const hi = document.createElement('p'); hi.className = 'vh'; hi.lang = 'hi'; hi.textContent = v.hi;
  const rm = document.createElement('p'); rm.className = 'vr'; rm.textContent = v.rm;
  const en = document.createElement('p'); en.className = 've'; en.textContent = v.en;
  wrap.append(hi, rm, en);
  return wrap;
}

function buildNote(){
  const sendBtn = $('sendToOjas');
  sendBtn.textContent = SEND_LABEL;
  sendBtn.classList.remove('done');

  const calStatus = $('calStatus');
  calStatus.textContent = calendarBooked
    ? '📅 already on Ojas’s calendar'
    : '⚠️ couldn’t reach the calendar — text him just in case';
  calStatus.classList.toggle('warn', !calendarBooked);

  const body = $('noteBody');
  body.innerHTML = '';
  if(LOVE) body.appendChild(makeVerse(LOVE.opening));
  CONFIG.activities.filter(a => selectedActs.has(a.id)).forEach(a => { if(LOVE && LOVE.verses[a.id]) body.appendChild(makeVerse(LOVE.verses[a.id])); });
  const custom = customActivity.trim();
  if(custom){
    body.appendChild(makeVerse({
      hi: `और तुम्हारा चुना हुआ “${custom}” — वो भी मंज़ूर है।`,
      rm: `Aur tumhaara chuna hua “${custom}” — woh bhi manzoor hai.`,
      en: `And what you picked — “${custom}” — works for me too.`
    }));
  }
  if(LOVE) body.appendChild(makeVerse(LOVE.closing));

  if(quiz.length && quiz.every(q => q.picked !== null)){
    const stamp = document.createElement('div');
    stamp.className = 'stamp';
    stamp.textContent = pointsText();
    body.appendChild(stamp);
  }
  const sign = document.createElement('div');
  sign.className = 'signoff'; sign.lang = 'hi';
  sign.textContent = LOVE ? LOVE.signoff : '';
  body.appendChild(sign);
  body.scrollTop = 0;
  buildSendLink();
  updateScrollCue();
}

function updateScrollCue(){
  const body = $('noteBody');
  const more = body.scrollHeight - body.clientHeight - body.scrollTop > 8;
  $('scrollCue').classList.toggle('show', more);
}
$('noteBody').addEventListener('scroll', updateScrollCue);

function formatDateNice(value){
  if(!value) return '';
  const [y,m,d] = value.split('-').map(Number);
  return new Date(y, m-1, d).toLocaleDateString('en-US', { month:'short', day:'numeric' });
}

function getPickSummary(){
  const dateStr = formatDateNice(dateInput.value) || 'no date yet';
  const todStr = selectedTod ? selectedTod[0].toUpperCase() + selectedTod.slice(1) : '';
  const presetLabels = CONFIG.activities.filter(a => selectedActs.has(a.id)).map(a => a.text);
  const custom = customActivity.trim();
  const actsStr = [...presetLabels, ...(custom ? [custom] : [])].join(', ') || 'no plans yet';
  return { dateStr, todStr, actsStr };
}

function buildSendLink(){
  const { dateStr, todStr, actsStr } = getPickSummary();
  const message = `Pakka! 💌 ${dateStr}${todStr ? ', ' + todStr : ''} — ${actsStr} — Choti ♥`;
  const link = $('sendToOjas');
  link.href = `sms:${OJAS_PHONE}&body=${encodeURIComponent(message)}`;
  link.dataset.message = message;
}

function bookOnOjasCalendar(){
  if(!CAL_BACKEND_URL) return Promise.reject(new Error('locked'));
  const { actsStr } = getPickSummary();
  const startHour = TOD_START_HOUR[selectedTod] ?? 18;
  const params = new URLSearchParams({
    key: CAL_SECRET,
    date: dateInput.value,
    startHour: String(startHour),
    duration: String(EVENT_DURATION_HOURS),
    details: actsStr
  });
  return fetch(`${CAL_BACKEND_URL}?${params.toString()}`).then(r => r.json());
}

const IS_DESKTOP_NON_APPLE = /Windows NT|Linux/.test(navigator.userAgent) && !/Android/.test(navigator.userAgent);

$('sendToOjas').addEventListener('click', (e)=>{
  blip(988, 0.1);
  const btn = e.currentTarget;
  if(IS_DESKTOP_NON_APPLE){
    e.preventDefault();
    const text = btn.dataset.message || '';
    if(navigator.clipboard && text){
      navigator.clipboard.writeText(text).then(()=>{
        btn.textContent = 'COPIED — PASTE INTO MESSAGES 📋';
        btn.classList.add('done');
      });
    }
    return;
  }
  btn.textContent = SEND_DONE_LABEL;
  btn.classList.add('done');
});

/* "play again" = a completely fresh start */
$('replay').addEventListener('click', ()=> location.reload());

/* ---------------- fresh start every time she opens it ---------------- */
window.addEventListener('pageshow', (e)=>{ if(e.persisted) location.reload(); });
let hiddenAt = null;
document.addEventListener('visibilitychange', ()=>{
  if(document.hidden){ hiddenAt = Date.now(); }
  else {
    /* every time the app comes back to the front, make sure it's the latest version */
    if(window.__checkForUpdate) window.__checkForUpdate();
    if(hiddenAt !== null){
      const away = Date.now() - hiddenAt;
      hiddenAt = null;
      if(away > RESET_AFTER_HIDDEN_MS) location.reload();
    }
  }
});

/* ---------------- confetti, in the season's colours ---------------- */
const CONFETTI = {
  bollywood: { glyphs:['✿','♥','✿'], colors:['#f0b429','#b83a57','#d98a1c'] },
  xmas:      { glyphs:['✦','♥','❄︎'], colors:['#e9b949','#cf3445','#2c7a52'] },
  newyear:   { glyphs:['✦','★','✧'], colors:['#e6c260','#f5e3a6','#ffffff'] },
  valentine: { glyphs:['♥','♥','✦'], colors:['#e8537a','#ff9db2','#f2a9b8'] }
};
function launchConfetti(){
  const screen = $('screen');
  const count = reduceMotion ? 6 : 22;
  const { glyphs, colors } = CONFETTI[THEME];
  for(let i=0;i<count;i++){
    const h = document.createElement('div');
    h.textContent = glyphs[i % glyphs.length];
    h.style.cssText = `position:absolute; left:${Math.random()*100}%; top:-10px; font-size:${9+Math.random()*10}px; color:${colors[i % colors.length]}; z-index:7; pointer-events:none;`;
    screen.appendChild(h);
    const dur = reduceMotion ? 0 : 1500 + Math.random()*1300;
    h.animate([
      { transform:'translateY(0) rotate(0deg)', opacity:1 },
      { transform:`translateY(${420+Math.random()*60}px) rotate(${Math.random()>0.5?360:-360}deg)`, opacity:0.9 }
    ], { duration: dur || 1, easing:'ease-in', fill:'forwards' });
    setTimeout(()=>h.remove(), dur + 100);
  }
}

/* ---------------- sound toggle (effects only — the Listen button always works) ---------------- */
$('soundToggle').addEventListener('click', (e)=>{
  soundOn = !soundOn;
  e.currentTarget.textContent = soundOn ? '♪ on' : '♪ off';
  e.currentTarget.setAttribute('aria-pressed', String(soundOn));
  if(soundOn) blip(660, 0.08);
});

/* ---------------- background: snow, sparkle, hearts or petals ---------------- */
(function ambient(){
  if(reduceMotion) return;
  const host = $('ambient');
  const fallDots = (n, colors, minS, maxS, speed) => {
    for(let i=0;i<n;i++){
      const s = document.createElement('span');
      s.className = 'dot';
      const size = minS + Math.random()*(maxS - minS);
      s.style.width = s.style.height = size.toFixed(1) + 'px';
      s.style.left = Math.random()*100 + '%';
      s.style.setProperty('--c', colors[i % colors.length]);
      s.style.setProperty('--dx', (Math.random()*90-45)+'px');
      s.style.setProperty('--o', (0.35 + Math.random()*0.55).toFixed(2));
      s.style.animationDuration = (speed + Math.random()*13) + 's';
      s.style.animationDelay = (-Math.random()*20) + 's';   // negative = already mid-fall on load
      host.appendChild(s);
    }
  };
  const riseGlyphs = (n, glyphs, colors) => {
    for(let i=0;i<n;i++){
      const s = document.createElement('span');
      s.className = 'glyph';
      s.textContent = glyphs[Math.floor(Math.random()*glyphs.length)];
      s.style.left = Math.random()*100 + '%';
      if(colors) s.style.setProperty('--c', colors[i % colors.length]);
      s.style.setProperty('--dx', (Math.random()*80-40)+'px');
      s.style.animationDuration = (14 + Math.random()*14) + 's';
      s.style.animationDelay = (-Math.random()*14) + 's';
      s.style.fontSize = (10 + Math.random()*10) + 'px';
      host.appendChild(s);
    }
  };
  if(THEME === 'xmas') fallDots(34, ['#ffffff'], 2, 7, 9);
  else if(THEME === 'newyear') fallDots(30, ['#f5e3a6', '#ffffff', '#e6c260'], 1.5, 4, 12);
  else if(THEME === 'valentine') riseGlyphs(16, ['♥', '♥', '·'], ['#ff9db2', '#f2a9b8', '#ffd9e0']);
  else riseGlyphs(14, ['✿', '·', '♥', '✿']);
})();

/* ---------------- boot: always the start screen ---------------- */
setListenMode(listenMode);
checkNotes();
newRound(DATE_ROUND_SIZE);
renderQuiz();
refreshLockIn();
setLevel(L.MENU);
bootVault();

/* ---------------- scale the poster to always fit the viewport ---------------- */
(function fitToScreen(){
  const el = document.querySelector('.poster');
  const MARGIN = 28;
  function fit(){
    el.style.transform = 'none';
    el.style.marginTop = el.style.marginBottom = '';
    const vw = (window.visualViewport ? window.visualViewport.width : window.innerWidth);
    const vh = (window.visualViewport ? window.visualViewport.height : window.innerHeight);
    const footerH = document.querySelector('footer').offsetHeight + 16;
    const rect = el.getBoundingClientRect();
    const scale = Math.min(1, (vw - MARGIN) / rect.width, (vh - MARGIN - footerH) / rect.height);
    el.style.transform = scale < 1 ? `scale(${scale})` : 'none';
    /* a scaled element still takes up its full-size space — pull the slack back in so the footer stays on screen */
    if(scale < 1){
      const slack = -(rect.height * (1 - scale) / 2) + 'px';
      el.style.marginTop = slack; el.style.marginBottom = slack;
    }
  }
  window.__fitPoster = fit;
  fit();
  window.addEventListener('resize', fit);
  window.addEventListener('orientationchange', fit);
  if(window.visualViewport) window.visualViewport.addEventListener('resize', fit);
  if(document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  window.addEventListener('load', fit);
})();
