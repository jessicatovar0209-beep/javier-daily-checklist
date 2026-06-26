const STORAGE_KEY = "javierDailyChecklist.v1";

const sections = [
  {
    id: "morning",
    target: "morning-list",
    items: [
      "I woke up.",
      "I brushed my teeth.",
      "I made my bed.",
      "I showered.",
      "I took Princess outside.",
      "I ate breakfast.",
      "I went to Hospital Dia."
    ]
  },
  {
    id: "after",
    target: "after-list",
    items: [
      "I came back home.",
      "I took Princess outside.",
      "I ate lunch.",
      "I took a 30-minute break."
    ]
  },
  {
    id: "afternoon",
    target: "afternoon-list",
    items: [
      "I did a 30-minute workout.",
      "I showered after my workout.",
      "I journaled for 10 minutes.",
      "I read the Bible for 1 hour.",
      "I took Princess outside around 5:30 p.m.",
      "I played with Princess for 30 minutes."
    ]
  },
  {
    id: "night",
    target: "night-list",
    items: [
      "I ate dinner.",
      "I took my prescribed medication.",
      "I prepared for rest.",
      "I thanked God for one thing today."
    ]
  },
  {
    id: "princess",
    target: "princess-list",
    items: [
      "I gave Princess love and attention today.",
      "I made sure Princess had what she needed today."
    ]
  }
];

const moods = [
  "Calm",
  "Okay",
  "Tired",
  "Sad",
  "Anxious",
  "Angry",
  "Overwhelmed",
  "Hopeful"
];

const needs = [
  "Water",
  "Food",
  "Rest",
  "Prayer",
  "A walk",
  "Talk to someone",
  "Check medication plan",
  "Write it down"
];

const encouragements = [
  "One step at a time. God is with me today.",
  "I am loved, even when I am struggling.",
  "I am enough. I can begin again.",
  "Today, I choose the next right step.",
  "God gives me strength for today.",
  "Progress does not have to be perfect.",
  "My routine is a way to care for my life.",
  "Small faithful steps matter.",
  "I can pause, breathe, and continue.",
  "I am worthy of care, structure, and peace."
];

const journalFields = [
  "journal-feeling",
  "journal-did-well",
  "journal-help",
  "journal-grateful",
  "journal-faith"
];

let state = loadState();

function freshState() {
  return {
    checks: {},
    mood: "",
    needs: [],
    medicationDoses: {},
    journal: {}
  };
}

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return {
      ...freshState(),
      ...saved,
      checks: saved?.checks || {},
      needs: Array.isArray(saved?.needs) ? saved.needs : [],
      medicationDoses: saved?.medicationDoses || {},
      journal: saved?.journal || {}
    };
  } catch {
    return freshState();
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // If storage is unavailable, the checklist still works for the current page session.
  }
}

function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function checkKey(sectionId, item) {
  return `${sectionId}:${slugify(item)}`;
}

function renderChecklist(section) {
  const list = document.getElementById(section.target);
  list.innerHTML = "";

  section.items.forEach((item) => {
    const key = checkKey(section.id, item);
    const id = `check-${key}`;
    const label = document.createElement("label");
    label.className = "check-row";
    label.setAttribute("for", id);

    const input = document.createElement("input");
    input.type = "checkbox";
    input.id = id;
    input.checked = Boolean(state.checks[key]);
    input.addEventListener("change", () => {
      state.checks[key] = input.checked;
      saveState();
      updateProgress();
    });

    const span = document.createElement("span");
    span.textContent = item;

    label.append(input, span);
    list.append(label);
  });
}

function renderChoiceButtons(values, containerId, mode) {
  const container = document.getElementById(containerId);
  container.innerHTML = "";

  values.forEach((value) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "choice-button";
    button.textContent = value;

    if (mode === "mood") {
      button.setAttribute("role", "radio");
      button.setAttribute("aria-checked", String(state.mood === value));
      button.classList.toggle("is-selected", state.mood === value);
      button.addEventListener("click", () => {
        state.mood = state.mood === value ? "" : value;
        saveState();
        renderChoiceButtons(moods, "mood-options", "mood");
      });
    } else {
      const selected = state.needs.includes(value);
      button.setAttribute("aria-pressed", String(selected));
      button.classList.toggle("is-selected", selected);
      button.addEventListener("click", () => {
        if (state.needs.includes(value)) {
          state.needs = state.needs.filter((item) => item !== value);
        } else {
          state.needs = [...state.needs, value];
        }
        saveState();
        renderChoiceButtons(needs, "need-options", "need");
      });
    }

    container.append(button);
  });
}

function bindMedication() {
  document.querySelectorAll("[data-med-key]").forEach((input) => {
    const key = input.dataset.medKey;
    input.checked = Boolean(state.medicationDoses[key]);
    input.addEventListener("change", () => {
      state.medicationDoses[key] = input.checked;
      saveState();
    });
  });
}

function bindJournal() {
  journalFields.forEach((fieldId) => {
    const field = document.getElementById(fieldId);
    field.value = state.journal[fieldId] || "";
    field.addEventListener("input", () => {
      state.journal[fieldId] = field.value;
      saveState();
    });
  });
}

function updateProgress() {
  let total = 0;
  let completed = 0;

  sections.forEach((section) => {
    let sectionDone = 0;

    section.items.forEach((item) => {
      const done = Boolean(state.checks[checkKey(section.id, item)]);
      total += 1;
      if (done) {
        completed += 1;
        sectionDone += 1;
      }
    });

    const count = document.querySelector(`[data-count-for="${section.id}"]`);
    if (count) {
      count.textContent = `${sectionDone} of ${section.items.length}`;
    }
  });

  const percent = total ? Math.round((completed / total) * 100) : 0;
  document.getElementById("progress-count").textContent = `${completed} of ${total}`;
  document.getElementById("progress-bar").style.width = `${percent}%`;
}

function setTodayAndEncouragement() {
  const now = new Date();
  const label = new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric"
  }).format(now);

  document.getElementById("today-label").textContent = label;
  const index = Math.floor(now.setHours(0, 0, 0, 0) / 86400000) % encouragements.length;
  document.getElementById("daily-message").textContent = encouragements[index];
}

function resetForNewDay() {
  const confirmed = window.confirm("Reset today's checklist, mood, needs, journal, and medication checks for a new day?");
  if (!confirmed) {
    return;
  }

  state = {
    ...freshState()
  };
  saveState();
  document.querySelectorAll('input[type="checkbox"]').forEach((input) => {
    input.checked = false;
  });
  bindJournal();
  renderChoiceButtons(moods, "mood-options", "mood");
  renderChoiceButtons(needs, "need-options", "need");
  updateProgress();
}

function init() {
  setTodayAndEncouragement();
  sections.forEach(renderChecklist);
  renderChoiceButtons(moods, "mood-options", "mood");
  renderChoiceButtons(needs, "need-options", "need");
  bindMedication();
  bindJournal();
  updateProgress();
  document.getElementById("reset-button").addEventListener("click", resetForNewDay);
}

init();
