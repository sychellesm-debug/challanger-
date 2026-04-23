const CHALLENGES = {
  easy: [
    { text: "Drink a full glass of water 💧",         timed: false },
    { text: "Write 3 things you're grateful for 🙏",  timed: false },
    { text: "Send a kind message to a friend 💌",      timed: false },
    { text: "Smile at yourself in the mirror 😊",      timed: false },
    { text: "Close your eyes and take 5 deep breaths 😮‍💨", timed: true, seconds: 30 },
    { text: "Put your phone down for 5 minutes 📵",    timed: true, seconds: 300 },
    { text: "Learn one new word and write it down 📚", timed: false },
    { text: "Tidy one small area of your space 🧹",    timed: false },
  ],
  medium: [
    { text: "Do 10 push-ups 💪",                       timed: false },
    { text: "Do 20 jumping jacks 🏃",                  timed: false },
    { text: "Draw something in 1 minute ✏️",            timed: true, seconds: 60 },
    { text: "Write 3 lines of a story 📖",              timed: false },
    { text: "Stretch your whole body for 1 minute 🧘", timed: true, seconds: 60 },
    { text: "Take a 5-minute walk 🚶",                  timed: true, seconds: 300 },
    { text: "Do 15 squats 🏋️",                         timed: false },
    { text: "Write a 3-sentence journal entry 📓",      timed: false },
  ],
  hard: [
    { text: "Do a 1-minute plank 🏋️",                  timed: true, seconds: 60 },
    { text: "Do 30 push-ups without stopping 🔥",      timed: false },
    { text: "Sprint on the spot for 45 seconds 🏃💨",  timed: true, seconds: 45 },
    { text: "Write an entire page about your goals 📝",timed: false },
    { text: "Do 3 sets of 15 sit-ups 💥",               timed: false },
    { text: "Hold a wall-sit for 45 seconds 🦵",        timed: true, seconds: 45 },
    { text: "No social media for 1 hour 🚫📱",         timed: true, seconds: 3600 },
    { text: "Do 50 jumping jacks without stopping 🔥", timed: false },
  ],
};

const KEYS = {
  NAME:            "dcg_name",
  CURRENT:         "dcg_current_challenge",
  STREAK:          "dcg_streak",
  BEST_STREAK:     "dcg_best_streak",
  TOTAL_COMPLETED: "dcg_total_completed",
  LAST_DATE:       "dcg_last_completed_date",
  TODAY_COUNT:     "dcg_today_count",
  TODAY_DATE:      "dcg_today_date",
  DIFFICULTY:      "dcg_difficulty",
  THEME:           "dcg_theme",
};

const homeScreen      = document.getElementById("home-screen");
const appScreen       = document.getElementById("app-screen");
const nameInput       = document.getElementById("name-input");
const startBtn        = document.getElementById("start-btn");
const nameError       = document.getElementById("name-error");

const welcomeText     = document.getElementById("welcome-text");
const streakCount     = document.getElementById("streak-count");
const streakBadge     = document.getElementById("streak-badge");
const generateBtn     = document.getElementById("generate-btn");
const completeBtn     = document.getElementById("complete-btn");
const resetBtn        = document.getElementById("reset-btn");
const challengeBox    = document.getElementById("challenge-box");
const challengeIdle   = document.getElementById("challenge-idle");
const challengeContent= document.getElementById("challenge-content");
const challengeTextEl = document.getElementById("challenge-text");
const diffTagEl       = document.getElementById("diff-tag");
const completedMsg    = document.getElementById("completed-msg");

const totalCompletedEl= document.getElementById("total-completed");
const bestStreakEl    = document.getElementById("best-streak");
const todayCountEl    = document.getElementById("challenges-today");

const diffPills       = document.querySelectorAll(".diff-pill");

const themeToggleHome = document.getElementById("theme-toggle-home");
const themeToggleApp  = document.getElementById("theme-toggle-app");

// Timer
const timerArea       = document.getElementById("timer-area");
const timerDisplay    = document.getElementById("timer-display");
const timerStartBtn   = document.getElementById("timer-start-btn");
const timerResetBtn   = document.getElementById("timer-reset-btn");
const ringFg          = document.getElementById("ring-fg");

