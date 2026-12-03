const STORAGE_KEYS = {
  TRIPS: "platina_v4_trips",
  PETROL: "platina_v4_petrol",
  QR_IMG: "platina_v4_qr_img",
  QR_META: "platina_v4_qr_meta",
  DEFAULT_RATE: 394
};

// Migrate older v3 data if v4 is empty
function migrateIfNeeded() {
  if (!localStorage.getItem(STORAGE_KEYS.TRIPS)) {
    const oldTrips = localStorage.getItem("platina_v3_trips") || localStorage.getItem("platina_trips");
    if (oldTrips) localStorage.setItem(STORAGE_KEYS.TRIPS, oldTrips);
  }
  if (!localStorage.getItem(STORAGE_KEYS.PETROL)) {
    const oldPetrol = localStorage.getItem("platina_v3_petrol") || localStorage.getItem("platina_petrol");
    if (oldPetrol) localStorage.setItem(STORAGE_KEYS.PETROL, oldPetrol);
  }
}

function getTrips() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.TRIPS)) || [];
  } catch {
    return [];
  }
}

function saveTrips(list) {
  localStorage.setItem(STORAGE_KEYS.TRIPS, JSON.stringify(list));
}

function getPetrol() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.PETROL)) || [];
  } catch {
    return [];
  }
}

function savePetrol(list) {
  localStorage.setItem(STORAGE_KEYS.PETROL, JSON.stringify(list));
}

function showToast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.remove("hidden");
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => t.classList.add("hidden"), 2600);
}

function todayStr() {
  const d = new Date();
  return d.toISOString().split("T")[0];
}

// Drawer Menu (☰) Controls
const menuBtn = document.getElementById("menuBtn");
const drawerMenu = document.getElementById("drawerMenu");
const drawerOverlay = document.getElementById("drawerOverlay");
const closeDrawerBtn = document.getElementById("closeDrawerBtn");

function openDrawer() {
  drawerMenu.classList.add("open");
  drawerOverlay.classList.remove("hidden");
}

function closeDrawer() {
  drawerMenu.classList.remove("open");
  drawerOverlay.classList.add("hidden");
}

menuBtn.addEventListener("click", openDrawer);
closeDrawerBtn.addEventListener("click", closeDrawer);
drawerOverlay.addEventListener("click", closeDrawer);

// Navigation Switching
function activateTab(tabId) {
  document.querySelectorAll(".tab-btn").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.tab === tabId);
  });
  document.querySelectorAll(".tab-panel").forEach(panel => {
    panel.classList.toggle("active", panel.id === tabId);
  });
  document.querySelectorAll(".drawer-item").forEach(item => {
    item.classList.toggle("active", item.dataset.nav === tabId);
  });
}

document.querySelectorAll(".tab-btn").forEach(btn => {
  btn.addEventListener("click", () => activateTab(btn.dataset.tab));
});

document.querySelectorAll(".drawer-item").forEach(item => {
  item.addEventListener("click", () => {
    const target = item.dataset.nav;
    closeDrawer();
    if (target === "dashboard") {
      activateTab("tripTab");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      activateTab(target);
      const el = document.getElementById(target);
      if (el) el.scrollIntoView({ behavior: "smooth" });
    }
  });
});

// Trip Form Live Calculation
const startKmInput = document.getElementById("startKm");
const endKmInput = document.getElementById("endKm");
const directKmInput = document.getElementById("directKm");
const tripModeInput = document.getElementById("tripMode");
const tripPreview = document.getElementById("tripPreview");

function computeTripKm() {
  const s = parseFloat(startKmInput.value);
  const e = parseFloat(endKmInput.value);
  const d = parseFloat(directKmInput.value);
  const mult = tripModeInput.value === "round" ? 2 : 1;

  if (!isNaN(s) && !isNaN(e) && e >= s) {
    return +((e - s) * mult).toFixed(1);
  }
  if (!isNaN(d) && d > 0) {
    return +(d * mult).toFixed(1);
  }
  return 0;
}

function updateTripPreview() {
  const km = computeTripKm();
  tripPreview.innerHTML = `ගණනය කළ දුර: <strong>${km.toFixed(1)} km</strong>`;
}

