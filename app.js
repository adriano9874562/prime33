const ROOMS_DATA = [
  { id: "C-101", floor: "Piso 1", capacity: 4, equipment: "Pizarra acrílica + Tomacorrientes", status: "free", remaining: null },
  { id: "C-104", floor: "Piso 1", capacity: 6, equipment: "Pantalla TV 50\" + Pizarra", status: "warning", remaining: "08 min restantes" },
  { id: "C-202", floor: "Piso 2", capacity: 4, equipment: "Pizarra acrílica + Aire acondicionado", status: "free", remaining: null },
  { id: "C-205", floor: "Piso 2", capacity: 6, equipment: "Pantalla TV + HDMI + Pizarra", status: "busy", remaining: "52 min restantes" },
  { id: "C-301", floor: "Piso 3", capacity: 4, equipment: "Monitor colaborativo + Pizarra", status: "free", remaining: null },
  { id: "C-308", floor: "Piso 3", capacity: 8, equipment: "Mesa amplia + Doble pizarra", status: "free", remaining: null },
  { id: "C-402", floor: "Piso 4", capacity: 6, equipment: "Pantalla TV 55\" + Pizarra", status: "warning", remaining: "05 min restantes" }
];

let bookings = JSON.parse(localStorage.getItem("bibliocubo_reservas")) || [];
let selectedRoom = null;

const floorSelect = document.getElementById("filter-floor");
const capacitySelect = document.getElementById("filter-capacity");
const dateInput = document.getElementById("booking-date");
const availableList = document.getElementById("available-rooms-list");
const confirmBtn = document.getElementById("confirm-booking-btn");

const today = new Date().toISOString().split("T")[0];
dateInput.min = today;
dateInput.value = today;

function renderAvailableRooms() {
  const floor = floorSelect.value;
  const minCap = parseInt(capacitySelect.value, 10);

  const filtered = ROOMS_DATA.filter(room => {
    const matchFloor = floor === "Todos" || room.floor === floor;
    const matchCap = room.capacity >= minCap;
    const isAvailable = room.status !== "busy";
    return matchFloor && matchCap && isAvailable;
  });

  availableList.innerHTML = "";
  selectedRoom = null;
  confirmBtn.disabled = true;
  document.getElementById("selected-room-info").textContent = "Selecciona un cubículo disponible de la lista.";

  if (filtered.length === 0) {
    availableList.innerHTML = `<p class="card">No hay cubículos libres con esos filtros. Prueba otro piso o capacidad.</p>`;
    return;
  }

  filtered.forEach((room, idx) => {
    const item = document.createElement("div");
    item.className = "room-item";
    const statusLabel = room.status === "free"
      ? `<span class="badge badge-free">Disponible ahora</span>`
      : `<span class="badge badge-warning">Libera en ${room.remaining}</span>`;

    item.innerHTML = `
      <div>
        ${statusLabel}
        <h4>Cubículo ${room.id} — ${room.floor}</h4>
        <small>${room.equipment}</small>
      </div>
      <div style="text-align:right;">
        <strong>${room.capacity} pers.</strong><br/>
        <small class="muted-text">Máx. 2h</small>
      </div>
    `;
    item.addEventListener("click", () => selectRoom(room, item));
    availableList.appendChild(item);

    if (idx === 0) selectRoom(room, item);
  });
}

function selectRoom(room, element) {
  document.querySelectorAll(".room-item").forEach(el => el.classList.remove("active"));
  element.classList.add("active");
  selectedRoom = room;
  confirmBtn.disabled = false;
  document.getElementById("selected-room-info").textContent =
    `Cubículo ${room.id} (${room.floor} • Capacidad: ${room.capacity} personas)`;
}

document.getElementById("filter-form").addEventListener("submit", (e) => {
  e.preventDefault();
  renderAvailableRooms();
});

confirmBtn.addEventListener("click", () => {
  const code = document.getElementById("student-code").value.trim().toUpperCase();
  const leader = document.getElementById("group-leader").value.trim();
  const slot = document.getElementById("time-slot").value;

  if (!selectedRoom || !code || !leader) {
    alert("Ingresa tu código de estudiante y el nombre del responsable.");
    return;
  }

  const accessPin = Math.floor(1000 + Math.random() * 9000);
  const newBooking = {
    id: Date.now(),
    roomId: selectedRoom.id,
    floor: selectedRoom.floor,
    capacity: selectedRoom.capacity,
    date: dateInput.value,
    slot,
    studentCode: code,
    leader,
    pin: accessPin,
    checkedIn: false
  };

  bookings.push(newBooking);
  localStorage.setItem("bibliocubo_reservas", JSON.stringify(bookings));
  renderMyBookings();

  const feedback = document.getElementById("booking-feedback");
  feedback.textContent = `¡Reserva confirmada para ${selectedRoom.id}! Código de ingreso: ${accessPin} (ver en "Mis Salas").`;
  feedback.classList.remove("hidden");
});

