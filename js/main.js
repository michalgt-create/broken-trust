// Broken Trust
// כל אור במפה הוא אדם שנרצח בחברה הערבית מאז 2022.
// המפה מתחילה דולקת, וכל שנה מכבה את מי שנלקחו בה.
// השנה נבחרת לפי המרחק של המבקר מהמצלמה: ככל שמתקרבים, כבים יותר אורות.
//
// מקשים:
//   חץ ימינה / שמאלה  מעבר בין שנים ידנית (גיבוי למצלמה)
//   C                 חזרה למצלמה אחרי שימוש בחיצים
//   F                 מסך מלא
//   D                 מצב כיול: מציג את גודל הפנים שהמצלמה מודדת
//   R                 ניסיון חוזר להפעיל את המצלמה
//   L                 בדיקה בלבד: מדמה דיווח על רצח חדש ב-2026 (לא נשמר בשום מקום)

// ---------- הגדרות שאפשר לשנות ----------

// רוחב הפנים כחלק מרוחב התמונה (0 עד 1) שממנו מתחילה כל שנה.
// פנים קטנות = המבקר רחוק. פנים גדולות = המבקר קרוב.
// כשאין פנים בתמונה המפה במצב "לפני".
// לכיול בחדר: לוחצים D, עומדים על כל סימון ברצפה ורושמים את המספר.
const FACE_STEPS = {
  "2022": 0.06,
  "2023": 0.09,
  "2024": 0.12,
  "2025": 0.16,
  "2026": 0.21,
};

// הספירה החיה של היום: כל רצח חדש הוא לב שנעצר.
// נשמעות ארבע פעימות לב, מהחזקה לחלשה, וכל אחת מגיעה קצת יותר מאוחר מהקודמת.
// האור של הנרצח פועם יחד איתן, ונכבה עם הפעימה האחרונה.
const HEART = {
  bpm: 42,                      // קצב ההתחלה: 42 פעימות בדקה
  beats: [1, 0.55, 0.27, 0.1],  // עוצמת כל פעימה, מהחזקה לחלשה
  slowDown: 1.22,               // כל פעימה מגיעה קצת יותר מאוחר מהקודמת
  volume: 1,                    // עוצמת הסאונד, מ-0 עד 1 (1 = מקסימום)
  fadeOut: 1200,                // כמה זמן (באלפיות שנייה) האור נכבה אחרי הפעימה האחרונה
};

const FLASH = {
  ring: 1800,    // משך גל ההדף, רק עם הפעימה הראשונה
  gap: 1200,     // הפסקה בין כמה רציחות אמיתיות שמגיעות יחד
};

// מתי מגיעה כל פעימה (באלפיות שנייה מתחילת הרגע), ובאיזו עוצמה
const HEART_TIMES = (() => {
  let gap = 60000 / HEART.bpm;
  let t = 0;
  return HEART.beats.map((amp) => {
    const beat = { t, amp };
    t += gap;
    gap *= HEART.slowDown;
    return beat;
  });
})();

// מצב הדמיה: עד שהעבודה מחוברת למקור נתונים חי, מוצגות ב"היום" רציחות מדומות,
// הבזק אחד כל 10 שניות, ועל המסך כתוב "הדמיה".
// כשמתחברים למקור נתונים חי, משנים את השורה הבאה ל-true וההדמיה נכבית.
const LIVE_SOURCE_CONNECTED = false;
// אפשר גם לכבות את ההדמיה בלי לשנות קוד: מוסיפים ?live בסוף הכתובת
const params = new URLSearchParams(location.search);
const DEMO = params.has("demo") || (!LIVE_SOURCE_CONNECTED && !params.has("live"));
const DEMO_GAP_MS = 10000;
// כל כמה זמן (באלפיות שנייה) האתר בודק אם התעדכן data.json
const LIVE_CHECK_MS = 60 * 1000;

// כמה זמן (באלפיות שנייה) המבקר צריך לעמוד במקום לפני שהשנה מתחלפת
const STABLE_MS = 700;

// צבעים
const COLORS = {
  background: "#141414",
  mapBody: "#262626",
  dark: [58, 58, 58],
  // צבע האור לפי מי שנרצח
  man: [244, 241, 232],   // גברים: לבן
  woman: [224, 178, 72],  // נשים: זהב
  child: [57, 255, 20],   // ילדים עד גיל 12: ירוק זוהר, כמו מרקר
};

// האור של ילד גדול יותר: המשכיות ופוטנציאל גדול שנגדע
const CHILD_SCALE = 1.4;

// תבליט: כמה האור בולט כשהוא דולק, וכמה הוא שוקע כשהוא כבה (ביחס לגובה הסימן).
// ילד בולט הכי גבוה ומשאיר את השקע הכי עמוק.
const RELIEF = { raise: 0.9, sink: 0.6, childRaise: 1.8, childSink: 1.1 };