[startKmInput, endKmInput, directKmInput, tripModeInput].forEach(el => {
  el.addEventListener("input", updateTripPreview);
  el.addEventListener("change", updateTripPreview);
});

document.getElementById("tripForm").addEventListener("submit", e => {
  e.preventDefault();
  const km = computeTripKm();
  if (km <= 0) {
    alert("කරුණාකර නිවැරදි Start/End KM හෝ දුර (KM) ඇතුළත් කරන්න.");
    return;
  }
  const trips = getTrips();
  const entry = {
    id: Date.now(),
    date: document.getElementById("tripDate").value || todayStr(),
    mode: tripModeInput.value,
    from: document.getElementById("tripFrom").value.trim(),
    to: document.getElementById("tripTo").value.trim(),
    startKm: startKmInput.value ? parseFloat(startKmInput.value) : null,
    endKm: endKmInput.value ? parseFloat(endKmInput.value) : null,
    km: km,
    note: document.getElementById("tripNote").value.trim()
  };
  trips.unshift(entry);
  saveTrips(trips);
  e.target.reset();
  document.getElementById("tripDate").value = todayStr();
  updateTripPreview();
  renderAll();
  showToast("Trip එක සාර්ථකව save වුණා!");
});

// Petrol Form Live Calculation (Default Rs. 394/L)
const fuelAmountInput = document.getElementById("fuelAmount");
const fuelRateInput = document.getElementById("fuelRate");
const fuelPreview = document.getElementById("fuelPreview");

function updateFuelPreview() {
  const amt = parseFloat(fuelAmountInput.value);
  const rate = parseFloat(fuelRateInput.value) || STORAGE_KEYS.DEFAULT_RATE;
  const liters = !isNaN(amt) && amt > 0 ? amt / rate : 0;
  fuelPreview.innerHTML = `ලැබෙන ලීටර්: <strong>${liters.toFixed(2)} L</strong> (Rs. ${rate}/L)`;
}

[fuelAmountInput, fuelRateInput].forEach(el => {
  el.addEventListener("input", updateFuelPreview);
});

document.getElementById("petrolForm").addEventListener("submit", e => {
  e.preventDefault();
  const odo = parseFloat(document.getElementById("fuelOdo").value);
  const amount = parseFloat(fuelAmountInput.value);
  const rate = parseFloat(fuelRateInput.value) || STORAGE_KEYS.DEFAULT_RATE;
  if (isNaN(odo) || isNaN(amount) || amount <= 0) {
    alert("කරුණාකර Odometer KM සහ මුදල ඇතුළත් කරන්න.");
    return;
  }
  const liters = +(amount / rate).toFixed(3);
  const petrol = getPetrol();
  petrol.unshift({
    id: Date.now(),
    date: document.getElementById("fuelDate").value || todayStr(),
    odo: odo,
    amount: amount,
    rate: rate,
    liters: liters,
    station: document.getElementById("fuelStation").value.trim(),
    tank: document.getElementById("fuelFullTank").value
  });
  savePetrol(petrol);
  e.target.reset();
  document.getElementById("fuelDate").value = todayStr();
  document.getElementById("fuelRate").value = STORAGE_KEYS.DEFAULT_RATE;
  updateFuelPreview();
  renderAll();
  showToast("Petrol entry එක save වුණා!");
});

// My Fuel QR Image Handling
const qrFileInput = document.getElementById("qrFileInput");
const qrPlaceholder = document.getElementById("qrPlaceholder");
const qrImageWrap = document.getElementById("qrImageWrap");
const qrPreviewImg = document.getElementById("qrPreviewImg");
const qrStatusText = document.getElementById("qrStatusText");
const qrVehicleNo = document.getElementById("qrVehicleNo");
const qrBannerText = document.getElementById("qrBannerText");

qrFileInput.addEventListener("change", e => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = ev => {
    // Compress slightly via canvas so localStorage stays light and fast
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      const maxDim = 900;
      let w = img.width;
      let h = img.height;
      if (w > maxDim || h > maxDim) {
        if (w > h) {
          h = Math.round((h * maxDim) / w);
          w = maxDim;
        } else {
          w = Math.round((w * maxDim) / h);
          h = maxDim;
        }
      }
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, w, h);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.88);
      localStorage.setItem(STORAGE_KEYS.QR_IMG, dataUrl);
      renderQr();
      showToast("Fuel QR photo එක save වුණා!");
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
});