function renderLiveRooms() {
  const grid = document.getElementById("live-rooms-grid");
  grid.innerHTML = ROOMS_DATA.map(r => {
    let badgeClass = "badge-free";
    let statusText = "Libre para reservar";
    if (r.status === "warning") {
      badgeClass = "badge-warning";
      statusText = `Alerta vencimiento (${r.remaining})`;
    } else if (r.status === "busy") {
      badgeClass = "badge-busy";
      statusText = `Ocupado (${r.remaining})`;
    }

    return `
      <article class="card">
        <span class="badge ${badgeClass}">${statusText}</span>
        <h3>Cubículo ${r.id} (${r.floor})</h3>
        <p class="muted-text">Capacidad: ${r.capacity} estudiantes • ${r.equipment}</p>
        ${r.status !== "busy"
          ? `<button class="btn-outline" onclick="quickPickRoom('${r.id}')">Seleccionar cubículo</button>`
          : ""}
      </article>
    `;
  }).join("");
}

window.quickPickRoom = function(roomId) {
  floorSelect.value = "Todos";
  capacitySelect.value = "2";
  renderAvailableRooms();
  switchView("sec-reserva");
  const targetRoom = ROOMS_DATA.find(r => r.id === roomId);
  if (targetRoom) {
    selectedRoom = targetRoom;
    document.getElementById("selected-room-info").textContent =
      `Cubículo ${targetRoom.id} (${targetRoom.floor} • Capacidad: ${targetRoom.capacity} personas)`;
  }
};

function renderMyBookings() {
  const container = document.getElementById("my-bookings-list");
  document.getElementById("badge-count").textContent = bookings.length;

  if (bookings.length === 0) {
    container.innerHTML = `<p class="card">No tienes cubículos reservados actualmente.</p>`;
    return;
  }

  container.innerHTML = bookings.map(b => `
    <article class="card">
      <span class="badge ${b.checkedIn ? 'badge-free' : 'badge-warning'}">
        ${b.checkedIn ? 'INGRESO VALIDADO' : 'PENDIENTE DE INGRESO'}
      </span>
      <h3>Cubículo ${b.roomId} — ${b.floor}</h3>
      <p><small><strong>Fecha:</strong> ${b.date} | <strong>Bloque:</strong> ${b.slot}</small></p>
      <p><small><strong>Responsable:</strong> ${b.leader} (${b.studentCode})</small></p>
      <div class="pin-box">
        <small>Código de verificación en puerta:</small>
        <div class="pin-code">${b.pin}</div>
      </div>
      <div style="display:flex; gap:0.5rem;">
        ${!b.checkedIn ? `<button class="btn-verify" onclick="validateEntry(${b.id})">Validar ingreso</button>` : ""}
        <button class="btn-danger" onclick="cancelBooking(${b.id})">Liberar sala</button>
      </div>
    </article>
  `).join("");
}

window.validateEntry = function(id) {
  bookings = bookings.map(b => b.id === id ? { ...b, checkedIn: true } : b);
  localStorage.setItem("bibliocubo_reservas", JSON.stringify(bookings));
  renderMyBookings();
};

window.cancelBooking = function(id) {
  bookings = bookings.filter(b => b.id !== id);
  localStorage.setItem("bibliocubo_reservas", JSON.stringify(bookings));
  renderMyBookings();
};

document.getElementById("report-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const room = document.getElementById("report-room").value.trim().toUpperCase();
  const feedback = document.getElementById("report-feedback");
  feedback.textContent = `Alerta enviada a recepción para el cubículo ${room}. Un supervisor acudirá en breve.`;
  feedback.classList.remove("hidden");
  e.target.reset();
});

function switchView(targetId) {
  document.querySelectorAll(".view-section").forEach(sec => sec.classList.remove("active"));
  document.getElementById(targetId).classList.add("active");
  document.querySelectorAll(".nav-btn").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.target === targetId);
  });
}

document.querySelectorAll(".nav-btn").forEach(btn => {
  btn.addEventListener("click", () => switchView(btn.dataset.target));
});

renderAvailableRooms();
renderLiveRooms();
renderMyBookings();