// נתוני גיבוי, למקרה שהקובץ data/data.json לא נטען (למשל כשפותחים את הקובץ ישירות מהמחשב)
const FALLBACK_DATA = {
  updated: "2026-11-14",
  victims: { "2022": 116, "2023": 244, "2024": 230, "2025": 252, "2026": 201 },
  women: { "2022": 13, "2023": 24, "2024": 20, "2025": 23, "2026": 18 },
  children_under_12: { "2022": 2, "2023": 4, "2024": 3, "2025": 4, "2026": 3 },
  estimated: { women: ["2023", "2026"], children_under_12: ["2022", "2023", "2024", "2025", "2026"] },
};

// ---------- מצב ----------

const STATES = ["לפני", "2022", "2023", "2024", "2025", "2026"];
let data = FALLBACK_DATA;
let stateIndex = 0;
let manual = false;
let cells = [];
let mapPath = null;
let mapBox = null; // המיקום והגודל של המפה על המסך
let needsDraw = true;

const canvas = document.getElementById("map");
const ctx = canvas.getContext("2d");
const stateWordEl = document.getElementById("state-word");
const numbersEl = document.getElementById("numbers");
const liveEl = document.getElementById("live");
const estimateNoteEl = document.getElementById("estimate-note");
const demoTagEl = document.getElementById("demo-tag");
const statusEl = document.getElementById("camera-status");
const debugEl = document.getElementById("debug");
const startEl = document.getElementById("start");
const video = document.getElementById("camera");

// ---------- דאטה ----------

async function loadData() {
  try {
    const res = await fetch("data/data.json", { cache: "no-store" });
    if (res.ok) data = await res.json();
  } catch (e) {
    console.warn("data.json לא נטען, משתמשים בנתוני הגיבוי", e);
  }
  buildGrid();
  setState(stateIndex, true);
}

function totalVictims() {
  return Object.values(data.victims).reduce((a, b) => a + b, 0);
}

function darkCount(index) {
  let dark = 0;
  for (let i = 1; i <= index; i++) dark += data.victims[STATES[i]] || 0;
  return dark;
}

// ---------- המפה ----------

function buildGrid() {
  const dpr = window.devicePixelRatio || 1;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  canvas.width = vw * dpr;
  canvas.height = vh * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // גודל ומיקום המפה על המסך.
  // המפה תופסת כמעט את כל הרוחב. הכיתוב יושב בפינה הריקה שמתחת לשיפוע שלה.
  const aspect = MAP_SHAPE.aspect;
  const w = Math.min(vw * 0.97, vh * 0.92 * aspect);
  const h = w / aspect;
  const x0 = (vw - w) / 2;
  const y0 = Math.max(vh * 0.03, (vh - h) * 0.15);
  mapBox = { x0, y0, w, h };

  mapPath = new Path2D();
  MAP_SHAPE.points.forEach(([px, py], i) => {
    const x = x0 + px * w;
    const y = y0 + py * h;
    if (i === 0) mapPath.moveTo(x, y);
    else mapPath.lineTo(x, y);
  });
  mapPath.closePath();

  // בדיקת "האם הנקודה בתוך המפה" על קנבס נפרד בלי קנה מידה
  const test = document.createElement("canvas").getContext("2d");
  const inside = (x, y) => test.isPointInPath(mapPath, x, y);

  // מחפשים מרווח שמכניס לפחות אור אחד לכל קורבן
  const total = totalVictims();
  let step = w / 30;
  let found = [];
  while (step > 2) {
    found = [];
    const dw = step * 0.31;
    const dh = step * 0.11;
    for (let y = y0 + step * 0.3; y < y0 + h; y += step * 0.55) {
      for (let x = x0 + step / 2; x < x0 + w; x += step) {
        if (inside(x - dw, y - dh) && inside(x + dw, y - dh) && inside(x - dw, y + dh) && inside(x + dw, y + dh)) {
          found.push({ x, y });
        }
      }
    }
    if (found.length >= total) break;
    step *= 0.97;
  }

  // סדר הכיבוי: פיזור אחיד על פני כל המפה (רצף יחס הזהב), לא לפי מקום
  const phi = (Math.sqrt(5) - 1) / 2;
  const order = found.map((_, i) => i).sort((a, b) => ((a * phi) % 1) - ((b * phi) % 1));
  const dark = darkCount(stateIndex);
  const kinds = assignKinds();
  cells = order.slice(0, total).map((i, n) => {
    const on = n < dark ? 0 : 1;
    return { x: found[i].x, y: found[i].y, kind: kinds[n], from: on, to: on, start: 0, dur: 1 };
  });
  cells.dw = step * 0.31;
  cells.dh = step * 0.11;
  placeYear();
  needsDraw = true;
}

