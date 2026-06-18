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

const supabaseUrl = "https://zcrfqdpqucglevjgogsg.supabase.co";
const supabaseKey = "sb_publishable_a7h25CdYuXPdopgHCJDf1A_UL4Q8i_K";
const supabaseClient = window.supabase.createClient(supabaseUrl, supabaseKey);
const form = document.querySelector("#rsvp");
const daySelect = document.querySelector("#day");
const startSelect = document.querySelector("#start");
const dayList = document.querySelector("#day-list");
const message = document.querySelector("#form-message");
const refreshButton = document.querySelector("#refresh-rsvps");
const submitButton = form.querySelector(".submit-button");

let rsvps = [];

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

async function loadRsvps() {
  dayList.innerHTML = `<p class="schedule-status">Loading everyone's plans...</p>`;
  refreshButton.disabled = true;

  const { data, error } = await supabaseClient
    .from("rsvps")
    .select("id, name, day, start_time, note, created_at")
    .order("created_at", { ascending: true });

  refreshButton.disabled = false;

  if (error) {
    dayList.innerHTML = `<p class="schedule-status error">The schedule could not load. Please refresh and try again.</p>`;
    return;
  }

  rsvps = data.map((rsvp) => ({
    ...rsvp,
    start: rsvp.start_time
  }));
  renderSchedule();
}

form.addEventListener("submit", async (event) => {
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

  submitButton.disabled = true;
  submitButton.textContent = "Saving...";

  const { error } = await supabaseClient.from("rsvps").insert({
    name,
    day,
    start_time: start,
    note
  });

  submitButton.disabled = false;
  submitButton.innerHTML = `<span class="button-icon" aria-hidden="true">+</span> Save RSVP`;

  if (error) {
    showMessage("Could not save. Please try again.");
    return;
  }

  form.reset();
  startSelect.value = "11:00 AM";
  showMessage("Saved. Pastry destiny updated.");
  await loadRsvps();
});

refreshButton.addEventListener("click", loadRsvps);

setupForm();
loadRsvps();
