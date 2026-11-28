// Broken Trust
// 1. טוען את data/data.json
// 2. מצייר מפה עם אור לכל קורבן (סך הכול מאז 2022)
// 3. בוחר שנה לפי מרחק הצופה מהמצלמה (גודל הפנים בתמונה)
// 4. גיבוי: חיצים במקלדת בוחרים שנה

const STATES = ["לפני", "2022", "2023", "2024", "2025", "2026"];
let data = null;
let stateIndex = 0;

async function loadData() {
  const res = await fetch("data/data.json");
  data = await res.json();
  render();
}

// כמה אורות יש בסך הכול, וכמה מהם עדיין דולקים במצב הנוכחי
function counts() {
  const years = Object.keys(data.victims);
  const total = years.reduce((sum, y) => sum + data.victims[y], 0);
  let dark = 0;
  for (let i = 1; i <= stateIndex; i++) dark += data.victims[STATES[i]];
  return { total, lit: total - dark };
}

function render() {
  if (!data) return;
  const { total, lit } = counts();
  document.getElementById("year").textContent = STATES[stateIndex];
  // TODO: לצייר על ה-canvas את המפה עם total סימנים, מתוכם lit דולקים
  console.log(STATES[stateIndex], lit + " / " + total);
}

// גיבוי: חץ ימינה = קדימה בזמן, חץ שמאלה = אחורה. F = מסך מלא
document.addEventListener("keydown", (e) => {
  if (e.key === "ArrowRight") stateIndex = Math.min(stateIndex + 1, STATES.length - 1);
  if (e.key === "ArrowLeft") stateIndex = Math.max(stateIndex - 1, 0);
  if (e.key === "f") document.documentElement.requestFullscreen();
  render();
});

// TODO: מצלמה. זיהוי פנים (MediaPipe Face Detection), וגודל הפנים קובע את stateIndex

loadData();