// לכל אור נקבע מי הוא: גבר, אישה או ילד.
// בתוך כל שנה, הנשים והילדים מפוזרים באופן שווה בין האורות של אותה שנה.
function assignKinds() {
  const kinds = [];
  for (let i = 1; i < STATES.length; i++) {
    const year = STATES[i];
    const n = data.victims[year] || 0;
    const children = Math.min(n, (data.children_under_12 || {})[year] || 0);
    const women = Math.min(n - children, (data.women || {})[year] || 0);
    const block = new Array(n).fill("man");
    const place = (count, offset, kind) => {
      for (let k = 0; k < count; k++) {
        let pos = Math.floor(((k + offset) * n) / count);
        while (block[pos % n] !== "man") pos++;
        block[pos % n] = kind;
      }
    };
    place(children, 0.5, "child");
    place(women, 0.25, "woman");
    kinds.push(...block);
  }
  return kinds;
}

function setState(index, instant = false) {
  stateIndex = Math.max(0, Math.min(STATES.length - 1, index));
  const dark = darkCount(stateIndex);
  const now = performance.now();

  cells.forEach((c, n) => {
    const target = n < dark ? 0 : 1;
    if (target === c.to) return;
    c.from = brightness(c, now);
    c.to = target;
    // האורות לא כבים בבת אחת: כל אחד בזמן קצת אחר
    c.start = instant ? 0 : now + Math.random() * 900;
    c.dur = instant ? 1 : 350;
  });

  updateLabel();
  needsDraw = true;
  if (!isToday()) nextDemoAt = 0;
  playPulses();
}

function brightness(c, now) {
  const t = Math.min(1, Math.max(0, (now - c.start) / c.dur));
  return c.from + (c.to - c.from) * t;
}

// ---------- הספירה החיה וההבזקים ----------

let flashes = [];       // הבזקים פעילים: { x, y, kind, start }
let pendingPulses = []; // אורות של נרצחים חדשים שעוד לא הוצגו למבקר
let nextDemoAt = 0;

const flashLength = () => HEART_TIMES[HEART_TIMES.length - 1].t + HEART.fadeOut;
const isToday = () => stateIndex === STATES.length - 1;

function addFlash(x, y, kind, start) {
  flashes.push({ x, y, kind, start });
  playHeart(start);
  needsDraw = true;
}

// ---------- הסאונד: פעימות לב ----------
// הצליל נוצר בדפדפן, בלי קובץ שמע. הדפדפן מאפשר להשמיע קול רק אחרי לחיצה,
// ולכן הסאונד מופעל בלחיצה על מסך הפתיחה.
let audio = null;

function initAudio() {
  if (audio) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  const ac = new AC();
  const master = ac.createGain();
  master.gain.value = HEART.volume;
  master.connect(ac.destination);
  // מעט הד, כדי שהלב יישמע בתוך החדר
  const len = ac.sampleRate * 1.6;
  const ir = ac.createBuffer(2, len, ac.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 4);
  }
  const verb = ac.createConvolver();
  verb.buffer = ir;
  const wet = ac.createGain();
  wet.gain.value = 0.12;
  verb.connect(wet).connect(master);
  audio = { ac, master, verb };
}

