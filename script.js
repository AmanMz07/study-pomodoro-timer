"use strict";

/* FocusStudy — Pomodoro Timer with Tasks
   A small study tool: Pomodoro timer, subject-tagged tasks,
   per-task pomodoro counting and daily focus statistics.
   All data is stored locally in the browser (localStorage). */

const STORAGE_KEYS = {
  tasks: "focusstudy.tasks",
  settings: "focusstudy.settings",
  stats: "focusstudy.stats",
  theme: "focusstudy.theme",
  activeTask: "focusstudy.activeTaskId",
};

const MODES = {
  focus: { label: "Focus", settingKey: "focusMinutes" },
  shortBreak: { label: "Short Break", settingKey: "shortBreakMinutes" },
  longBreak: { label: "Long Break", settingKey: "longBreakMinutes" },
};

const RING_CIRCUMFERENCE = 2 * Math.PI * 96;

const els = {
  timeDisplay: document.getElementById("timeDisplay"),
  sessionLabel: document.getElementById("sessionLabel"),
  ringProgress: document.getElementById("ringProgress"),
  startPauseBtn: document.getElementById("startPauseBtn"),
  resetBtn: document.getElementById("resetBtn"),
  skipBtn: document.getElementById("skipBtn"),
  modeTabs: document.querySelectorAll(".mode-tab"),
  focusMinutes: document.getElementById("focusMinutes"),
  shortBreakMinutes: document.getElementById("shortBreakMinutes"),
  longBreakMinutes: document.getElementById("longBreakMinutes"),
  statSessions: document.getElementById("statSessions"),
  statMinutes: document.getElementById("statMinutes"),
  statTasks: document.getElementById("statTasks"),
  taskForm: document.getElementById("taskForm"),
  taskInput: document.getElementById("taskInput"),
  subjectSelect: document.getElementById("subjectSelect"),
  taskList: document.getElementById("taskList"),
  emptyTasks: document.getElementById("emptyTasks"),
  activeTaskLabel: document.getElementById("activeTaskLabel"),
  clearDoneBtn: document.getElementById("clearDoneBtn"),
  themeToggle: document.getElementById("themeToggle"),
};

/* ---------- state ---------- */

function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveJSON(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

const settings = Object.assign(
  { focusMinutes: 25, shortBreakMinutes: 5, longBreakMinutes: 15 },
  loadJSON(STORAGE_KEYS.settings, {})
);

let tasks = loadJSON(STORAGE_KEYS.tasks, []);
let activeTaskId = localStorage.getItem(STORAGE_KEYS.activeTask) || null;

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

let stats = loadJSON(STORAGE_KEYS.stats, { date: todayKey(), sessions: 0, focusMinutes: 0 });
if (stats.date !== todayKey()) {
  stats = { date: todayKey(), sessions: 0, focusMinutes: 0 };
  saveJSON(STORAGE_KEYS.stats, stats);
}

let currentMode = "focus";
let totalSeconds = settings.focusMinutes * 60;
let remainingSeconds = totalSeconds;
let timerId = null;
let focusSessionsInCycle = 0;

/* ---------- timer ---------- */

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
}

function renderTimer() {
  els.timeDisplay.textContent = formatTime(remainingSeconds);
  const fraction = totalSeconds > 0 ? remainingSeconds / totalSeconds : 0;
  els.ringProgress.style.strokeDashoffset = String(RING_CIRCUMFERENCE * (1 - fraction));
  document.title = formatTime(remainingSeconds) + " · " + MODES[currentMode].label + " — FocusStudy";
}

function setMode(mode, announce) {
  stopTimer();
  currentMode = mode;
  totalSeconds = settings[MODES[mode].settingKey] * 60;
  remainingSeconds = totalSeconds;
  els.modeTabs.forEach((tab) => tab.classList.toggle("active", tab.dataset.mode === mode));
  els.sessionLabel.textContent = announce || defaultLabel();
  renderTimer();
}