document.getElementById("saveQrMetaBtn").addEventListener("click", () => {
  localStorage.setItem(STORAGE_KEYS.QR_META, qrVehicleNo.value.trim());
  renderQr();
  showToast("වාහන අංකය save වුණා!");
});

document.getElementById("removeQrBtn").addEventListener("click", () => {
  if (confirm("Save කර ඇති QR photo එක ඉවත් කරන්නද?")) {
    localStorage.removeItem(STORAGE_KEYS.QR_IMG);
    renderQr();
    showToast("QR image එක ඉවත් කළා.");
  }
});

const qrModal = document.getElementById("qrModal");
function openQrModal() {
  const imgData = localStorage.getItem(STORAGE_KEYS.QR_IMG);
  if (!imgData) {
    activateTab("qrSection");
    document.getElementById("qrSection").scrollIntoView({ behavior: "smooth" });
    showToast("මුලින්ම ඔයාගේ QR photo එක upload කරන්න.");
    return;
  }
  document.getElementById("modalQrImg").src = imgData;
  const vNo = localStorage.getItem(STORAGE_KEYS.QR_META) || "MY FUEL QR PASS";
  document.getElementById("modalVehicleLabel").textContent = vNo || "MY FUEL QR PASS";
  qrModal.classList.remove("hidden");
}

document.getElementById("quickOpenQrBtn").addEventListener("click", openQrModal);
document.getElementById("fullScreenQrBtn").addEventListener("click", openQrModal);
document.getElementById("closeQrModalBtn").addEventListener("click", () => {
  qrModal.classList.add("hidden");
});
qrModal.addEventListener("click", e => {
  if (e.target === qrModal) qrModal.classList.add("hidden");
});

function renderQr() {
  const imgData = localStorage.getItem(STORAGE_KEYS.QR_IMG);
  const vNo = localStorage.getItem(STORAGE_KEYS.QR_META) || "";
  qrVehicleNo.value = vNo;
  qrBannerText.textContent = vNo ? `FUEL QR • ${vNo}` : "MY FUEL PASS QR";

  if (imgData) {
    qrPlaceholder.classList.add("hidden");
    qrImageWrap.classList.remove("hidden");
    qrPreviewImg.src = imgData;
    qrStatusText.textContent = vNo ? `Saved (${vNo}) — Tap කර Full Screen පෙන්වන්න` : "QR Saved — Tap කර Full Screen පෙන්වන්න";
  } else {
    qrPlaceholder.classList.remove("hidden");
    qrImageWrap.classList.add("hidden");
    qrStatusText.textContent = "Menu (☰) → My Fuel QR වෙතින් QR image එක add කරන්න";
  }
}