// מכה אחת: צליל נמוך ועמום שיורד בגובה, עם מעט רעש של גוף
function knock(t, amp, f1, f2, dur) {
  const { ac, master, verb } = audio;
  const muffle = ac.createBiquadFilter();
  muffle.type = "lowpass";
  muffle.frequency.value = 180;
  muffle.connect(master);
  muffle.connect(verb);
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.frequency.setValueAtTime(f1, t);
  osc.frequency.exponentialRampToValueAtTime(f2, t + dur * 0.7);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(amp, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(muffle);
  osc.start(t);
  osc.stop(t + dur + 0.05);
  const buf = ac.createBuffer(1, ac.sampleRate * 0.08, ac.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
  const noise = ac.createBufferSource();
  const ng = ac.createGain();
  noise.buffer = buf;
  ng.gain.value = amp * 0.35;
  noise.connect(ng).connect(muffle);
  noise.start(t);
}

// ארבע פעימות "לאב-דאב", שמתחילות ברגע שהאור של הנרצח נדלק
function playHeart(startMs) {
  if (!audio) return;
  const t0 = audio.ac.currentTime + Math.max(0, (startMs - performance.now()) / 1000);
  for (const { t, amp } of HEART_TIMES) {
    const at = t0 + t / 1000;
    knock(at, amp, 62, 38, 0.26);              // "לאב": נמוך ועמוק
    knock(at + 0.2, amp * 0.62, 74, 44, 0.18); // "דאב": קצר וחלש יותר
  }
}

// כשהמבקר הגיע להיום, כל אור חדש מבזיק, אחד אחרי השני
function playPulses() {
  if (!isToday() || pendingPulses.length === 0) return;
  const step = flashLength() + FLASH.gap;
  const start = performance.now() + 1500;
  pendingPulses.forEach((n, k) => {
    const c = cells[n];
    if (c) addFlash(c.x, c.y, c.kind, start + k * step);
  });
  pendingPulses = [];
}

function addNewVictims(oldTotal) {
  buildGrid();
  setState(stateIndex, true);
  for (let n = oldTotal; n < cells.length; n++) pendingPulses.push(n);
  playPulses();
}

// מצב הדמיה: רצח מדומה כל 10 שניות, רק כשהמבקר נמצא בהיום
function demoTick() {
  if (!DEMO || !isToday() || cells.length === 0) return;
  const now = performance.now();
  if (nextDemoAt === 0) nextDemoAt = now + 1500;
  if (now < nextDemoAt) return;
  const c = cells[Math.floor(Math.random() * cells.length)];
  // סוג מדומה לפי היחס בנתונים: כ-9% נשים, כ-1.5% ילדים
  const r = Math.random();
  const kind = r < 0.015 ? "child" : r < 0.105 ? "woman" : "man";
  addFlash(c.x, c.y, kind, now);
  nextDemoAt = now + flashLength() + DEMO_GAP_MS;
}

async function checkLive() {
  try {
    const res = await fetch("data/data.json?t=" + Date.now(), { cache: "no-store" });
    if (!res.ok) return;
    const fresh = await res.json();
    if (JSON.stringify(fresh) === JSON.stringify(data)) return;
    const oldTotal = totalVictims();
    data = fresh;
    if (totalVictims() > oldTotal) addNewVictims(oldTotal);
    else {
      buildGrid();
      setState(stateIndex, true);
    }
  } catch (e) {
    // אין רשת: ממשיכים עם הנתונים הקיימים
  }
}

// בדיקה בלבד: מדמה דיווח על רצח חדש, בלי לשמור אותו
function simulateNewVictim() {
  const oldTotal = totalVictims();
  data = JSON.parse(JSON.stringify(data));
  data.victims["2026"] += 1;
  addNewVictims(oldTotal);
}

function mix(a, b, t) {
  return a.map((v, i) => Math.round(v + (b[i] - v) * t));
}

// מצב האור ברגע מסוים: הוא פועם עם כל פעימת לב, נחלש איתן, ונכבה אחרי האחרונה
function flashState(f, now) {
  const t = now - f.start;
  if (t < 0) return null;
  if (t > flashLength()) return { t, done: true };
  // הפעימה האחרונה שכבר התחילה
  let i = HEART_TIMES.length - 1;
  while (i > 0 && HEART_TIMES[i].t > t) i--;
  const { t: beatAt, amp } = HEART_TIMES[i];
  const since = t - beatAt;
  const kick = Math.exp(-since / 320);       // הפעימה: האור מזנק ודועך
  const attack = Math.min(1, since / 40);    // נדלק כמעט מיד
  let b = amp * attack * (0.3 + 0.7 * kick); // בין פעימות נשאר זוהר חלש
  if (i === HEART_TIMES.length - 1) b *= Math.max(0, 1 - since / HEART.fadeOut);
  const s = 1 + 1.4 * amp * kick * attack;   // האור מתנפח עם כל פעימה
  return { t, b, s, hot: b > 0.02 };
}

function draw(now) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  ctx.fillStyle = COLORS.background;
  ctx.fillRect(0, 0, vw, vh);

  // השנה מצוירת לפני המפה, ולכן המפה מסתירה את החלק התחתון שלה
  drawYear();

  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.6)";
  ctx.shadowBlur = 30;
  ctx.fillStyle = COLORS.mapBody;
  ctx.fill(mapPath);
  ctx.restore();

  const { dw, dh } = cells;
  let animating = false;

  // הבזקים פעילים
  flashes = flashes.filter((f) => !(flashState(f, now) || {}).done);
  const active = flashes.map((f) => ({ f, st: flashState(f, now) })).filter((a) => a.st);
  if (flashes.length) animating = true;
  const ringMax = vw * 0.6;

  // גל ההדף: אורות כבויים שהגל עובר דרכם מהבהבים לרגע
  const ringBoost = (c) => {
    let boost = 0;
    for (const { f, st } of active) {
      if (st.t > FLASH.ring) continue;
      const p = st.t / FLASH.ring;
      const d = Math.hypot(c.x - f.x, c.y - f.y);
      const band = dw * 4;
      boost += Math.max(0, 1 - Math.abs(d - p * ringMax) / band) * (1 - p) * 0.45;
    }
    return Math.min(1, boost);
  };

  // שכבה 1: כל הסימנים, בתבליט.
  // אור דולק בולט מהמשטח (ילד בולט הכי הרבה). אור שכבה נלחץ פנימה ונשאר שקוע.
  // האור מגיע מלמעלה-שמאל: קו אור בקצה העליון, צל וצד כהה למטה-ימין.
  // על מקרן צללים כהים כמעט לא נראים, ולכן העומק נשען בעיקר על קווי האור.
  for (const c of cells) {
    const b0 = brightness(c, now);
    if (b0 !== c.to) animating = true;
    const b = Math.min(1, b0 + (active.length ? ringBoost(c) : 0));
    const child = c.kind === "child";
    const s = child ? CHILD_SCALE : 1;
    const w = dw * s, h = dh * s;
    // גובה: מ-שקוע (שלילי) עד בולט (חיובי), לפי מצב האור
    const raise = dh * (child ? RELIEF.childRaise : RELIEF.raise);
    const sink = dh * (child ? RELIEF.childSink : RELIEF.sink);
    const z = -sink + (raise + sink) * b0;
    const [r, g, bl] = mix(COLORS.dark, COLORS[c.kind], b);

    if (z > 0.2) {
      // צל על המשטח
      ctx.fillStyle = `rgba(0,0,0,${(0.5 * Math.min(1, z / raise)).toFixed(3)})`;
      ctx.beginPath();
      ctx.roundRect(c.x - w + z * 0.7, c.y - h + z * 1.1, w * 2, h * 2, h);
      ctx.fill();
      // דופן: גרסה כהה של האריח, מתחת לפני השטח
      const side = mix([r, g, bl], [0, 0, 0], 0.55);
      ctx.fillStyle = `rgb(${side[0]},${side[1]},${side[2]})`;
      ctx.beginPath();
      ctx.roundRect(c.x - w, c.y - h + z * 0.5, w * 2, h * 2, h);
      ctx.fill();
    }

    // פני האריח, מורמים לפי הגובה
    const lift = Math.max(0, z) * 0.5;
    const top = c.y - h - lift;
    ctx.fillStyle = `rgb(${r},${g},${bl})`;
    ctx.beginPath();
    ctx.roundRect(c.x - w, top, w * 2, h * 2, h);
    ctx.fill();

    if (z > 0.2) {
      // קו אור בקצה העליון: מה שמוכר את הבליטה על מקרן
      ctx.strokeStyle = `rgba(255,255,255,${(0.55 * Math.min(1, z / raise)).toFixed(3)})`;
      ctx.lineWidth = Math.max(1, h * 0.35);
      ctx.beginPath();
      ctx.moveTo(c.x - w + h, top + ctx.lineWidth / 2);
      ctx.lineTo(c.x + w - h, top + ctx.lineWidth / 2);
      ctx.stroke();
    } else if (z < -0.2) {
      // שקע: צל פנימי בקצה העליון, ושוליים מוארים בקצה התחתון
      const depth = Math.min(1, -z / sink);
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(c.x - w, top, w * 2, h * 2, h);
      ctx.clip();
      ctx.fillStyle = `rgba(0,0,0,${(0.6 * depth).toFixed(3)})`;
      ctx.fillRect(c.x - w, top, w * 2, h * 0.9);
      ctx.restore();
      ctx.strokeStyle = `rgba(255,255,255,${(0.12 * depth).toFixed(3)})`;
      ctx.lineWidth = Math.max(1, h * 0.25);
      ctx.beginPath();
      ctx.moveTo(c.x - w + h, top + h * 2 + ctx.lineWidth / 2);
      ctx.lineTo(c.x + w - h, top + h * 2 + ctx.lineWidth / 2);
      ctx.stroke();
    }
  }

  // שכבה 2: הילה עדינה סביב האורות הדולקים, בצבע של כל אור
  ctx.save();
  for (const c of cells) {
    const b = brightness(c, now);
    if (b < 0.05) continue;
    const s = c.kind === "child" ? CHILD_SCALE : 1;
    const [r, g, bl] = COLORS[c.kind];
    ctx.shadowColor = `rgba(${r},${g},${bl},0.6)`;
    ctx.shadowBlur = dw * (c.kind === "child" ? 2 : 1.2);
    ctx.fillStyle = `rgba(${r},${g},${bl},${(0.25 * b).toFixed(3)})`;
    const lift = dh * (c.kind === "child" ? RELIEF.childRaise : RELIEF.raise) * b * 0.5;
    ctx.beginPath();
    ctx.roundRect(c.x - dw * s, c.y - dh * s - lift, dw * 2 * s, dh * 2 * s, dh * s);
    ctx.fill();
  }
  ctx.restore();

  // שכבה 3: ההבזקים של היום
  for (const { f, st } of active) {
    const [r, g, bl] = COLORS[f.kind];

    // טבעת גל ההדף, בתוך גבולות המפה
    if (st.t < FLASH.ring) {
      const p = st.t / FLASH.ring;
      ctx.save();
      ctx.clip(mapPath);
      ctx.strokeStyle = `rgba(${r},${g},${bl},${(0.35 * (1 - p)).toFixed(3)})`;
      ctx.lineWidth = dw * 0.8;
      ctx.beginPath();
      ctx.arc(f.x, f.y, p * ringMax, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // הילה רחבה סביב ההבזק
    if (st.hot) {
      const radius = dw * 7 * st.s;
      const halo = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, radius);
      halo.addColorStop(0, `rgba(${r},${g},${bl},${(0.55 * st.b).toFixed(3)})`);
      halo.addColorStop(1, `rgba(${r},${g},${bl},0)`);
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(f.x, f.y, radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // האור עצמו: מתנפח ומתרומם לעבר המבקר, עם ליבה לבנה-לוהטת
    const k = f.kind === "child" ? CHILD_SCALE : 1;
    const s = st.s * k;
    // ההתרוממות: ככל שהאריח גדל, הצל שלו מתרחק. בכיבוי הוא נופל בחזרה ונלחץ לשקע
    const rise = st.hot ? Math.max(0, st.s - 1) * dh * 3 : 0;
    if (rise > 0) {
      ctx.fillStyle = `rgba(0,0,0,${(0.55 * st.b).toFixed(3)})`;
      ctx.beginPath();
      ctx.roundRect(f.x - dw * s + rise * 0.7, f.y - dh * s + rise * 1.1, dw * 2 * s, dh * 2 * s, dh * s);
      ctx.fill();
    }
    const core = st.hot ? mix([r, g, bl], [255, 255, 255], 0.5 * st.b) : [r, g, bl];
    ctx.save();
    ctx.shadowColor = `rgba(${r},${g},${bl},${st.b.toFixed(3)})`;
    ctx.shadowBlur = dw * (st.hot ? 8 : 2) * st.b;
    ctx.fillStyle = `rgba(${core[0]},${core[1]},${core[2]},${Math.min(1, st.b * 1.2).toFixed(3)})`;
    ctx.beginPath();
    ctx.roundRect(f.x - dw * s, f.y - dh * s - rise * 0.5, dw * 2 * s, dh * 2 * s, dh * s);
    ctx.fill();
    ctx.fill(); // פעמיים, כדי שההילה תהיה חזקה יותר
    ctx.restore();
  }

  return animating;
}

function loop(now) {
  demoTick();
  if (needsDraw && mapPath) {
    const animating = draw(now);
    needsDraw = animating;
  }
  requestAnimationFrame(loop);
}

// ---------- טקסט ----------

// כמה זמן (באלפיות שנייה) המספרים נשארים על המסך אחרי שהשנה מתחלפת
const NUMBERS_SHOW_MS = 4000;
let hideNumbersTimer = null;

const fmt = (n) => n.toLocaleString("en-US");

// שורה אחת: המספר מופיע פעם אחת, המילה בעברית מימינו והמילה בערבית משמאלו.
// המילים צבועות בצבע האור שהן מתארות: המקרא נמצא בתוך המילים עצמן.
function row(he, n, ar, color, extra = "") {
  return (
    `<span class="h he ${color} ${extra}">${he}</span>` +
    `<span class="n num ${extra}">${n}</span>` +
    `<span class="a ar ${color} ${extra}" lang="ar">${ar}</span>`
  );
}

// ---------- השנה שמציצה מאחורי המפה ----------
// השנה יושבת מאחורי הצד הימני העליון של המפה, כאילו היא מציצה משם ומתביישת.
// הספרה האחרונה (מימין) נראית במלואה, ושאר הספרות נעלמות מאחורי השיפוע של המפה.
const YEAR = {
  size: 0.05,        // גודל השנה ביחס לרוחב המסך
  across: 0.71,      // איפה לאורך המפה (0 = הקצה השמאלי, 1 = הקצה הימני)
  color: "#8A8986",  // אפור עמום: ביישנית, לא בולטת
};
let yearText = "";
let yearPos = null;

// מאחורי המפה מציצה רק השנה. ב"נוכחות" לא מציץ כלום: המפה שלמה, ועוד אף אחד לא חסר.
function yearLabel() {
  return stateIndex === 0 ? "" : STATES[stateIndex];
}

// הנקודה הגבוהה ביותר של המפה בטור מסוים: שם עובר קצה המפה
function mapTopAt(x) {
  const test = document.createElement("canvas").getContext("2d");
  const { y0, h } = mapBox;
  for (let y = y0; y < y0 + h; y += 1) {
    if (test.isPointInPath(mapPath, x, y)) return y;
  }
  return y0 + h;
}

function placeYear() {
  if (!mapPath) return;
  yearText = yearLabel();
  const size = window.innerWidth * YEAR.size;
  ctx.save();
  ctx.font = `300 ${size}px Rubik, Arial, sans-serif`;
  const width = ctx.measureText(yearText).width;
  ctx.restore();
  const x = mapBox.x0 + mapBox.w * YEAR.across;
  // מעמידים את השנה כך שהקצה הימני שלה נוגע בדיוק בקצה המפה
  const y = mapTopAt(x + width / 2) - size * 0.04;
  yearPos = { x, y, size };
  needsDraw = true;
}

function drawYear() {
  if (!yearPos || !yearText) return;
  ctx.save();
  ctx.font = `300 ${yearPos.size}px Rubik, Arial, sans-serif`;
  ctx.direction = "rtl";
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = YEAR.color;
  ctx.fillText(yearText, yearPos.x, yearPos.y);
  ctx.restore();
}

// הגופן חייב להיטען לפני שמציירים בו על הקנבס
document.fonts.load("300 40px Rubik", "לפני قبل 2026").then(placeYear);

function updateLabel() {
  const name = STATES[stateIndex];
  const isToday = stateIndex === STATES.length - 1;

  placeYear();

  // שורה קטנה מעל המספרים, בשתי השפות: "נוכחות" כשהמפה שלמה, "היום" ב-2026
  if (stateIndex === 0) {
    stateWordEl.innerHTML = `<span class="he">נוכחות</span> · <span class="ar" lang="ar">حضور</span>`;
  } else if (isToday) {
    stateWordEl.innerHTML = `<span class="he">היום</span> · <span class="ar" lang="ar">اليوم</span>`;
  } else {
    stateWordEl.innerHTML = "";
  }

  // ב"לפני" מוצגים הסכומים של כל השנים, ובכל שנה המספרים שלה
  const years = stateIndex === 0 ? STATES.slice(1) : [name];
  const pick = (field) => years.reduce((sum, y) => sum + ((data[field] || {})[y] || 0), 0);
  const est = data.estimated || {};
  const isEstimate = (field) => years.some((y) => (est[field] || []).includes(y));

  const n = pick("victims");
  const women = pick("women");
  const kids = pick("children_under_12");
  const men = n - women - kids;
  const wStar = isEstimate("women") ? "*" : "";
  const kStar = isEstimate("children_under_12") ? "*" : "";
  const mStar = wStar || kStar ? "*" : "";

  let html =
    row("נרצחו", fmt(n), "قُتلوا", "w-all", "lead") +
    row("גברים", fmt(men) + mStar, "رجال", "w-man") +
    row("נשים", fmt(women) + wStar, "نساء", "w-woman") +
    row("ילדים", fmt(kids) + kStar, "أطفال", "w-child");
  // "בסך הכול": כמה נרצחו מאז 2022 ועד השנה הנוכחית
  if (stateIndex > 0) html += row("בסך הכול", fmt(darkCount(stateIndex)), "في المجموع", "", "small");
  numbersEl.innerHTML = html;

  estimateNoteEl.innerHTML = mStar
    ? `* <span class="he">הערכה</span> · * <span class="ar" lang="ar">تقدير</span>`
    : "";

  // המשפט על ההבזק מופיע רק כשהמבקר הגיע להיום
  liveEl.style.display = isToday ? "block" : "none";
  // התווית "הדמיה" מופיעה רק בהיום, כי רק שם מוצגות רציחות מדומות
  demoTagEl.style.display = DEMO && isToday ? "block" : "none";

  showNumbers();
}

// המספרים מופיעים מתחת לשנה. השנה עצמה לא זזה.
function showNumbers() {
  for (const el of [numbersEl, estimateNoteEl]) {
    el.style.transition = "opacity 0.4s";
    el.style.opacity = 1;
  }
  clearTimeout(hideNumbersTimer);
  hideNumbersTimer = setTimeout(hideNumbers, NUMBERS_SHOW_MS);
}

// המספרים נעלמים לאט, והשנה נשארת קבועה במקומה
function hideNumbers() {
  for (const el of [numbersEl, estimateNoteEl]) {
    el.style.transition = "opacity 1.2s";
    el.style.opacity = 0;
  }
}

// ---------- מצלמה ----------

let detector = null;
let faceSize = 0;       // רוחב הפנים כחלק מרוחב התמונה, אחרי החלקה
let lastFaceTime = 0;
let candidate = 0;
let candidateSince = 0;

// מצלמות וירטואליות (כמו של משקפי Meta Quest) לא מצלמות את החדר, ולכן מדלגים עליהן
const VIRTUAL_CAMERA = /quest|oculus|virtual|obs|snap|droidcam|xsplit/i;
const CAMERA_TIMEOUT_MS = 8000;
let detectLoopRunning = false;
let cameraBusy = false;

function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), ms)),
  ]);
}