const RING_CIRCUMFERENCE = 213.6; // 2 * π * 34

let currentDifficulty = "easy";
let currentChallengeMeta = null; // { text, timed, seconds }

// Timer state
let timerTotal    = 0;
let timerLeft     = 0;
let timerRunning  = false;
let timerInterval = null;

function todayString() { return new Date().toISOString().slice(0, 10); }
function load(key)      { return localStorage.getItem(key); }
function save(key, val) { localStorage.setItem(key, val); }

function getPreviousDay(dateStr) {
  const d = new Date(dateStr);
  d.setDate(d.getDate() - 1);
  return d.toISOString().slice(0, 10);
}

function randomChallenge(diff, currentText) {
  const pool = CHALLENGES[diff].filter(c => c.text !== currentText);
  return pool[Math.floor(Math.random() * pool.length)];
}

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  const icon = theme === "dark" ? "🌙" : "☀️";
  document.querySelectorAll(".theme-icon").forEach(el => el.textContent = icon);
  save(KEYS.THEME, theme);
}

function toggleTheme() {
  const current = document.documentElement.getAttribute("data-theme") || "dark";
  applyTheme(current === "dark" ? "light" : "dark");
}

themeToggleHome.addEventListener("click", toggleTheme);
themeToggleApp.addEventListener("click",  toggleTheme);

diffPills.forEach(pill => {
  pill.addEventListener("click", () => {
    diffPills.forEach(p => p.classList.remove("active"));
    pill.classList.add("active");
    currentDifficulty = pill.dataset.diff;
    save(KEYS.DIFFICULTY, currentDifficulty);
  });
});

function setDifficulty(diff) {
  currentDifficulty = diff;
  diffPills.forEach(p => {
    p.classList.toggle("active", p.dataset.diff === diff);
  });
}

function showScreen(screen) {
  homeScreen.classList.remove("active");
  appScreen.classList.remove("active");
  screen.classList.add("active");
}

function showChallenge(meta, diff, saveIt = true) {
  currentChallengeMeta = meta;

  // Switch idle → content
  challengeIdle.classList.add("hidden");
  challengeContent.classList.remove("hidden");

  // Diff tag
  diffTagEl.textContent = diff.charAt(0).toUpperCase() + diff.slice(1);
  diffTagEl.className = `diff-tag ${diff}`;

  // Re-trigger animation by resetting text content
  challengeTextEl.style.animation = "none";
  challengeTextEl.offsetHeight; // reflow
  challengeTextEl.style.animation = "";
  challengeTextEl.textContent = meta.text;

  challengeBox.classList.add("has-challenge");

  // Show/hide timer
  if (meta.timed) {
    timerArea.classList.remove("hidden");
    resetTimer(meta.seconds);
  } else {
    timerArea.classList.add("hidden");
    stopTimer();
  }

  // Show Complete button
  completeBtn.classList.remove("hidden");
  completedMsg.classList.add("hidden");

  if (saveIt) {
    save(KEYS.CURRENT, JSON.stringify({ meta, diff }));
  }
}

generateBtn.addEventListener("click", () => {
  const currentText = currentChallengeMeta ? currentChallengeMeta.text : null;
  const meta = randomChallenge(currentDifficulty, currentText);
  showChallenge(meta, currentDifficulty, true);
  playSound("generate");
});