function defaultLabel() {
  if (currentMode === "focus") {
    const task = tasks.find((t) => t.id === activeTaskId);
    return task ? "Focusing on: " + task.title : "Ready to focus";
  }
  return currentMode === "shortBreak" ? "Take a short break" : "Take a long break, you earned it";
}

function startTimer() {
  if (timerId !== null) return;
  timerId = setInterval(tick, 1000);
  els.startPauseBtn.textContent = "⏸ Pause";
  els.sessionLabel.textContent =
    currentMode === "focus" ? defaultLabel() : "Break in progress…";
}

function stopTimer() {
  if (timerId !== null) {
    clearInterval(timerId);
    timerId = null;
  }
  els.startPauseBtn.textContent = "▶ Start";
}

function tick() {
  if (remainingSeconds > 0) {
    remainingSeconds -= 1;
    renderTimer();
    return;
  }
  completeSession();
}

function completeSession() {
  stopTimer();
  playBeep();
  notify(MODES[currentMode].label + " finished!");

  if (currentMode === "focus") {
    focusSessionsInCycle += 1;
    stats.sessions += 1;
    stats.focusMinutes += settings.focusMinutes;
    saveJSON(STORAGE_KEYS.stats, stats);

    const task = tasks.find((t) => t.id === activeTaskId);
    if (task) {
      task.pomodoros += 1;
      saveJSON(STORAGE_KEYS.tasks, tasks);
      renderTasks();
    }
    renderStats();

    const nextMode = focusSessionsInCycle % 4 === 0 ? "longBreak" : "shortBreak";
    setMode(nextMode, "Focus session complete. Time for a break!");
  } else {
    setMode("focus", "Break over. Ready for the next focus session?");
  }
}

function playBeep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [0, 0.25, 0.5].forEach((offset) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.15, ctx.currentTime + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + offset + 0.2);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + offset);
      osc.stop(ctx.currentTime + offset + 0.2);
    });
  } catch {
    /* audio not available — ignore */
  }
}

function notify(message) {
  if ("Notification" in window && Notification.permission === "granted") {
    new Notification("FocusStudy", { body: message });
  }
}

/* ---------- tasks ---------- */

function renderTasks() {
  els.taskList.innerHTML = "";
  els.emptyTasks.style.display = tasks.length ? "none" : "block";

  tasks.forEach((task) => {
    const li = document.createElement("li");
    li.className =
      "task-item" + (task.done ? " done" : "") + (task.id === activeTaskId ? " active" : "");

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "task-check";
    checkbox.checked = task.done;
    checkbox.setAttribute("aria-label", "Mark task complete");
    checkbox.addEventListener("click", (event) => event.stopPropagation());
    checkbox.addEventListener("change", () => {
      task.done = checkbox.checked;
      saveJSON(STORAGE_KEYS.tasks, tasks);
      renderTasks();
      renderStats();
    });

    const main = document.createElement("div");
    main.className = "task-main";

    const title = document.createElement("div");
    title.className = "task-title";
    title.textContent = task.title;

    const meta = document.createElement("div");
    meta.className = "task-meta";
    const subjectBadge = document.createElement("span");
    subjectBadge.className = "badge";
    subjectBadge.textContent = task.subject;
    const pomodoroBadge = document.createElement("span");
    pomodoroBadge.className = "badge pomodoros";
    pomodoroBadge.textContent = "🍅 " + task.pomodoros;
    meta.append(subjectBadge, pomodoroBadge);

    main.append(title, meta);

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "task-delete";
    deleteBtn.textContent = "🗑";
    deleteBtn.setAttribute("aria-label", "Delete task");
    deleteBtn.addEventListener("click", (event) => {
      event.stopPropagation();
      tasks = tasks.filter((t) => t.id !== task.id);
      if (activeTaskId === task.id) setActiveTask(null);
      saveJSON(STORAGE_KEYS.tasks, tasks);
      renderTasks();
      renderStats();
    });

    li.append(checkbox, main, deleteBtn);
    li.addEventListener("click", () => setActiveTask(task.id === activeTaskId ? null : task.id));
    els.taskList.appendChild(li);
  });

  renderActiveTaskLabel();
}