// מנסה לפתוח מצלמה אמיתית. אם מצלמה לא עונה תוך 8 שניות, עוברים לבאה בתור
async function openCamera() {
  const devices = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === "videoinput");
  const real = devices.filter((d) => !VIRTUAL_CAMERA.test(d.label));
  const candidates = real.length ? real : devices;
  const tries = candidates.map((d) => ({ deviceId: { exact: d.deviceId } }));
  if (tries.length === 0) tries.push({ facingMode: "user" });

  for (const constraint of tries) {
    try {
      return await withTimeout(
        navigator.mediaDevices.getUserMedia({ video: { ...constraint, width: 640, height: 480 }, audio: false }),
        CAMERA_TIMEOUT_MS
      );
    } catch (e) {
      console.warn("המצלמה לא נפתחה, מנסים את הבאה", e);
    }
  }
  throw new Error("no camera");
}

async function loadDetector() {
  if (detector) return;
  const vision = await import("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs");
  const fileset = await vision.FilesetResolver.forVisionTasks(
    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
  );
  detector = await vision.FaceDetector.createFromOptions(fileset, {
    baseOptions: {
      modelAssetPath:
        "https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite",
    },
    runningMode: "VIDEO",
    minDetectionConfidence: 0.5,
  });
}

async function startCamera() {
  if (cameraBusy) return;
  cameraBusy = true;
  try {
    statusEl.innerHTML = `<span class="he">המצלמה נטענת…</span>`;
    if (video.srcObject) video.srcObject.getTracks().forEach((t) => t.stop());
    // זיהוי הפנים נטען במקביל לפתיחת המצלמה
    const [stream] = await Promise.all([openCamera(), loadDetector()]);
    video.srcObject = stream;
    await video.play();
    manual = false;
    updateStatus();
    if (!detectLoopRunning) {
      detectLoopRunning = true;
      requestAnimationFrame(detectLoop);
    }
  } catch (e) {
    console.warn("המצלמה לא זמינה", e);
    // הודעה קצרה, כדי שלא תיחתך בפינה
    statusEl.innerHTML =
      `<span class="he">המצלמה לא מגיבה · R לניסיון חוזר</span> · <span class="ar" lang="ar">الكاميرا لا تستجيب</span>`;
  }
  cameraBusy = false;
  if (video.srcObject) updateStatus();
}