completeBtn.addEventListener("click", () => {
  const today = todayString();

  // Streak
  const lastDate  = load(KEYS.LAST_DATE);
  let streak      = parseInt(load(KEYS.STREAK)      || "0", 10);
  let bestStreak  = parseInt(load(KEYS.BEST_STREAK)  || "0", 10);

  if (lastDate === today) {
    // same day, no streak change
  } else if (lastDate === getPreviousDay(today)) {
    streak += 1;
  } else {
    streak = 1;
  }
  if (streak > bestStreak) bestStreak = streak;

  save(KEYS.LAST_DATE,    today);
  save(KEYS.STREAK,       streak);
  save(KEYS.BEST_STREAK,  bestStreak);

  // Total
  const total = parseInt(load(KEYS.TOTAL_COMPLETED) || "0", 10) + 1;
  save(KEYS.TOTAL_COMPLETED, total);

  // Today count
  const storedDate = load(KEYS.TODAY_DATE);
  const todayCount = (storedDate === today)
    ? parseInt(load(KEYS.TODAY_COUNT) || "0", 10) + 1
    : 1;
  save(KEYS.TODAY_COUNT, todayCount);
  save(KEYS.TODAY_DATE,  today);

  // Clear saved challenge
  localStorage.removeItem(KEYS.CURRENT);

  // Stop timer
  stopTimer();
  timerArea.classList.add("hidden");

  // UI
  completeBtn.classList.add("hidden");
  completedMsg.classList.remove("hidden");
  refreshStats();

  // 🎉 Confetti!
  launchConfetti();
  playSound("complete");
});

function refreshStats() {
  const streak    = parseInt(load(KEYS.STREAK)          || "0", 10);
  const best      = parseInt(load(KEYS.BEST_STREAK)      || "0", 10);
  const total     = parseInt(load(KEYS.TOTAL_COMPLETED)  || "0", 10);
  const today     = todayString();
  const todayDate = load(KEYS.TODAY_DATE);
  const todayCnt  = (todayDate === today)
    ? parseInt(load(KEYS.TODAY_COUNT) || "0", 10)
    : 0;

  streakCount.textContent       = streak;
  streakBadge.classList.toggle("active", streak > 0);
  totalCompletedEl.textContent  = total;
  bestStreakEl.textContent      = best;
  todayCountEl.textContent      = todayCnt;
}

resetBtn.addEventListener("click", () => {
  if (!confirm("This will clear ALL your data. Are you sure?")) return;
  Object.values(KEYS).forEach(k => localStorage.removeItem(k));
  currentChallengeMeta = null;
  stopTimer();
  showScreen(homeScreen);
  nameInput.value = "";
});

startBtn.addEventListener("click", handleStart);
nameInput.addEventListener("keydown", e => { if (e.key === "Enter") handleStart(); });

function handleStart() {
  const name = nameInput.value.trim();
  if (!name) { nameError.classList.remove("hidden"); nameInput.focus(); return; }
  nameError.classList.add("hidden");
  save(KEYS.NAME, name);
  showScreen(appScreen);
  initApp();
}

function initApp() {
  const name = load(KEYS.NAME) || "Challenger";
  welcomeText.textContent = `Welcome, ${name} 👋`;

  // Restore difficulty
  const savedDiff = load(KEYS.DIFFICULTY) || "easy";
  setDifficulty(savedDiff);

  // Restore saved challenge
  const saved = load(KEYS.CURRENT);
  if (saved) {
    try {
      const { meta, diff } = JSON.parse(saved);
      showChallenge(meta, diff, false);
    } catch (_) { /* ignore corrupt data */ }
  }

  refreshStats();
}

function resetTimer(seconds) {
  stopTimer();
  timerTotal = seconds;
  timerLeft  = seconds;
  updateTimerUI(seconds, seconds);
  timerStartBtn.textContent = "▶ Start";
}

function stopTimer() {
  clearInterval(timerInterval);
  timerRunning = false;
  if (timerStartBtn) timerStartBtn.textContent = "▶ Start";
}

function updateTimerUI(left, total) {
  timerDisplay.textContent = formatTime(left);
  const fraction = total > 0 ? left / total : 1;
  const offset   = RING_CIRCUMFERENCE * (1 - fraction);
  ringFg.style.strokeDashoffset = offset;

  // Turn red in last 10 seconds
  ringFg.classList.toggle("danger", left <= 10 && left > 0);
}

timerStartBtn.addEventListener("click", () => {
  if (timerRunning) {
    stopTimer();
    timerStartBtn.textContent = "▶ Resume";
  } else {
    if (timerLeft <= 0) resetTimer(timerTotal);
    timerRunning = true;
    timerStartBtn.textContent = "⏸ Pause";
    timerInterval = setInterval(() => {
      timerLeft--;
      updateTimerUI(timerLeft, timerTotal);
      if (timerLeft <= 0) {
        stopTimer();
        timerStartBtn.textContent = "↺ Done";
        playSound("timer_done");
      }
    }, 1000);
  }
});

