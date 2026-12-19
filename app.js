const STORAGE_KEY = "challenge-on-habits";

const iconMap = {
  book: "📚",
  water: "💧",
  run: "🏃",
  pen: "✏️",
  sleep: "🌙"
};

const defaultHabits = [
  { id: "1", name: "독서 20분", icon: "book", goal: 30, streak: 12, checked: true, completions: ["2026-12-19"] },
  { id: "2", name: "물 1L 마시기", icon: "water", goal: 30, streak: 6, checked: false, completions: [] },
  { id: "3", name: "영어 단어 외우기", icon: "pen", goal: 21, streak: 8, checked: true, completions: ["2026-12-19"] }
];

const today = new Date();
const todayKey = toDateKey(today);

function toDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function loadHabits() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (Array.isArray(saved)) return saved;
  } catch (_) {}
  return defaultHabits;
}

let habits = loadHabits();

function saveHabits() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(habits));
}

function renderDate() {
  const label = today.toLocaleDateString("ko-KR", {
    month: "long",
    day: "numeric",
    weekday: "long"
  });
  document.querySelector("#todayLabel").textContent = label;

  const monday = new Date(today);
  const weekday = today.getDay();
  const diff = weekday === 0 ? -6 : 1 - weekday;
  monday.setDate(today.getDate() + diff);

  const dayNames = ["월", "화", "수", "목", "금", "토", "일"];
  const weekHtml = dayNames.map((name, index) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + index);
    const key = toDateKey(date);
    const isToday = key === todayKey;
    const hasCompletion = habits.some(habit => habit.completions?.includes(key));
    return `
      <div class="week-day ${isToday ? "today" : ""} ${hasCompletion ? "done" : ""}">
        <span>${name}</span>
        <span class="day-dot">${date.getDate()}</span>
      </div>
    `;
  }).join("");
  document.querySelector("#weekDays").innerHTML = weekHtml;
}

function renderHabits() {
  const list = document.querySelector("#habitList");

  if (habits.length === 0) {
    list.innerHTML = '<div class="empty-state">아직 습관이 없어요.<br />첫 챌린지를 만들어볼까요?</div>';
  } else {
    list.innerHTML = habits.map(habit => {
      const isChecked = habit.completions?.includes(todayKey) || habit.checked;
      return `
        <article class="habit-card">
          <div class="habit-icon" aria-hidden="true">${iconMap[habit.icon] || "✅"}</div>
          <div class="habit-info">
            <h3>${escapeHtml(habit.name)}</h3>
            <div class="streak">🔥 연속 <strong>${habit.streak}일</strong> · 목표 ${habit.goal}일</div>
          </div>
          <button class="check-button ${isChecked ? "checked" : ""}" type="button" data-id="${habit.id}" aria-label="${escapeHtml(habit.name)} 완료 체크">
            <svg viewBox="0 0 24 24"><path d="m5 12 4.5 4.5L19 7"/></svg>
          </button>
        </article>
      `;
    }).join("");
  }

  const completed = habits.filter(habit =>
    habit.completions?.includes(todayKey) || habit.checked
  ).length;
  const percent = habits.length ? Math.round((completed / habits.length) * 100) : 0;
  document.querySelector("#progressFill").style.width = `${percent}%`;
  document.querySelector("#progressText").textContent = `${percent}%`;
  renderDate();
}

function escapeHtml(value) {
  const div = document.createElement("div");
  div.textContent = value;
  return div.innerHTML;
}

function showToast(message) {
  const toast = document.querySelector("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 1800);
}

const dialog = document.querySelector("#habitDialog");

function openDialog() {
  if (typeof dialog.showModal === "function") dialog.showModal();
  else dialog.setAttribute("open", "");
  setTimeout(() => document.querySelector("#habitName").focus(), 50);
}

["#openAddTop", "#openAddInline", "#openAddFab"].forEach(selector => {
  document.querySelector(selector).addEventListener("click", openDialog);
});

document.querySelector("#closeDialog").addEventListener("click", () => dialog.close());

document.querySelector("#habitForm").addEventListener("submit", event => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const name = String(form.get("name")).trim();
  const goal = Number(form.get("goal"));
  const icon = String(form.get("icon"));
  if (!name) return;

  habits.unshift({
    id: `${Date.now()}`,
    name,
    icon,
    goal,
    streak: 0,
    checked: false,
    completions: []
  });
  saveHabits();
  renderHabits();
  event.currentTarget.reset();
  dialog.close();
  showToast("새 습관이 추가됐어요!");
});

document.querySelector("#habitList").addEventListener("click", event => {
  const button = event.target.closest(".check-button");
  if (!button) return;
  const habit = habits.find(item => item.id === button.dataset.id);
  if (!habit) return;

  habit.completions ||= [];
  const index = habit.completions.indexOf(todayKey);
  if (index >= 0) {
    habit.completions.splice(index, 1);
    habit.checked = false;
    habit.streak = Math.max(0, habit.streak - 1);
  } else {
    habit.completions.push(todayKey);
    habit.checked = true;
    habit.streak += 1;
    showToast("오늘도 완료! 잘했어요 🔥");
  }
  saveHabits();
  renderHabits();
});

document.querySelectorAll(".nav-item").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".nav-item").forEach(item => item.classList.remove("active"));
    button.classList.add("active");
    if (button.dataset.view !== "today") showToast("첫 버전에서는 오늘 화면만 준비됐어요");
  });
});

renderHabits();