function sizeToState(size) {
  let index = 0;
  STATES.forEach((name, i) => {
    if (i > 0 && size >= FACE_STEPS[name]) index = i;
  });
  return index;
}

function detectLoop() {
  const now = performance.now();
  if (detector && video.readyState >= 2) {
    const result = detector.detectForVideo(video, now);
    let biggest = 0;
    for (const d of result.detections) {
      biggest = Math.max(biggest, d.boundingBox.width / video.videoWidth);
    }
    if (biggest > 0) {
      lastFaceTime = now;
      faceSize = faceSize === 0 ? biggest : faceSize * 0.8 + biggest * 0.2;
    } else if (now - lastFaceTime > 1500) {
      // הפנים נעלמו מהתמונה.
      // אם הן היו גדולות, המבקר כנראה קרוב מדי למצלמה: נשארים בשנה האחרונה.
      // אם הן היו קטנות, המבקר יצא מהחדר: חוזרים ל"לפני".
      if (faceSize < FACE_STEPS["2025"]) faceSize = 0;
    }

    const next = sizeToState(faceSize);
    if (next !== candidate) {
      candidate = next;
      candidateSince = now;
    }
    if (!manual && candidate !== stateIndex && now - candidateSince > STABLE_MS) {
      setState(candidate);
    }
    updateDebug(biggest);
  }
  requestAnimationFrame(detectLoop);
}

