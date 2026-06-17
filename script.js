const movingDays = [
  { id: "2026-06-20", label: "Saturday, June 20", short: "Sat, Jun 20" },
  { id: "2026-06-21", label: "Sunday, June 21", short: "Sun, Jun 21" },
  { id: "2026-06-22", label: "Monday, June 22", short: "Mon, Jun 22" }
];

const timeOptions = [
  "11:00 AM",
  "11:30 AM",
  "12:00 PM",
  "12:30 PM",
  "1:00 PM",
  "1:30 PM",
  "2:00 PM",
  "2:30 PM",
  "3:00 PM",
  "3:30 PM",
  "4:00 PM",
  "4:30 PM",
  "5:00 PM",
  "5:30 PM",
  "6:00 PM"
];

const storageKey = "maggie-moving-rsvps-v1";
const form = document.querySelector("#rsvp");
const daySelect = document.querySelector("#day");
const startSelect = document.querySelector("#start");
const dayList = document.querySelector("#day-list");
const message = document.querySelector("#form-message");
const clearAll = document.querySelector("#clear-all");

let rsvps = readRsvps();

function readRsvps() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function saveRsvps() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(rsvps));
  } catch {
    showMessage("This browser could not save locally.");
  }
}

function createId() {
  if (crypto?.randomUUID) {
    return crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function fillSelect(select, options) {
  select.innerHTML = options
    .map((option) => `<option value="${option.value}">${option.label}</option>`)
    .join("");
}

function setupForm() {
  fillSelect(
    daySelect,
    movingDays.map((day) => ({ value: day.id, label: day.label }))
  );

  fillSelect(
    startSelect,
    timeOptions.map((time) => ({ value: time, label: time }))
  );

  startSelect.value = "11:00 AM";
}

function timeIndex(time) {
  return timeOptions.indexOf(time);
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    };
    return entities[character];
  });
}

function renderSchedule() {
  dayList.innerHTML = movingDays
    .map((day) => {
      const dayRsvps = rsvps
        .filter((rsvp) => rsvp.day === day.id)
        .sort((a, b) => timeIndex(a.start) - timeIndex(b.start));

      const helpers = dayRsvps.length === 1 ? "1 helper" : `${dayRsvps.length} helpers`;
      const rsvpMarkup = dayRsvps.length
        ? dayRsvps.map(renderRsvp).join("")
        : `<p class="empty-state">No one yet. This day is ready for its first lovely helper.</p>`;

      return `
        <article class="day-card">
          <div class="date-block">
            <strong>${day.short}</strong>
            <span>11 AM-6 PM</span>
            <div class="helper-count">${helpers}</div>
          </div>
          <div class="rsvp-list">${rsvpMarkup}</div>
        </article>
      `;
    })
    .join("");
}

function renderRsvp(rsvp) {
  const note = rsvp.note ? ` · ${escapeHtml(rsvp.note)}` : "";

  return `
    <div class="rsvp-item">
      <div class="rsvp-person">
        <strong>${escapeHtml(rsvp.name)}</strong>
        <span>Arriving at ${rsvp.start}${note}</span>
      </div>
      <button class="remove-button" type="button" aria-label="Remove ${escapeHtml(rsvp.name)}" data-id="${rsvp.id}">×</button>
    </div>
  `;
}

function showMessage(text) {
  message.textContent = text;
  window.setTimeout(() => {
    if (message.textContent === text) {
      message.textContent = "";
    }
  }, 3200);
}

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const formData = new FormData(form);
  const name = String(formData.get("name") || "").trim();
  const day = String(formData.get("day"));
  const start = String(formData.get("start"));
  const note = String(formData.get("note") || "").trim();

  if (!name) {
    showMessage("Please add your name.");
    return;
  }

  rsvps.push({
    id: createId(),
    name,
    day,
    start,
    note
  });

  saveRsvps();
  renderSchedule();
  form.reset();
  startSelect.value = "11:00 AM";
  showMessage("Saved. Pastry destiny updated.");
});

dayList.addEventListener("click", (event) => {
  const button = event.target.closest(".remove-button");

  if (!button) {
    return;
  }

  rsvps = rsvps.filter((rsvp) => rsvp.id !== button.dataset.id);
  saveRsvps();
  renderSchedule();
  showMessage("Removed.");
});

clearAll.addEventListener("click", () => {
  rsvps = [];
  saveRsvps();
  renderSchedule();
  showMessage("All RSVPs cleared.");
});

setupForm();
renderSchedule();