timerResetBtn.addEventListener("click", () => {
  if (timerTotal > 0) resetTimer(timerTotal);
});

let audioCtx = null;

function getAudioCtx() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  return audioCtx;
}

function playSound(type) {
  try {
    const ctx = getAudioCtx();

    const osc  = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    const now = ctx.currentTime;

    if (type === "generate") {
      // Short rising blip
      osc.type = "sine";
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.linearRampToValueAtTime(660, now + 0.12);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.linearRampToValueAtTime(0, now + 0.15);
      osc.start(now);
      osc.stop(now + 0.15);

    } else if (type === "complete") {
      // Happy ascending arpeggio: C E G C
      const notes = [523, 659, 784, 1047];
      notes.forEach((freq, i) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.connect(g);
        g.connect(ctx.destination);
        const t = now + i * 0.12;
        o.type = "sine";
        o.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.18, t);
        g.gain.linearRampToValueAtTime(0, t + 0.18);
        o.start(t);
        o.stop(t + 0.2);
      });

    } else if (type === "timer_done") {
      // Three short beeps
      [880, 880, 1320].forEach((freq, i) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.connect(g);
        g.connect(ctx.destination);
        const t = now + i * 0.22;
        o.type = "square";
        o.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.08, t);
        g.gain.linearRampToValueAtTime(0, t + 0.18);
        o.start(t);
        o.stop(t + 0.2);
      });
    }
  } catch (_) {
    // Audio not supported — silently ignore
  }
}

const confettiCanvas = document.getElementById("confetti-canvas");
const confettiCtx    = confettiCanvas.getContext("2d");

const COLORS = ["#e8ff3e", "#3effa0", "#ff4e4e", "#4eb5ff", "#ff9f1c", "#c77dff"];

let confettiParticles = [];
let confettiAnimId    = null;

function launchConfetti() {
  confettiCanvas.width  = window.innerWidth;
  confettiCanvas.height = window.innerHeight;
  confettiParticles     = [];

  for (let i = 0; i < 140; i++) {
    confettiParticles.push({
      x:      Math.random() * confettiCanvas.width,
      y:      -10 - Math.random() * confettiCanvas.height * 0.3,
      w:      6 + Math.random() * 8,
      h:      4 + Math.random() * 6,
      color:  COLORS[Math.floor(Math.random() * COLORS.length)],
      speed:  2.5 + Math.random() * 4,
      angle:  Math.random() * Math.PI * 2,
      spin:   (Math.random() - 0.5) * 0.15,
      drift:  (Math.random() - 0.5) * 1.5,
      opacity: 1,
    });
  }

  if (confettiAnimId) cancelAnimationFrame(confettiAnimId);
  animateConfetti();
}

function animateConfetti() {
  confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);

  confettiParticles.forEach(p => {
    p.y     += p.speed;
    p.x     += p.drift;
    p.angle += p.spin;
    if (p.y > confettiCanvas.height * 0.75) p.opacity -= 0.025;

    confettiCtx.save();
    confettiCtx.globalAlpha = Math.max(0, p.opacity);
    confettiCtx.translate(p.x, p.y);
    confettiCtx.rotate(p.angle);
    confettiCtx.fillStyle = p.color;
    confettiCtx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
    confettiCtx.restore();
  });

  confettiParticles = confettiParticles.filter(p => p.opacity > 0);

  if (confettiParticles.length > 0) {
    confettiAnimId = requestAnimationFrame(animateConfetti);
  } else {
    confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
  }
}

window.addEventListener("resize", () => {
  if (confettiParticles.length > 0) {
    confettiCanvas.width  = window.innerWidth;
    confettiCanvas.height = window.innerHeight;
  }
});

(function init() {
  // Apply saved theme
  const savedTheme = load(KEYS.THEME) || "dark";
  applyTheme(savedTheme);

  const savedName = load(KEYS.NAME);
  if (savedName) {
    showScreen(appScreen);
    initApp();
  } else {
    showScreen(homeScreen);
  }
})();