function updateStatus() {
  if (manual) statusEl.innerHTML = `<span class="he">מצב ידני · C לחזרה למצלמה</span>`;
  else if (detector && video.srcObject && !cameraBusy)
    statusEl.innerHTML = `● <span class="he">המצלמה מודדת</span> · <span class="ar" lang="ar">الكاميرا تقيس</span>`;
}

function updateDebug(raw) {
  if (debugEl.style.display !== "block") return;
  const lines = [
    `face (raw):      ${raw.toFixed(3)}`,
    `face (smoothed): ${faceSize.toFixed(3)}`,
    `state:           ${STATES[stateIndex]}${manual ? " (manual)" : ""}`,
    "",
    "thresholds:",
    ...Object.entries(FACE_STEPS).map(([y, v]) => `  ${y}: ${v}`),
  ];
  debugEl.textContent = lines.join("\n");
}

// ---------- מקלדת ופתיחה ----------

function start() {
  if (startEl.style.display === "none") return;
  startEl.style.display = "none";
  document.body.classList.add("running");
  document.documentElement.requestFullscreen?.().catch(() => {});
  // הלחיצה על מסך הפתיחה מאפשרת לדפדפן להשמיע את פעימות הלב
  initAudio();
  audio?.ac.resume();
  startCamera();
}

startEl.addEventListener("click", start);

document.addEventListener("keydown", (e) => {
  if (startEl.style.display !== "none") {
    start();
    return;
  }
  if (e.code === "ArrowRight") {
    manual = true;
    setState(stateIndex + 1);
  } else if (e.code === "ArrowLeft") {
    manual = true;
    setState(stateIndex - 1);
  } else if (e.code === "KeyC") {
    manual = false;
  } else if (e.code === "KeyF") {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen();
  } else if (e.code === "KeyR") {
    startCamera();
  } else if (e.code === "KeyL") {
    simulateNewVictim();
  } else if (e.code === "KeyD") {
    debugEl.style.display = debugEl.style.display === "block" ? "none" : "block";
    if (!detector) debugEl.textContent = "camera not running";
  }
  updateStatus();
});

window.addEventListener("resize", () => {
  buildGrid();
});

loadData();
setInterval(checkLive, LIVE_CHECK_MS);
requestAnimationFrame(loop);