function renderActiveTaskLabel() {
  const task = tasks.find((t) => t.id === activeTaskId);
  if (task) {
    els.activeTaskLabel.innerHTML = "Active task: <strong></strong>";
    els.activeTaskLabel.querySelector("strong").textContent = task.title;
  } else {
    els.activeTaskLabel.textContent = "No active task selected. Click a task to focus on it.";
  }
  if (currentMode === "focus" && timerId === null) {
    els.sessionLabel.textContent = defaultLabel();
  }
}

function setActiveTask(id) {
  activeTaskId = id;
  if (id) {
    localStorage.setItem(STORAGE_KEYS.activeTask, id);
  } else {
    localStorage.removeItem(STORAGE_KEYS.activeTask);
  }
  renderTasks();
}

function renderStats() {
  els.statSessions.textContent = stats.sessions;
  els.statMinutes.textContent = stats.focusMinutes;
  const done = tasks.filter((t) => t.done).length;
  els.statTasks.textContent = done + "/" + tasks.length;
}

/* ---------- events ---------- */

els.startPauseBtn.addEventListener("click", () => {
  if ("Notification" in window && Notification.permission === "default") {
    Notification.requestPermission();
  }
  if (timerId === null) {
    startTimer();
  } else {
    stopTimer();
    els.sessionLabel.textContent = "Paused";
  }
});

els.resetBtn.addEventListener("click", () => setMode(currentMode));
els.skipBtn.addEventListener("click", () => {
  stopTimer();
  completeSession();
});

els.modeTabs.forEach((tab) => {
  tab.addEventListener("click", () => setMode(tab.dataset.mode));
});

[
  ["focusMinutes", els.focusMinutes],
  ["shortBreakMinutes", els.shortBreakMinutes],
  ["longBreakMinutes", els.longBreakMinutes],
].forEach(([key, input]) => {
  input.value = settings[key];
  input.addEventListener("change", () => {
    const value = Math.max(1, Math.min(180, parseInt(input.value, 10) || settings[key]));
    input.value = value;
    settings[key] = value;
    saveJSON(STORAGE_KEYS.settings, settings);
    if (MODES[currentMode].settingKey === key && timerId === null) {
      setMode(currentMode);
    }
  });
});

els.taskForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const title = els.taskInput.value.trim();
  if (!title) return;
  const task = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
    title,
    subject: els.subjectSelect.value,
    done: false,
    pomodoros: 0,
    createdAt: new Date().toISOString(),
  };
  tasks.unshift(task);
  saveJSON(STORAGE_KEYS.tasks, tasks);
  els.taskInput.value = "";
  if (!activeTaskId) {
    setActiveTask(task.id);
  } else {
    renderTasks();
  }
  renderStats();
});

els.clearDoneBtn.addEventListener("click", () => {
  tasks = tasks.filter((t) => !t.done);
  if (!tasks.some((t) => t.id === activeTaskId)) setActiveTask(null);
  saveJSON(STORAGE_KEYS.tasks, tasks);
  renderTasks();
  renderStats();
});

/* ---------- theme ---------- */

function applyTheme(theme) {
  document.body.classList.toggle("dark", theme === "dark");
  els.themeToggle.textContent = theme === "dark" ? "☀️" : "🌙";
  localStorage.setItem(STORAGE_KEYS.theme, theme);
}

els.themeToggle.addEventListener("click", () => {
  applyTheme(document.body.classList.contains("dark") ? "light" : "dark");
});

/* ---------- init ---------- */

applyTheme(localStorage.getItem(STORAGE_KEYS.theme) || "light");
setMode("focus");
renderTasks();
renderStats();