// Backup Export & Restore
document.getElementById("exportBackupBtn").addEventListener("click", () => {
  const payload = {
    app: "Platina Tracker v4",
    exportedAt: new Date().toISOString(),
    trips: getTrips(),
    petrol: getPetrol(),
    qrImg: localStorage.getItem(STORAGE_KEYS.QR_IMG) || null,
    qrMeta: localStorage.getItem(STORAGE_KEYS.QR_META) || ""
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `platina_tracker_v4_backup_${todayStr()}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast("Backup file එක download වුණා!");
});

document.getElementById("importBackupInput").addEventListener("change", e => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = ev => {
    try {
      const data = JSON.parse(ev.target.result);
      if (Array.isArray(data.trips)) saveTrips(data.trips);
      if (Array.isArray(data.petrol)) savePetrol(data.petrol);
      if (data.qrImg) localStorage.setItem(STORAGE_KEYS.QR_IMG, data.qrImg);
      if (typeof data.qrMeta === "string") localStorage.setItem(STORAGE_KEYS.QR_META, data.qrMeta);
      renderAll();
      showToast("Backup දත්ත සාර්ථකව restore වුණා!");
    } catch {
      alert("වැරදි backup file එකක්. කරුණාකර නිවැරදි .json file එක තෝරන්න.");
    }
  };
  reader.readAsText(file);
});

// Delete Handlers
window.deleteTrip = function(id) {
  if (!confirm("මෙම Trip එක delete කරන්නද?")) return;
  saveTrips(getTrips().filter(t => t.id !== id));
  renderAll();
};

window.deletePetrol = function(id) {
  if (!confirm("මෙම Petrol entry එක delete කරන්නද?")) return;
  savePetrol(getPetrol().filter(p => p.id !== id));
  renderAll();
};

// Render Dashboard, Lists, Counter Memory & Places
function renderAll() {
  const trips = getTrips();
  const petrol = getPetrol();

  const totalKm = trips.reduce((acc, t) => acc + (Number(t.km) || 0), 0);
  const totalCost = petrol.reduce((acc, p) => acc + (Number(p.amount) || 0), 0);
  const totalLiters = petrol.reduce((acc, p) => acc + (Number(p.liters) || 0), 0);

  document.getElementById("kpiTotalKm").textContent = `${totalKm.toFixed(1)} km`;
  document.getElementById("kpiTripCount").textContent = `Trips ${trips.length}`;
  document.getElementById("kpiTotalFuelCost").textContent = `Rs. ${Math.round(totalCost).toLocaleString()}`;
  document.getElementById("kpiTotalLiters").textContent = `${totalLiters.toFixed(2)} L`;

  // Sort petrol by odometer / date descending
  const sortedPetrol = [...petrol].sort((a, b) => (b.odo - a.odo) || (b.id - a.id));
  const sortedTrips = [...trips].sort((a, b) => (b.date.localeCompare(a.date)) || (b.id - a.id));

  // Highest known odometer across trips & petrol
  let maxTripOdo = 0;
  trips.forEach(t => {
    if (t.endKm && t.endKm > maxTripOdo) maxTripOdo = t.endKm;
  });

  if (sortedPetrol.length > 0) {
    const latestFuel = sortedPetrol[0];
    const currentOdo = Math.max(latestFuel.odo, maxTripOdo);
    // Also add trips logged after latest fuel date if no endKm given
    let extraTripKm = 0;
    if (maxTripOdo <= latestFuel.odo) {
      extraTripKm = trips
        .filter(t => !t.endKm && t.date >= latestFuel.date)
        .reduce((sum, t) => sum + (Number(t.km) || 0), 0);
    }
    const deltaKm = Math.max(0, (currentOdo - latestFuel.odo) + extraTripKm);

    document.getElementById("memLastDate").textContent = latestFuel.date;
    document.getElementById("memLastOdo").textContent = `${latestFuel.odo.toFixed(1)} km`;
    document.getElementById("memCurrentOdo").textContent = `${(latestFuel.odo + deltaKm).toFixed(1)} km`;
    document.getElementById("memDeltaKm").textContent = `${deltaKm.toFixed(1)} km`;

    document.getElementById("kpiSinceFuelKm").textContent = `${deltaKm.toFixed(1)} km`;
    document.getElementById("kpiLastFuelInfo").textContent = `${latestFuel.date} සිට`;
  } else {
    document.getElementById("memLastDate").textContent = "--";
    document.getElementById("memLastOdo").textContent = "-- km";
    document.getElementById("memCurrentOdo").textContent = maxTripOdo > 0 ? `${maxTripOdo.toFixed(1)} km` : "-- km";
    document.getElementById("memDeltaKm").textContent = `${totalKm.toFixed(1)} km`;
    document.getElementById("kpiSinceFuelKm").textContent = `${totalKm.toFixed(1)} km`;
    document.getElementById("kpiLastFuelInfo").textContent = "Petrol entry එකක් දාන්න";
  }

  // Mileage & Cost/KM estimation
  if (sortedPetrol.length >= 2) {
    const newest = sortedPetrol[0];
    const oldest = sortedPetrol[sortedPetrol.length - 1];
    const odoSpan = newest.odo - oldest.odo;
    const litersExcludingOldest = sortedPetrol.slice(0, -1).reduce((s, p) => s + p.liters, 0);
    if (odoSpan > 0 && litersExcludingOldest > 0) {
      const kmpl = odoSpan / litersExcludingOldest;
      document.getElementById("kpiAvgMileage").textContent = `${kmpl.toFixed(1)} km/L`;
      document.getElementById("kpiCostPerKm").textContent = `Rs. ${(STORAGE_KEYS.DEFAULT_RATE / kmpl).toFixed(2)} / km`;
    }
  } else if (totalKm > 0 && totalLiters > 0) {
    const estKmpl = totalKm / totalLiters;
    document.getElementById("kpiAvgMileage").textContent = `${estKmpl.toFixed(1)} km/L`;
    document.getElementById("kpiCostPerKm").textContent = `Rs. ${(totalCost / totalKm).toFixed(2)} / km`;
  } else {
    document.getElementById("kpiAvgMileage").textContent = "-- km/L";
    document.getElementById("kpiCostPerKm").textContent = "Rs. -- / km";
  }

  // Render Trip List
  document.getElementById("tripListCount").textContent = sortedTrips.length;
  const tripListEl = document.getElementById("tripList");
  if (sortedTrips.length === 0) {
    tripListEl.innerHTML = `<p class="muted">තවම ගමන් සටහන් කර නැත. ඉහත form එකෙන් අලුත් trip එකක් එකතු කරන්න.</p>`;
  } else {
    tripListEl.innerHTML = sortedTrips.map(t => `
      <div class="entry-item">
        <div class="entry-main">
          <strong>${escapeHtml(t.from)} → ${escapeHtml(t.to)} ${t.mode === "round" ? "(×2)" : ""}</strong>
          <small>${t.date}${t.startKm != null && t.endKm != null ? ` • Odo: ${t.startKm} → ${t.endKm}` : ""}${t.note ? ` • ${escapeHtml(t.note)}` : ""}</small>
        </div>
        <div class="entry-right">
          <span class="entry-metric">${Number(t.km).toFixed(1)} km</span>
          <button class="del-btn" onclick="deleteTrip(${t.id})">✕</button>
        </div>
      </div>
    `).join("");
  }

  // Render Petrol List
  document.getElementById("petrolListCount").textContent = sortedPetrol.length;
  const petrolListEl = document.getElementById("petrolList");
  if (sortedPetrol.length === 0) {
    petrolListEl.innerHTML = `<p class="muted">තවම Petrol entries නැත.</p>`;
  } else {
    petrolListEl.innerHTML = sortedPetrol.map(p => `
      <div class="entry-item">
        <div class="entry-main">
          <strong>Rs. ${Number(p.amount).toLocaleString()} • ${Number(p.liters).toFixed(2)} L</strong>
          <small>${p.date} • Odo: ${p.odo} km • Rs. ${p.rate}/L${p.station ? ` • ${escapeHtml(p.station)}` : ""}</small>
        </div>
        <div class="entry-right">
          <span class="entry-metric amber">${p.odo} km</span>
          <button class="del-btn" onclick="deletePetrol(${p.id})">✕</button>
        </div>
      </div>
    `).join("");
  }

  // Render Places Summary
  const placeMap = {};
  trips.forEach(t => {
    const key = (t.to || "Unknown").trim();
    if (!placeMap[key]) placeMap[key] = { name: key, count: 0, km: 0 };
    placeMap[key].count += 1;
    placeMap[key].km += Number(t.km) || 0;
  });
  const placesArr = Object.values(placeMap).sort((a, b) => b.km - a.km);
  const placesEl = document.getElementById("placesList");
  if (placesArr.length === 0) {
    placesEl.innerHTML = `<p class="muted">ගමන් සටහන් කළ පසු ඔබ ගිය ස්ථාන මෙහි සාරාංශ වේ.</p>`;
  } else {
    placesEl.innerHTML = placesArr.map(pl => `
      <div class="place-card">
        <div>
          <strong>📍 ${escapeHtml(pl.name)}</strong>
          <div class="muted">ගමන් වාර: ${pl.count}</div>
        </div>
        <div class="entry-metric">${pl.km.toFixed(1)} km</div>
      </div>
    `).join("");
  }

  renderQr();
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Init
migrateIfNeeded();
document.getElementById("tripDate").value = todayStr();
document.getElementById("fuelDate").value = todayStr();
document.getElementById("fuelRate").value = STORAGE_KEYS.DEFAULT_RATE;
updateFuelPreview();
renderAll();